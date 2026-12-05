<?php
/**
 * PRUEBAS AUTOMÁTICAS DE LA API (ejecutar desde la consola).
 *
 * Uso:
 *   php pruebas/prueba_api.php http://localhost/centinela/backend
 *
 * Recorre los flujos principales de cada módulo y verifica las reglas
 * de seguridad (roles, validaciones, transacciones).
 * IMPORTANTE: crea datos nuevos; ejecútelo sobre la base de prueba y
 * vuelva a importar los scripts SQL al terminar.
 */

$base = rtrim($argv[1] ?? 'http://localhost/centinela/backend', '/');
$aprobadas = 0;
$fallidas = 0;
$cabecerasRespuesta = [];

/** Envía una petición HTTP y devuelve [código, cuerpo JSON, texto crudo]. */
function api(string $metodo, string $ruta, ?array $cuerpo = null, ?string $token = null): array
{
    global $base, $cabecerasRespuesta;
    $cabeceras = ["Content-Type: application/json"];
    if ($token) {
        $cabeceras[] = "Authorization: Bearer {$token}";
    }
    $contexto = stream_context_create(['http' => [
        'method' => $metodo,
        'header' => implode("\r\n", $cabeceras),
        'content' => $cuerpo !== null ? json_encode($cuerpo) : '',
        'ignore_errors' => true,
    ]]);
    $respuesta = @file_get_contents($base . $ruta, false, $contexto);
    $cabecerasRespuesta = $http_response_header ?? [];
    preg_match('#HTTP/\S+\s+(\d+)#', $cabecerasRespuesta[0] ?? '', $m);
    return [(int) ($m[1] ?? 0), json_decode((string) $respuesta, true), (string) $respuesta];
}

/** Registra el resultado de una verificación. */
function verificar(string $descripcion, bool $condicion, $detalle = null): void
{
    global $aprobadas, $fallidas;
    if ($condicion) {
        $aprobadas++;
        echo "  [OK]    {$descripcion}\n";
    } else {
        $fallidas++;
        echo "  [FALLA] {$descripcion}" . ($detalle !== null ? ' -> ' . json_encode($detalle, JSON_UNESCAPED_UNICODE) : '') . "\n";
    }
}

function login(string $email): string
{
    [$codigo, $r] = api('POST', '/api/auth/login', ['email' => $email, 'clave' => 'Centinela2026*']);
    return $r['datos']['token'] ?? '';
}

/** Genera una cédula ecuatoriana válida al azar (para no repetir datos). */
function cedulaAleatoria(): string
{
    $cedula = '0926' . str_pad((string) random_int(0, 99999), 5, '0', STR_PAD_LEFT);
    $coef = [2, 1, 2, 1, 2, 1, 2, 1, 2];
    $suma = 0;
    for ($i = 0; $i < 9; $i++) {
        $p = (int) $cedula[$i] * $coef[$i];
        $suma += $p > 9 ? $p - 9 : $p;
    }
    return $cedula . ((10 - $suma % 10) % 10);
}

echo "Probando la API en {$base}\n\n";

[$c] = api('GET', '/api');
if ($c !== 200) {
    echo "No se pudo conectar con la API. Verifique que Apache y MySQL estén encendidos.\n";
    exit(1);
}

echo "Módulo 1 - Autenticación y seguridad\n";
[$c] = api('GET', '/api/clientes');
verificar('Sin token responde 401', $c === 401);
[$c, $r] = api('POST', '/api/auth/login', ['email' => 'admin@centinela.ec', 'clave' => 'incorrecta']);
verificar('Contraseña incorrecta responde 401', $c === 401, $r);
$admin = login('admin@centinela.ec');
verificar('Login del administrador entrega token', strlen($admin) > 50);
[$c] = api('GET', '/api/clientes', null, $admin . 'x');
verificar('Token alterado responde 401', $c === 401);
$tecnico = login('jquinonez@centinela.ec');
$cliente = login('mora.andrade@correo.ec');
$supervisor = login('supervisor@centinela.ec');
[$c] = api('GET', '/api/usuarios', null, $tecnico);
verificar('El técnico no puede ver usuarios (403)', $c === 403);
[$c, $r] = api('POST', '/api/usuarios', ['nombre' => 'X', 'email' => 'x@x.ec', 'clave' => 'debil123', 'rol' => 'supervisor'], $admin);
verificar('Contraseña débil rechazada (422)', $c === 422, $r);
[$c, $r] = api('GET', '/api/auditoria?accion=LOGIN', null, $admin);
verificar('La auditoría registra los inicios de sesión', $c === 200 && $r['meta']['total'] >= 1, $r);

