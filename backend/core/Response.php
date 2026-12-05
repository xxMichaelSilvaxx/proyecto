<?php
/**
 * Genera las respuestas JSON con un formato uniforme:
 *   éxito: { "ok": true,  "datos": ..., "meta": {...} }
 *   error: { "ok": false, "mensaje": "...", "errores": {...} }
 */
class Response
{
    /** Envía una respuesta exitosa y termina la ejecución. */
    public static function ok($datos = null, int $estado = 200, ?array $meta = null): void
    {
        $respuesta = ['ok' => true, 'datos' => $datos];
        if ($meta !== null) {
            $respuesta['meta'] = $meta;
        }
        self::enviar($respuesta, $estado);
    }

    /** Envía una respuesta de error. */
    public static function error(string $mensaje, int $estado = 400, array $errores = []): void
    {
        $respuesta = ['ok' => false, 'mensaje' => $mensaje];
        if (!empty($errores)) {
            $respuesta['errores'] = $errores;
        }
        self::enviar($respuesta, $estado);
    }

    private static function enviar(array $cuerpo, int $estado): void
    {
        http_response_code($estado);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($cuerpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
}
