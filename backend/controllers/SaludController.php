<?php
/**
 * Estado del servicio. Permite comprobar desde el navegador que la API
 * responde y que la conexión a la base de datos funciona.
 */
class SaludController extends Controller
{
    /** GET /api */
    public function estado(Request $req): void
    {
        $baseDatos = 'ok';
        try {
            Database::valor('SELECT 1');
        } catch (Throwable $e) {
            $baseDatos = 'sin conexión';
        }
        Response::ok([
            'servicio'    => 'API Centinela',
            'version'     => '1.0.0',
            'base_datos'  => $baseDatos,
            'hora_server' => date('Y-m-d H:i:s'),
        ]);
    }
}