echo "\nMódulo 2 - Clientes\n";
[$c, $r] = api('POST', '/api/clientes', ['tipo' => 'persona', 'nombre' => 'Prueba', 'identificacion' => '0912345678'], $admin);
verificar('Cédula inválida rechazada (422)', $c === 422 && isset($r['errores']['identificacion']), $r);
$cedula = cedulaAleatoria();
[$c, $r] = api('POST', '/api/clientes', ['tipo' => 'persona', 'nombre' => 'Cliente de Prueba', 'identificacion' => $cedula, 'email' => 'prueba@correo.ec'], $supervisor);
verificar('Cliente creado (201)', $c === 201, $r);
$clienteId = $r['datos']['id'] ?? 0;
[$c] = api('POST', '/api/clientes', ['tipo' => 'persona', 'nombre' => 'Duplicado', 'identificacion' => $cedula], $admin);
verificar('Cédula duplicada rechazada (409)', $c === 409);
[$c, $r] = api('POST', '/api/clientes', ['tipo' => 'empresa', 'nombre' => 'Empresa sin RUC', 'identificacion' => cedulaAleatoria()], $admin);
verificar('Una empresa exige RUC de 13 dígitos (422)', $c === 422, $r);
[$c, $r] = api('GET', '/api/clientes?q=Prueba', null, $admin);
verificar('Búsqueda de clientes con paginación', $c === 200 && isset($r['meta']['total']), $r);
[$c] = api('GET', '/api/clientes/3', null, $cliente);
verificar('Un cliente no puede ver a otro cliente (403)', $c === 403);

echo "\nMódulo 3 - Instalaciones\n";
[$c, $r] = api('POST', '/api/instalaciones', ['cliente_id' => $clienteId, 'nombre' => 'Casa de prueba', 'direccion' => 'Urdesa', 'sector' => 'Urdesa', 'latitud' => -2.17, 'longitud' => -79.91, 'tipo_sistema' => 'alarma'], $admin);
verificar('Instalación creada (201)', $c === 201, $r);
$instalacionId = $r['datos']['id'] ?? 0;
[$c, $r] = api('GET', '/api/instalaciones', null, $cliente);
$soloSuyas = $c === 200 && count(array_filter($r['datos'], fn($i) => (int) $i['cliente_id'] !== 1)) === 0;
verificar('El cliente solo ve sus instalaciones', $soloSuyas);
[$c, $r] = api('POST', "/api/instalaciones/{$instalacionId}/equipos", ['equipo_id' => 1, 'numero_serie' => 'SERIE-1', 'ubicacion' => 'Cocina'], $tecnico);
verificar('El técnico registra un equipo instalado (201)', $c === 201, $r);
[$c, $r] = api('GET', "/api/instalaciones/{$instalacionId}", null, $admin);
verificar('Ficha de instalación con equipos', $c === 200 && count($r['datos']['equipos']) === 1, $r);

echo "\nMódulo 4 - Inventario\n";
[$c, $r] = api('GET', '/api/equipos?q=VISTA-48', null, $admin);
$stockInicial = (int) ($r['datos'][0]['stock'] ?? -1);
verificar('Consulta de equipo por modelo', $c === 200 && $stockInicial >= 0, $r);
[$c, $r] = api('POST', '/api/equipos/1/movimientos', ['tipo' => 'entrada', 'cantidad' => 5, 'referencia' => 'FAC-PRUEBA'], $admin);
verificar('Entrada de inventario suma stock', $c === 201 && $r['datos']['stock'] === $stockInicial + 5, $r);
[$c] = api('POST', '/api/equipos/1/movimientos', ['tipo' => 'salida', 'cantidad' => 99999], $admin);
verificar('Salida mayor al stock rechazada (409)', $c === 409);
[$c, $r] = api('GET', '/api/movimientos?equipo_id=1', null, $admin);
verificar('El kárdex registra el movimiento', $c === 200 && ($r['datos'][0]['referencia'] ?? '') === 'FAC-PRUEBA', $r);

