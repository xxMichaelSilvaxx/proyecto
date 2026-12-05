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

// --- MÓDULO 3: Instalaciones y equipos instalados ---
$router->get('/api/instalaciones', [InstalacionController::class, 'listar']);
$router->get('/api/instalaciones/{id}', [InstalacionController::class, 'mostrar']);
$router->post('/api/instalaciones', [InstalacionController::class, 'crear'], $personal);
$router->put('/api/instalaciones/{id}', [InstalacionController::class, 'actualizar'], $personal);
$router->delete('/api/instalaciones/{id}', [InstalacionController::class, 'eliminar'], ['admin']);
$router->post('/api/instalaciones/{id}/equipos', [InstalacionController::class, 'agregarEquipo'], $operativo);
$router->put('/api/equipos-instalados/{id}', [InstalacionController::class, 'actualizarEquipo'], $operativo);
$router->delete('/api/equipos-instalados/{id}', [InstalacionController::class, 'eliminarEquipo'], $personal);

// --- MÓDULO 4: Inventario ---
$router->get('/api/equipos', [EquipoController::class, 'listar'], $operativo);
$router->post('/api/equipos', [EquipoController::class, 'crear'], $personal);
$router->put('/api/equipos/{id}', [EquipoController::class, 'actualizar'], $personal);
$router->delete('/api/equipos/{id}', [EquipoController::class, 'eliminar'], ['admin']);
$router->post('/api/equipos/{id}/movimientos', [EquipoController::class, 'registrarMovimiento'], $personal);
$router->get('/api/movimientos', [EquipoController::class, 'movimientos'], $personal);

// --- MÓDULO 5: Órdenes de trabajo ---
$router->get('/api/ordenes', [OrdenController::class, 'listar']);
$router->get('/api/ordenes/{id}', [OrdenController::class, 'mostrar']);
$router->post('/api/ordenes', [OrdenController::class, 'crear'], $personal);
$router->put('/api/ordenes/{id}', [OrdenController::class, 'actualizar'], $personal);
$router->patch('/api/ordenes/{id}/estado', [OrdenController::class, 'cambiarEstado'], $operativo);

// --- MÓDULO 6: Técnicos y agenda ---
$router->get('/api/tecnicos', [TecnicoController::class, 'listar'], $personal);
$router->post('/api/tecnicos', [TecnicoController::class, 'crear'], ['admin']);
$router->put('/api/tecnicos/{id}', [TecnicoController::class, 'actualizar'], $personal);
$router->get('/api/agenda', [TecnicoController::class, 'agenda'], $operativo);



// --- MÓDULO 9: Dashboard ---
$router->get('/api/dashboard', [DashboardController::class, 'resumen']);

// --- TOLERANCIA A FALLOS: monitor de salud y respaldos ---
$router->get('/api/salud', [SistemaController::class, 'salud'], []);
$router->get('/api/sistema', [SistemaController::class, 'estado'], ['admin']);
$router->post('/api/respaldos', [SistemaController::class, 'crearRespaldo'], ['admin']);
$router->get('/api/respaldos/descargar', [SistemaController::class, 'descargarRespaldo'], ['admin']);
