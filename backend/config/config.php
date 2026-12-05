<?php
/**
 * Configuración general del backend.
 *
 * Cada valor se toma primero de una variable de entorno (útil en el
 * servidor de producción) y, si no existe, usa el valor por defecto de
 * XAMPP. Para cambiar la configuración local sin tocar este archivo se
 * puede crear "config.local.php" con un arreglo que sobrescriba claves.
 */

$config = [
    // Conexión a MySQL. En XAMPP el usuario es root sin contraseña.
    'db' => [
        'host'   => getenv('DB_HOST') ?: '127.0.0.1',
        'port'   => getenv('DB_PORT') ?: '3306',
        'nombre' => getenv('DB_NAME') ?: 'centinela',
        'usuario'=> getenv('DB_USER') ?: 'root',
        'clave'  => getenv('DB_PASS') !== false ? getenv('DB_PASS') : '',
        // Ruta del certificado CA cuando la base de datos exige SSL (hosting en la nube).
        'ssl_ca' => getenv('DB_SSL_CA') ?: null,
    ],

    // Clave con la que se firman los tokens de sesión. En producción
    // DEBE cambiarse por una cadena larga y aleatoria.
    'jwt_clave'   => getenv('JWT_SECRET') ?: 'centinela-clave-de-desarrollo-cambiar-en-produccion',
    'jwt_minutos' => (int) (getenv('JWT_MINUTOS') ?: 480),

    // Orígenes autorizados para consumir la API desde el navegador (CORS).
    // Se agrega aquí la URL de GitHub Pages del frontend.
    'cors_origenes' => array_filter(array_map('trim', explode(',',
        getenv('CORS_ORIGINS') ?: 'http://localhost:5173,http://127.0.0.1:5173'
    ))),

    // Política de bloqueo ante intentos fallidos de inicio de sesión.
    'max_intentos'     => 5,
    'minutos_bloqueo'  => 15,

    // Zona horaria de Ecuador continental.
    'zona_horaria' => 'America/Guayaquil',

    // En modo depuración los errores internos muestran su detalle.
    'depuracion' => getenv('APP_DEBUG') === '1',
];

if (file_exists(__DIR__ . '/config.local.php')) {
    $config = array_replace_recursive($config, require __DIR__ . '/config.local.php');
}

return $config;