echo "\nMódulos 5 y 6 - Órdenes, técnicos y agenda\n";
$manana = date('Y-m-d', strtotime('+1 day')) . ' 10:00';
[$c, $r] = api('POST', '/api/ordenes', ['instalacion_id' => $instalacionId, 'tipo' => 'correctivo', 'prioridad' => 'alta', 'descripcion' => 'Sensor de la cocina en falla', 'tecnico_id' => 1, 'fecha_programada' => $manana], $supervisor);
verificar('Orden creada y asignada (201)', $c === 201 && preg_match('/^OT-\d{4}-\d{4}$/', $r['datos']['codigo'] ?? ''), $r);
$ordenId = $r['datos']['id'] ?? 0;
[$c, $r] = api('GET', "/api/ordenes/{$ordenId}", null, login('dsalazar@centinela.ec'));
verificar('Otro técnico no puede ver la orden (403)', $c === 403);
[$c, $r] = api('PATCH', "/api/ordenes/{$ordenId}/estado", ['estado' => 'cancelada'], $tecnico);
verificar('El técnico no puede cancelar (403)', $c === 403, $r);
[$c, $r] = api('PATCH', "/api/ordenes/{$ordenId}/estado", ['estado' => 'en_progreso'], $tecnico);
verificar('El técnico inicia su orden', $c === 200, $r);
[$c, $r] = api('GET', '/api/agenda?desde=' . date('Y-m-d') . '&hasta=' . date('Y-m-d', strtotime('+7 day')), null, $tecnico);
verificar('Agenda del técnico', $c === 200 && is_array($r['datos']), $r);
[$c, $r] = api('GET', '/api/tecnicos', null, $admin);
verificar('Lista de técnicos con su carga de trabajo', $c === 200 && isset($r['datos'][0]['ordenes_activas']), $r);
[$c, $r] = api('PATCH', "/api/ordenes/{$ordenId}/estado", ['estado' => 'completada'], $tecnico);
verificar('El técnico completa su orden', $c === 200, $r);
[, $r] = api('GET', "/api/ordenes/{$ordenId}", null, $admin);
verificar('La orden quedó completada con fecha de cierre', ($r['datos']['estado'] ?? '') === 'completada' && !empty($r['datos']['fecha_cierre']), $r);
[$c] = api('PATCH', "/api/ordenes/{$ordenId}/estado", ['estado' => 'en_progreso'], $admin);
verificar('Una orden completada no se puede reabrir (409)', $c === 409);



echo "\nMódulo 9 - Dashboard\n";
[$c, $r] = api('GET', '/api/dashboard', null, $admin);
verificar('Dashboard del administrador', $c === 200 && isset($r['datos']['indicadores']['ordenes_abiertas'], $r['datos']['rendimiento_tecnicos']), $r);
[$c, $r] = api('GET', '/api/dashboard', null, $cliente);
verificar('Dashboard del cliente sin datos internos', $c === 200 && !isset($r['datos']['stock_bajo']), $r);
[$c, $r] = api('GET', '/api/dashboard', null, $tecnico);
verificar('Dashboard del técnico con sus órdenes', $c === 200 && isset($r['datos']['proximas']), $r);

echo "\nTolerancia a fallos\n";
[$c, $r] = api('GET', '/api/salud');
verificar('El monitor de salud responde "en línea"', $c === 200 && ($r['datos']['estado'] ?? '') === 'en_linea', $r);
$conId = count(array_filter($cabecerasRespuesta, fn($h) => stripos($h, 'X-Request-Id:') === 0)) === 1;
verificar('Cada respuesta lleva un identificador de petición (X-Request-Id)', $conId);
[$c] = api('POST', '/api/respaldos', null, $tecnico);
verificar('Solo el administrador puede crear respaldos (403)', $c === 403);
[$c, $r] = api('POST', '/api/respaldos', null, $admin);
$nombreRespaldo = $r['datos']['nombre'] ?? '';
verificar('Respaldo de la base de datos creado (201)', $c === 201 && $r['datos']['tablas'] >= 12 && $r['datos']['integro'] === true, $r);
[$c, , $texto] = api('GET', '/api/respaldos/descargar?nombre=' . urlencode($nombreRespaldo), null, $admin);
verificar('El respaldo se descarga y contiene SQL', $c === 200 && strpos($texto, '-- Respaldo de la base de datos') === 0 && strpos($texto, 'INSERT INTO `clientes`') !== false);
[$c] = api('GET', '/api/respaldos/descargar?nombre=' . urlencode('../config/config.php'), null, $admin);
verificar('Se bloquea la descarga de archivos fuera de la carpeta de respaldos (400)', $c === 400);
[$c, $r] = api('GET', '/api/sistema', null, $admin);
verificar('El panel de sistema lista los respaldos y el registro de eventos', $c === 200 && count($r['datos']['respaldos']) >= 1 && is_array($r['datos']['registros']), $r);

echo "\nResultado: {$aprobadas} aprobadas, {$fallidas} fallidas\n";
exit($fallidas > 0 ? 1 : 0);
