<?php
/**
 * PUNTO DE ENTRADA ÚNICO DE LA API (patrón Front Controller).
 *
 * Todas las peticiones llegan aquí gracias al archivo .htaccess.
 * El flujo es:
 *   1. Cargar configuración y clases.
 *   2. Aplicar cabeceras de seguridad y CORS.
 *   3. Despachar la ruta al controlador correspondiente.
 *   4. Convertir cualquier error en una respuesta JSON.
 */

declare(strict_types=1);

$config = require __DIR__ . '/config/config.php';
$GLOBALS['config'] = $config;
date_default_timezone_set($config['zona_horaria']);

// Los errores nunca se imprimen como HTML: siempre se responde JSON.
ini_set('display_errors', '0');
error_reporting(E_ALL);

// Carga automática de clases: busca el archivo en core/ y controllers/.
spl_autoload_register(function (string $clase): void {
    foreach (['core', 'controllers'] as $carpeta) {
        $archivo = __DIR__ . "/{$carpeta}/{$clase}.php";
        if (is_file($archivo)) {
            require $archivo;
            return;
        }
    }
});

// --- Cabeceras de seguridad ---
// Identificador de la petición: permite ubicar en el registro (logs/) el
// error exacto que vio un usuario.
header('X-Request-Id: ' . Registro::idPeticion());
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');

// --- CORS: solo los orígenes configurados pueden usar la API desde el navegador ---
$origen = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origen !== '' && (in_array($origen, $config['cors_origenes'], true) || in_array('*', $config['cors_origenes'], true))) {
    header("Access-Control-Allow-Origin: {$origen}");
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Authorization, Content-Type');
    header('Access-Control-Expose-Headers: X-Request-Id, Retry-After');
    header('Access-Control-Max-Age: 86400');
}
// Respuesta rápida a la verificación previa (preflight) del navegador.
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    $req = new Request();
    $router = new Router();
    require __DIR__ . '/routes.php';
    $router->despachar($req);
} catch (HttpException $e) {
    // 503: servicio no disponible temporalmente; se indica en cuántos
    // segundos conviene reintentar.
    if ($e->getCode() === 503) {
        header('Retry-After: 5');
    }
    Response::error($e->getMessage(), $e->getCode(), $e->getErrores());
} catch (PDOException $e) {
    Registro::error('Error de base de datos', ['codigo' => $e->getCode(), 'error' => $e->getMessage()]);
    // Código 23000: violación de una restricción (clave única o foránea).
    if ($e->getCode() === '23000') {
        Response::error('La operación viola una restricción de datos (registro duplicado o en uso)', 409);
    }
    Response::error($config['depuracion'] ? $e->getMessage() : 'Error de base de datos', 500);
} catch (Throwable $e) {
    Registro::error('Error interno', ['error' => $e->getMessage(), 'archivo' => basename($e->getFile()) . ':' . $e->getLine()]);
    Response::error($config['depuracion'] ? $e->getMessage() : 'Error interno del servidor (código ' . Registro::idPeticion() . ')', 500);
}
