<?php
/**
 * TOLERANCIA A FALLOS - Respaldo (backup) de la base de datos.
 *
 * Genera un archivo .sql con la estructura y los datos de todas las
 * tablas, escrito solo con PHP y PDO (no necesita mysqldump). Si la base
 * de datos se daña o se borra información por error, se restaura
 * importando el archivo en phpMyAdmin.
 *
 * Medidas de seguridad del respaldo:
 *  - Se escribe primero en un archivo temporal y luego se renombra, así
 *    nunca queda un respaldo a medias si el proceso se interrumpe.
 *  - Se guarda la huella SHA-256 para verificar que no se alteró.
 *  - Se conservan solo los últimos N respaldos (rotación).
 */
class Respaldo
{
    private const CONSERVAR = 10;
    private const PREFIJO = 'centinela_';

    public static function carpeta(): string
    {
        return dirname(__DIR__) . '/respaldos';
    }

    /**
     * Crea un respaldo completo y devuelve sus datos.
     * @param string $origen "manual", "automatico" o "programado".
     */
    public static function generar(string $origen = 'manual'): array
    {
        $carpeta = self::carpeta();
        if (!is_dir($carpeta) && !mkdir($carpeta, 0775, true)) {
            throw new RuntimeException('No se pudo crear la carpeta de respaldos');
        }

        $nombre = self::PREFIJO . date('Ymd_His') . ".sql";
        $temporal = "{$carpeta}/{$nombre}.tmp";
        $archivo = fopen($temporal, 'wb');
        if (!$archivo) {
            throw new RuntimeException('No se pudo escribir el archivo de respaldo');
        }

        try {
            $pdo = Database::conexion();
            $baseDatos = Database::valor('SELECT DATABASE()');
            fwrite($archivo, "-- Respaldo de la base de datos {$baseDatos}\n");
            fwrite($archivo, '-- Generado por Centinela el ' . date('Y-m-d H:i:s') . " ({$origen})\n\n");
            fwrite($archivo, "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n\n");

            $objetos = Database::todos('SHOW FULL TABLES');
            $tablas = [];
            $vistas = [];
            foreach ($objetos as $fila) {
                $valores = array_values($fila);
                if ($valores[1] === 'VIEW') {
                    $vistas[] = $valores[0];
                } else {
                    $tablas[] = $valores[0];
                }
            }

            $totalFilas = 0;
            foreach ($tablas as $tabla) {
                $crear = Database::uno("SHOW CREATE TABLE `{$tabla}`");
                fwrite($archivo, "DROP TABLE IF EXISTS `{$tabla}`;\n" . array_values($crear)[1] . ";\n\n");

                // Se leen las filas de una en una para no agotar la memoria.
                $sentencia = $pdo->query("SELECT * FROM `{$tabla}`");
                while ($fila = $sentencia->fetch(PDO::FETCH_ASSOC)) {
                    $valores = array_map(fn($v) => $v === null ? 'NULL' : $pdo->quote((string) $v), array_values($fila));
                    fwrite($archivo, "INSERT INTO `{$tabla}` (`" . implode('`, `', array_keys($fila)) . "`) VALUES (" . implode(', ', $valores) . ");\n");
                    $totalFilas++;
                }
                fwrite($archivo, "\n");
            }

            foreach ($vistas as $vista) {
                $crear = array_values(Database::uno("SHOW CREATE VIEW `{$vista}`"))[1];
                // Se quita el DEFINER para poder restaurar con otro usuario de MySQL.
                $crear = preg_replace('/DEFINER=`[^`]+`@`[^`]+`\s*/', '', $crear);
                fwrite($archivo, "DROP VIEW IF EXISTS `{$vista}`;\n{$crear};\n\n");
            }

            fwrite($archivo, "SET FOREIGN_KEY_CHECKS = 1;\n");
            fclose($archivo);
        } catch (Throwable $e) {
            fclose($archivo);
            @unlink($temporal);
            Registro::error('Falló la generación del respaldo', ['error' => $e->getMessage()]);
            throw $e;
        }

        $final = "{$carpeta}/{$nombre}";
        rename($temporal, $final);
        file_put_contents("{$final}.sha256", hash_file('sha256', $final));
        self::rotar();

        Registro::info("Respaldo {$nombre} generado ({$origen})", ['tablas' => count($tablas), 'filas' => $totalFilas]);
        return self::datos($final) + ['tablas' => count($tablas), 'filas' => $totalFilas];
    }

    /** Lista los respaldos existentes, del más reciente al más antiguo. */
    public static function listar(): array
    {
        $archivos = glob(self::carpeta() . '/' . self::PREFIJO . '*.sql') ?: [];
        rsort($archivos);
        return array_map([self::class, 'datos'], $archivos);
    }

    /** Fecha del último respaldo o null si no existe ninguno. */
    public static function ultimaFecha(): ?string
    {
        $lista = self::listar();
        return $lista ? $lista[0]['fecha'] : null;
    }

    /**
     * Respaldo automático: si el último tiene más de 24 horas (o no hay
     * ninguno), se crea uno nuevo. Se llama cuando un administrador
     * inicia sesión, así la base queda respaldada aunque nadie lo recuerde.
     */
    public static function automaticoSiCorresponde(): void
    {
        try {
            $ultima = self::ultimaFecha();
            if ($ultima === null || strtotime($ultima) < time() - 86400) {
                self::generar('automatico');
            }
        } catch (Throwable $e) {
            // Un respaldo fallido nunca debe impedir el inicio de sesión.
            Registro::error('No se pudo crear el respaldo automático', ['error' => $e->getMessage()]);
        }
    }

    /** Ruta segura de un respaldo a partir de su nombre (evita "../"). */
    public static function ruta(string $nombre): string
    {
        if (!preg_match('/^' . self::PREFIJO . '\d{8}_\d{6}\.sql$/', $nombre)) {
            throw new HttpException(400, 'Nombre de respaldo no válido');
        }
        $ruta = self::carpeta() . '/' . $nombre;
        if (!is_file($ruta)) {
            throw new HttpException(404, 'Respaldo no encontrado');
        }
        return $ruta;
    }

    /** Verifica que el archivo no haya cambiado desde que se generó. */
    public static function integro(string $ruta): bool
    {
        return is_file("{$ruta}.sha256") && hash_equals(trim(file_get_contents("{$ruta}.sha256")), hash_file('sha256', $ruta));
    }

    private static function datos(string $ruta): array
    {
        return [
            'nombre'  => basename($ruta),
            'fecha'   => date('Y-m-d H:i:s', filemtime($ruta)),
            'tamano'  => filesize($ruta),
            'integro' => self::integro($ruta),
        ];
    }

    /** Conserva solo los últimos respaldos para no llenar el disco. */
    private static function rotar(): void
    {
        foreach (array_slice(self::listar(), self::CONSERVAR) as $antiguo) {
            $ruta = self::carpeta() . '/' . $antiguo['nombre'];
            @unlink($ruta);
            @unlink("{$ruta}.sha256");
        }
    }
}
