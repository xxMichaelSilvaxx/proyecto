<?php
/**
 * TOLERANCIA A FALLOS - Registro de eventos y errores (log).
 *
 * Guarda cada evento en un archivo diario dentro de backend/logs/ en
 * formato JSON por línea, por ejemplo:
 *   {"fecha":"2026-12-01 10:15:02","nivel":"ERROR","id":"a1b2c3","mensaje":"..."}
 *
 * Sirve para diagnosticar fallos después de que ocurren (qué pasó,
 * cuándo y en qué petición) sin mostrar detalles internos al usuario.
 * Los archivos de más de 30 días se eliminan automáticamente.
 */
class Registro
{
    private const DIAS_CONSERVAR = 30;

    /** Identificador único de la petición actual, para relacionar eventos. */
    private static ?string $idPeticion = null;

    public static function idPeticion(): string
    {
        if (self::$idPeticion === null) {
            self::$idPeticion = bin2hex(random_bytes(6));
        }
        return self::$idPeticion;
    }

    public static function info(string $mensaje, array $contexto = []): void
    {
        self::escribir('INFO', $mensaje, $contexto);
    }

    public static function advertencia(string $mensaje, array $contexto = []): void
    {
        self::escribir('ADVERTENCIA', $mensaje, $contexto);
    }

    public static function error(string $mensaje, array $contexto = []): void
    {
        self::escribir('ERROR', $mensaje, $contexto);
    }

    /** Carpeta donde se guardan los registros. */
    public static function carpeta(): string
    {
        return dirname(__DIR__) . '/logs';
    }

    /** Devuelve las últimas líneas del registro de hoy (para el panel de sistema). */
    public static function ultimos(int $cantidad = 50): array
    {
        $archivo = self::carpeta() . '/centinela-' . date('Y-m-d') . '.log';
        if (!is_file($archivo)) {
            return [];
        }
        $lineas = array_slice(file($archivo, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES), -$cantidad);
        return array_reverse(array_values(array_filter(array_map(fn($l) => json_decode($l, true), $lineas))));
    }

    private static function escribir(string $nivel, string $mensaje, array $contexto): void
    {
        $linea = json_encode([
            'fecha'    => date('Y-m-d H:i:s'),
            'nivel'    => $nivel,
            'id'       => self::idPeticion(),
            'mensaje'  => $mensaje,
            'contexto' => $contexto ?: null,
            'ruta'     => ($_SERVER['REQUEST_METHOD'] ?? 'CLI') . ' ' . ($_SERVER['REQUEST_URI'] ?? ''),
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        // Si no se puede escribir en disco, se usa el registro de PHP:
        // el sistema nunca debe caerse por no poder registrar un error.
        try {
            $carpeta = self::carpeta();
            if (!is_dir($carpeta) && !@mkdir($carpeta, 0775, true)) {
                throw new RuntimeException('No se pudo crear la carpeta de registros');
            }
            if (@file_put_contents("{$carpeta}/centinela-" . date('Y-m-d') . '.log', $linea . PHP_EOL, FILE_APPEND | LOCK_EX) === false) {
                throw new RuntimeException('No se pudo escribir el registro');
            }
            if (random_int(1, 100) === 1) {
                self::limpiarAntiguos($carpeta);
            }
        } catch (Throwable $e) {
            error_log('[Centinela] ' . $linea);
        }
    }

    private static function limpiarAntiguos(string $carpeta): void
    {
        $limite = time() - self::DIAS_CONSERVAR * 86400;
        foreach (glob("{$carpeta}/centinela-*.log") ?: [] as $archivo) {
            if (filemtime($archivo) < $limite) {
                @unlink($archivo);
            }
        }
    }
}
