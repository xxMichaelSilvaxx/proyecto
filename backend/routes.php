<?php
/**
 * Tabla de rutas de la API REST.
 * Formato: $router->metodo(ruta, [Controlador, método], [roles permitidos]).
 * Si no se indican roles, la ruta está disponible para cualquier usuario
 * que haya iniciado sesión. Una lista vacía [] la vuelve pública.
 */

$personal = ['admin', 'supervisor'];
$operativo = ['admin', 'supervisor', 'tecnico'];

// --- Estado del servicio (pública) ---
$router->get('/api', [SaludController::class, 'estado'], []);

// --- MÓDULO 1: Autenticación, usuarios y auditoría ---
$router->post('/api/auth/login', [AuthController::class, 'login'], []);
$router->get('/api/auth/perfil', [AuthController::class, 'perfilActual']);
$router->put('/api/auth/clave', [AuthController::class, 'cambiarClave']);

$router->get('/api/usuarios', [UsuarioController::class, 'listar'], ['admin']);
$router->post('/api/usuarios', [UsuarioController::class, 'crear'], ['admin']);
$router->put('/api/usuarios/{id}', [UsuarioController::class, 'actualizar'], ['admin']);
$router->delete('/api/usuarios/{id}', [UsuarioController::class, 'eliminar'], ['admin']);

$router->get('/api/auditoria', [AuditoriaController::class, 'listar'], ['admin']);

// --- MÓDULO 2: Clientes ---
$router->get('/api/clientes', [ClienteController::class, 'listar'], $personal);
$router->get('/api/clientes/opciones', [ClienteController::class, 'opciones'], $personal);
$router->get('/api/clientes/{id}', [ClienteController::class, 'mostrar']);
$router->post('/api/clientes', [ClienteController::class, 'crear'], $personal);
$router->put('/api/clientes/{id}', [ClienteController::class, 'actualizar'], $personal);
$router->delete('/api/clientes/{id}', [ClienteController::class, 'eliminar'], ['admin']);








