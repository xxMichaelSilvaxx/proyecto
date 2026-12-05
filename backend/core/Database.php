<?php
/**
 * Acceso a la base de datos mediante PDO.
 *
 * Se usa el patrón Singleton para abrir una sola conexión por petición.
 * Todas las consultas usan sentencias preparadas, lo que evita la
 * inyección SQL porque los valores nunca se concatenan al texto SQL.
 */
class Database
{
    private static ?PDO $conexion = null;

    /** Número máximo de intentos para conectarse a MySQL. */
    private const INTENTOS_CONEXION = 3;

    /** Devuelve la conexión PDO, creándola la primera vez. */
    public static function conexion(): PDO
    {
        if (self::$conexion === null) {
            $cfg = $GLOBALS['config']['db'];
            $dsn = "mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['nombre']};charset=utf8mb4";

            $opciones = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,  // errores como excepciones
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,        // filas como arreglos asociativos
                PDO::ATTR_EMULATE_PREPARES   => false,                   // preparación real en el servidor
                PDO::ATTR_TIMEOUT            => 5,                       // segundos máximos para conectar
            ];
            if (!empty($cfg['ssl_ca'])) {
                $opciones[PDO::MYSQL_ATTR_SSL_CA] = $cfg['ssl_ca'];
            }

            self::$conexion = self::conectarConReintentos($dsn, $cfg, $opciones);
            // Las fechas se guardan en hora de Ecuador.
            self::$conexion->exec("SET time_zone = '-05:00'");
        }
        return self::$conexion;
    }

    /**
     * TOLERANCIA A FALLOS - Reintento con espera exponencial.
     *
     * Un fallo momentáneo (MySQL reiniciándose, red saturada) no debe
     * tumbar la petición. Se intenta conectar hasta 3 veces esperando
     * 0,2 s y luego 0,4 s entre intentos. Si todos fallan, se responde
     * 503 "servicio no disponible" para que el cliente reintente luego.
     */
    private static function conectarConReintentos(string $dsn, array $cfg, array $opciones): PDO
    {
        $espera = 200000; // microsegundos (0,2 s)
        for ($intento = 1; ; $intento++) {
            try {
                $pdo = new PDO($dsn, $cfg['usuario'], $cfg['clave'], $opciones);
                if ($intento > 1) {
                    Registro::info("Conexión a MySQL recuperada en el intento {$intento}");
                }
                return $pdo;
            } catch (PDOException $e) {
                Registro::advertencia("Fallo de conexión a MySQL (intento {$intento})", ['error' => $e->getMessage()]);
                if ($intento >= self::INTENTOS_CONEXION) {
                    Registro::error('MySQL no disponible después de ' . self::INTENTOS_CONEXION . ' intentos');
                    throw new HttpException(503, 'La base de datos no está disponible en este momento. Intente nuevamente en unos segundos.');
                }
                usleep($espera);
                $espera *= 2;
            }
        }
    }

    /** Descarta la conexión actual para que la próxima consulta abra una nueva. */
    public static function reiniciar(): void
    {
        self::$conexion = null;
    }

    /** Ejecuta una consulta preparada y devuelve el PDOStatement. */
    public static function ejecutar(string $sql, array $parametros = []): PDOStatement
    {
        $sentencia = self::conexion()->prepare($sql);
        $sentencia->execute($parametros);
        return $sentencia;
    }

    /** Devuelve todas las filas de una consulta. */
    public static function todos(string $sql, array $parametros = []): array
    {
        return self::ejecutar($sql, $parametros)->fetchAll();
    }

    /** Devuelve la primera fila o null si no hay resultados. */
    public static function uno(string $sql, array $parametros = []): ?array
    {
        $fila = self::ejecutar($sql, $parametros)->fetch();
        return $fila === false ? null : $fila;
    }

    /** Devuelve el valor de la primera columna de la primera fila. */
    public static function valor(string $sql, array $parametros = [])
    {
        $valor = self::ejecutar($sql, $parametros)->fetchColumn();
        return $valor === false ? null : $valor;
    }

    /**
     * Inserta una fila a partir de un arreglo columna => valor
     * y devuelve el id generado.
     */
    public static function insertar(string $tabla, array $datos): int
    {
        $columnas = array_keys($datos);
        $marcadores = array_map(fn($c) => ':' . $c, $columnas);
        $sql = "INSERT INTO {$tabla} (" . implode(', ', $columnas) . ') VALUES (' . implode(', ', $marcadores) . ')';
        self::ejecutar($sql, $datos);
        return (int) self::conexion()->lastInsertId();
    }

    /** Actualiza las columnas indicadas de la fila con el id dado. */
    public static function actualizar(string $tabla, int $id, array $datos): void
    {
        if (empty($datos)) {
            return;
        }
        $asignaciones = array_map(fn($c) => "{$c} = :{$c}", array_keys($datos));
        $datos['id_registro'] = $id;
        self::ejecutar("UPDATE {$tabla} SET " . implode(', ', $asignaciones) . ' WHERE id = :id_registro', $datos);
    }

    /**
     * Ejecuta una función dentro de una transacción: si algo falla
     * se deshacen todos los cambios (atomicidad).
     */
    public static function transaccion(callable $funcion)
    {
        $pdo = self::conexion();
        // Si ya hay una transacción abierta (llamada anidada), la función
        // forma parte de ella y la confirma la transacción externa.
        if ($pdo->inTransaction()) {
            return $funcion();
        }
        $pdo->beginTransaction();
        try {
            $resultado = $funcion();
            $pdo->commit();
            return $resultado;
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }
}
