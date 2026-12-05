<?php
/**
 * Validación de datos de entrada.
 *
 * Las reglas se escriben como texto separado por "|", por ejemplo:
 *   'nombre' => 'requerido|texto|max:150'
 *   'email'  => 'nulo|email'
 *   'tipo'   => 'requerido|en:persona,empresa'
 *
 * Reglas disponibles:
 *   requerido, nulo (vacío se guarda como NULL), opcional (vacío se omite),
 *   texto, max:n, min:n, email, entero, decimal,
 *   mayor_igual:n, entre:a,b, en:a,b,c, fecha, fecha_hora, booleano,
 *   identificacion (cédula o RUC ecuatoriano con dígito verificador).
 *
 * Devuelve solo los campos declarados en las reglas (evita que el
 * cliente envíe columnas que no debe modificar, como "rol" o "id").
 */
class Validator
{
    /**
     * @param array $datos    Datos recibidos.
     * @param array $reglas   campo => reglas.
     * @param bool  $parcial  true en ediciones: solo valida los campos enviados.
     * @return array Datos limpios y convertidos a su tipo.
     */
    public static function validar(array $datos, array $reglas, bool $parcial = false): array
    {
        $limpios = [];
        $errores = [];

        foreach ($reglas as $campo => $textoReglas) {
            $lista = explode('|', $textoReglas);
            $presente = array_key_exists($campo, $datos);

            if ($parcial && !$presente) {
                continue;
            }

            $valor = $presente ? $datos[$campo] : null;
            if (is_string($valor)) {
                $valor = trim($valor);
            }
            $vacio = $valor === null || $valor === '';

            if ($vacio) {
                if (in_array('requerido', $lista, true)) {
                    $errores[$campo] = 'Este campo es obligatorio';
                } elseif ($presente && in_array('nulo', $lista, true)) {
                    // "nulo": el campo admite NULL y se guarda vacío.
                    $limpios[$campo] = null;
                }
                // "opcional" o campo no enviado: se omite y la base de
                // datos aplica su valor por defecto (o conserva el actual).
                continue;
            }

            foreach ($lista as $regla) {
                [$nombre, $argumento] = array_pad(explode(':', $regla, 2), 2, null);
                $error = self::aplicar($nombre, $argumento, $valor);
                if ($error !== null) {
                    $errores[$campo] = $error;
                    break;
                }
            }

            if (!isset($errores[$campo])) {
                $limpios[$campo] = self::convertir($lista, $valor);
            }
        }

        if (!empty($errores)) {
            throw new HttpException(422, 'Revise los datos ingresados', $errores);
        }
        return $limpios;
    }

    /** Aplica una regla y devuelve el mensaje de error o null si es válida. */
    private static function aplicar(string $regla, ?string $arg, $valor): ?string
    {
        switch ($regla) {
            case 'requerido':
            case 'nulo':
            case 'opcional':
                return null;
            case 'texto':
                return is_scalar($valor) ? null : 'Debe ser un texto';
            case 'max':
                return mb_strlen((string) $valor) <= (int) $arg ? null : "Máximo {$arg} caracteres";
            case 'min':
                return mb_strlen((string) $valor) >= (int) $arg ? null : "Mínimo {$arg} caracteres";
            case 'email':
                return filter_var($valor, FILTER_VALIDATE_EMAIL) ? null : 'Correo electrónico no válido';
            case 'entero':
                return filter_var($valor, FILTER_VALIDATE_INT) !== false ? null : 'Debe ser un número entero';
            case 'decimal':
                return is_numeric($valor) ? null : 'Debe ser un número';
            case 'mayor_igual':
                return is_numeric($valor) && $valor >= (float) $arg ? null : "Debe ser mayor o igual a {$arg}";
            case 'entre':
                [$min, $max] = explode(',', $arg);
                return is_numeric($valor) && $valor >= $min && $valor <= $max ? null : "Debe estar entre {$min} y {$max}";
            case 'en':
                return in_array((string) $valor, explode(',', $arg), true) ? null : 'Valor no permitido';
            case 'fecha':
                return self::fechaValida($valor, 'Y-m-d') ? null : 'Fecha no válida (AAAA-MM-DD)';
            case 'fecha_hora':
                return self::fechaValida(str_replace('T', ' ', $valor), 'Y-m-d H:i')
                    || self::fechaValida(str_replace('T', ' ', $valor), 'Y-m-d H:i:s') ? null : 'Fecha y hora no válidas';
            case 'booleano':
                return in_array($valor, [true, false, 0, 1, '0', '1'], true) ? null : 'Debe ser verdadero o falso';
            case 'identificacion':
                return self::identificacionValida((string) $valor) ? null : 'Cédula o RUC no válido';
        }
        throw new LogicException("Regla de validación desconocida: {$regla}");
    }

    /** Convierte el valor al tipo indicado por sus reglas. */
    private static function convertir(array $reglas, $valor)
    {
        if (in_array('entero', $reglas, true)) {
            return (int) $valor;
        }
        if (in_array('decimal', $reglas, true)) {
            return (float) $valor;
        }
        if (in_array('booleano', $reglas, true)) {
            return (int) (bool) $valor;
        }
        if (in_array('fecha_hora', $reglas, true)) {
            return str_replace('T', ' ', $valor);
        }
        return is_string($valor) ? $valor : (string) $valor;
    }

    private static function fechaValida(string $valor, string $formato): bool
    {
        $fecha = DateTime::createFromFormat($formato, $valor);
        return $fecha && $fecha->format($formato) === $valor;
    }

    /**
     * Valida una cédula ecuatoriana (10 dígitos) o un RUC (13 dígitos).
     * - Cédula y RUC de persona natural: algoritmo módulo 10.
     * - RUC de sociedad privada (tercer dígito 9): algoritmo módulo 11.
     * - RUC de entidad pública (tercer dígito 6): se acepta por formato.
     */
    public static function identificacionValida(string $id): bool
    {
        if (!preg_match('/^\d{10}(\d{3})?$/', $id)) {
            return false;
        }
        $provincia = (int) substr($id, 0, 2);
        if (($provincia < 1 || $provincia > 24) && $provincia !== 30) {
            return false;
        }
        $tercero = (int) $id[2];

        if (strlen($id) === 13 && substr($id, 10) !== '001' && $tercero !== 6) {
            return false;
        }

        if ($tercero < 6) {
            $coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
            $suma = 0;
            for ($i = 0; $i < 9; $i++) {
                $producto = (int) $id[$i] * $coeficientes[$i];
                $suma += $producto > 9 ? $producto - 9 : $producto;
            }
            return (10 - $suma % 10) % 10 === (int) $id[9];
        }

        if ($tercero === 9 && strlen($id) === 13) {
            $coeficientes = [4, 3, 2, 7, 6, 5, 4, 3, 2];
            $suma = 0;
            for ($i = 0; $i < 9; $i++) {
                $suma += (int) $id[$i] * $coeficientes[$i];
            }
            $verificador = 11 - $suma % 11;
            $verificador = $verificador === 11 ? 0 : $verificador;
            return $verificador !== 10 && $verificador === (int) $id[9];
        }

        return $tercero === 6 && strlen($id) === 13;
    }
}
