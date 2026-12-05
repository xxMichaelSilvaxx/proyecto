<?php
/**
 * TOLERANCIA A FALLOS - Estado del sistema y respaldos.
 * Monitor de salud del servicio, consulta del registro de errores
 * y administración de respaldos de la base de datos.
 */
class SistemaController extends Controller
{
    /**
     * GET /api/salud (pública)
     * Lo consulta el frontend para saber si el servidor está en línea y
     * para detectar cuándo vuelve después de una caída.
     */
    public function salud(Request $req): void
    {
        $inicio = microtime(true);
        $baseDatos = ['estado' => 'ok'];
        try {
            Database::valor('SELECT 1');
            $baseDatos['latencia_ms'] = round((microtime(true) - $inicio) * 1000, 1);
        } catch (Throwable $e) {
            $baseDatos = ['estado' => 'sin_conexion'];
        }

        $estado = $baseDatos['estado'] === 'ok' ? 'en_linea' : 'degradado';
        if ($estado !== 'en_linea') {
            header('Retry-After: 5');
        }
        Response::ok([
            'estado'     => $estado,
            'base_datos' => $baseDatos,
            'hora'       => date('Y-m-d H:i:s'),
        ], $estado === 'en_linea' ? 200 : 503);
    }

    /** GET /api/sistema - Panel de estado para el administrador. */
    public function estado(Request $req): void
    {
        $inicio = microtime(true);
        Database::valor('SELECT 1');
        $latencia = round((microtime(true) - $inicio) * 1000, 1);

        $registros = Registro::ultimos(40);
        Response::ok([
            'php'              => PHP_VERSION,
            'mysql'            => Database::valor('SELECT VERSION()'),
            'latencia_ms'      => $latencia,
            'disco_libre_mb'   => (int) (@disk_free_space(__DIR__) / 1048576),
            'ultimo_respaldo'  => Respaldo::ultimaFecha(),
            'respaldos'        => Respaldo::listar(),
            'errores_hoy'      => count(array_filter($registros, fn($r) => $r['nivel'] === 'ERROR')),
            'registros'        => $registros,
        ]);
    }

    /** POST /api/respaldos - Crea un respaldo manual en el momento. */
    public function crearRespaldo(Request $req): void
    {
        $respaldo = Respaldo::generar('manual');
        Auditoria::registrar($req, 'RESPALDO', 'sistema', null, $respaldo['nombre']);
        Response::ok($respaldo, 201);
    }

    /** GET /api/respaldos/descargar?nombre=... - Descarga un archivo de respaldo. */
    public function descargarRespaldo(Request $req): void
    {
        $ruta = Respaldo::ruta((string) $req->q('nombre', ''));
        Auditoria::registrar($req, 'DESCARGA', 'sistema', null, basename($ruta));
        header('Content-Type: application/sql; charset=utf-8');
        header('Content-Disposition: attachment; filename="' . basename($ruta) . '"');
        header('Content-Length: ' . filesize($ruta));
        readfile($ruta);
        exit;
    }
}
