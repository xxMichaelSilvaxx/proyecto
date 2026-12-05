<?php
/**
 * Encapsula los datos de la petición HTTP entrante:
 * método, ruta, parámetros de consulta, cuerpo JSON y cabeceras.
 */
class Request
{
    public string $metodo;
    public string $ruta;
    public array $consulta;
    public array $cuerpo;
    /** Parámetros extraídos de la ruta, p. ej. {id}. Los llena el Router. */
    public array $parametros = [];
    /** Usuario autenticado. Lo llena el Router cuando la ruta lo exige. */
    public ?array $usuario = null;

    public function __construct()
    {
        $this->metodo   = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        $this->ruta     = $this->calcularRuta();
        $this->consulta = $_GET;
        $this->cuerpo   = $this->leerCuerpo();
    }

    /**
     * Obtiene la ruta relativa a la carpeta del backend, de modo que
     * funcione igual en XAMPP (/centinela/backend/api/...) que con el
     * servidor integrado de PHP (/api/...).
     */
    private function calcularRuta(): string
    {
        $ruta = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
        $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
        if ($base !== '' && strpos($ruta, $base) === 0) {
            $ruta = substr($ruta, strlen($base));
        }
        // Permite también index.php/api/... en servidores sin mod_rewrite.
        if (strpos($ruta, '/index.php') === 0) {
            $ruta = substr($ruta, strlen('/index.php'));
        }
        return '/' . trim($ruta, '/');
    }

    /** Decodifica el cuerpo JSON. Si no es JSON válido devuelve 400. */
    private function leerCuerpo(): array
    {
        $crudo = file_get_contents('php://input');
        if ($crudo === '' || $crudo === false) {
            return [];
        }
        $datos = json_decode($crudo, true);
        if (!is_array($datos)) {
            throw new HttpException(400, 'El cuerpo de la petición no es un JSON válido');
        }
        return $datos;
    }

    /** Devuelve el token enviado en la cabecera Authorization: Bearer <token>. */
    public function token(): ?string
    {
        $cabecera = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? (function_exists('getallheaders') ? (getallheaders()['Authorization'] ?? getallheaders()['authorization'] ?? '') : '');
        if (preg_match('/Bearer\s+(\S+)/i', (string) $cabecera, $coincidencia)) {
            return $coincidencia[1];
        }
        return null;
    }

    /** Lee un parámetro de consulta (?clave=valor) con valor por defecto. */
    public function q(string $clave, $defecto = null)
    {
        $valor = $this->consulta[$clave] ?? $defecto;
        return is_string($valor) ? trim($valor) : $valor;
    }

    /** Dirección IP del cliente, para la bitácora de auditoría. */
    public function ip(): string
    {
        return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    }

    /** Id numérico tomado de la ruta. */
    public function id(string $nombre = 'id'): int
    {
        return (int) ($this->parametros[$nombre] ?? 0);
    }
}
