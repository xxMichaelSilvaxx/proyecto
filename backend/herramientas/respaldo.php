<?php
/**
 * TOLERANCIA A FALLOS - Respaldo programado desde la consola.
 *
 * Uso manual:
 *   C:\xampp\php\php.exe C:\xampp\htdocs\centinela\backend\herramientas\respaldo.php
 *
 * Para que se ejecute todos los días de forma automática se registra en
 * el Programador de tareas de Windows (ver el manual técnico).
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Solo se puede ejecutar desde la consola');
}

$config = require dirname(__DIR__) . '/config/config.php';
$GLOBALS['config'] = $config;
date_default_timezone_set($config['zona_horaria']);

spl_autoload_register(function (string $clase): void {
    $archivo = dirname(__DIR__) . "/core/{$clase}.php";
    if (is_file($archivo)) {
        require $archivo;
    }
});

try {
    $respaldo = Respaldo::generar('programado');
    echo "Respaldo creado: {$respaldo['nombre']} ({$respaldo['tablas']} tablas, {$respaldo['filas']} filas)\n";
    exit(0);
} catch (Throwable $e) {
    fwrite(STDERR, 'Error al crear el respaldo: ' . $e->getMessage() . "\n");
    exit(1);
}
