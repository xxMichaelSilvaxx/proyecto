-- =====================================================================
-- CENTINELA - Script 02: datos de prueba para la demostración
-- Las fechas se calculan a partir del día actual (CURDATE) para que el
-- dashboard y la agenda siempre muestren información reciente.
-- Contraseña de todos los usuarios de prueba: Centinela2026*
-- =====================================================================
USE centinela;
SET NAMES utf8mb4;

SET @clave = '$2y$10$1p3HTCIHzj6DH/8srw/y5O/Y7efUXYJ3ozGMxg6K2h88NrLPGi0Di';

-- ---------------------------------------------------------------------
-- Clientes (cédulas y RUC con dígito verificador válido, datos ficticios)
-- ---------------------------------------------------------------------
INSERT INTO clientes (id, tipo, nombre, identificacion, email, telefono, direccion, ciudad) VALUES
(1, 'persona', 'Familia Mora Andrade',          '0917834566',    'mora.andrade@correo.ec',  '0991234567', 'Urdesa Central, Av. Víctor Emilio Estrada',  'Guayaquil'),
(2, 'persona', 'Carlos Villacís Peña',          '0922456785',    'cvillacis@correo.ec',     '0987654321', 'Cdla. Kennedy Norte, Mz. 105',               'Guayaquil'),
(3, 'empresa', 'Comercial El Faro S.A.',        '0991876545001', 'gerencia@elfaro.ec',      '042345678',  'Av. 9 de Octubre y Boyacá',                  'Guayaquil'),
(4, 'persona', 'María José Alvarado',           '0915672349',    'mjalvarado@correo.ec',    '0998877665', 'Urb. Ciudad Celeste, Samborondón',           'Samborondón'),
(5, 'empresa', 'Farmacias Salud Total Cía. Ltda.', '0992765437001', 'operaciones@saludtotal.ec', '042567890', 'Av. Francisco de Orellana',             'Guayaquil'),
(6, 'persona', 'Luis Fernando Cedeño',          '0930128764',    'lfcedeno@correo.ec',      '0961122334', 'Los Ceibos, Calle 5ta',                      'Guayaquil'),
(7, 'empresa', 'Colegio Nuevo Horizonte',       '0993543217001', 'admin@nuevohorizonte.ec', '042890123',  'Vía a la Costa km 14',                       'Guayaquil'),
(8, 'persona', 'Andrea Paola Zambrano',         '0928763457',    'apzambrano@correo.ec',    '0975566778', 'Alborada 9na etapa',                         'Guayaquil');

-- ---------------------------------------------------------------------
-- Usuarios: 1 administrador, 1 supervisor, 4 técnicos y 2 clientes
-- ---------------------------------------------------------------------
INSERT INTO usuarios (id, nombre, email, password_hash, rol, telefono, cliente_id) VALUES
(1, 'Administrador General',  'admin@centinela.ec',       @clave, 'admin',      '0990000001', NULL),
(2, 'Patricia Robles',        'supervisor@centinela.ec',  @clave, 'supervisor', '0990000002', NULL),
(3, 'Jorge Quiñónez',         'jquinonez@centinela.ec',   @clave, 'tecnico',    '0990000003', NULL),
(4, 'Diego Salazar',          'dsalazar@centinela.ec',    @clave, 'tecnico',    '0990000004', NULL),
(5, 'Kevin Muñoz',            'kmunoz@centinela.ec',      @clave, 'tecnico',    '0990000005', NULL),
(6, 'Ronald Vera',            'rvera@centinela.ec',       @clave, 'tecnico',    '0990000006', NULL),
(7, 'Familia Mora Andrade',   'mora.andrade@correo.ec',   @clave, 'cliente',    '0991234567', 1),
(8, 'Comercial El Faro',      'gerencia@elfaro.ec',       @clave, 'cliente',    '042345678',  3);

INSERT INTO tecnicos (id, usuario_id, especialidad, zona, disponible) VALUES
(1, 3, 'alarmas',        'Norte',          1),
(2, 4, 'cctv',           'Centro',         1),
(3, 5, 'videoporteros',  'Samborondón',    1),
(4, 6, 'general',        'Vía a la Costa', 0);

-- ---------------------------------------------------------------------
-- Instalaciones con coordenadas reales de sectores de Guayaquil
-- ---------------------------------------------------------------------
INSERT INTO instalaciones (id, cliente_id, nombre, direccion, sector, latitud, longitud, tipo_sistema, cuenta_monitoreo, estado, fecha_instalacion, observaciones) VALUES
(1,  1, 'Residencia Mora',               'Urdesa Central, Calle Higueras 312',       'Urdesa',          -2.1701500, -79.9118300, 'alarma',         '1001', 'activa',     DATE_SUB(CURDATE(), INTERVAL 420 DAY), 'Perro en el patio, avisar antes de ingresar.'),
(2,  2, 'Casa Villacís',                 'Kennedy Norte, Mz. 105 V. 8',              'Kennedy',         -2.1689000, -79.8987000, 'mixto',          '1002', 'activa',     DATE_SUB(CURDATE(), INTERVAL 300 DAY), NULL),
(3,  3, 'Almacén Centro',                'Av. 9 de Octubre y Boyacá',                'Centro',          -2.1945000, -79.8848000, 'cctv',           '1003', 'activa',     DATE_SUB(CURDATE(), INTERVAL 610 DAY), 'Horario de atención 08:00 a 19:00.'),
(4,  3, 'Bodega Mapasingue',             'Km 4.5 vía a Daule, Mapasingue Este',      'Mapasingue',      -2.1532000, -79.9346000, 'alarma',         '1004', 'activa',     DATE_SUB(CURDATE(), INTERVAL 200 DAY), NULL),
(5,  4, 'Villa Alvarado',                'Ciudad Celeste, Etapa La Brisa',           'Samborondón',     -2.0951000, -79.8608000, 'videoportero',   '1005', 'activa',     DATE_SUB(CURDATE(), INTERVAL 150 DAY), 'Videoportero IP con dos timbres.'),
(6,  5, 'Farmacia Sucursal Alborada',    'Alborada 3ra etapa, Av. Rodolfo Baquerizo', 'Alborada',       -2.1364000, -79.9032000, 'mixto',          '1006', 'activa',     DATE_SUB(CURDATE(), INTERVAL 500 DAY), NULL),
(7,  5, 'Farmacia Sucursal Sauces',      'Sauces 6, Av. Isidro Ayora',               'Sauces',          -2.1226000, -79.9008000, 'alarma',         '1007', 'activa',     DATE_SUB(CURDATE(), INTERVAL 480 DAY), NULL),
(8,  5, 'Farmacia Sucursal Centro',      'Av. Quito y Padre Solano',                 'Centro',          -2.1868000, -79.8902000, 'cctv',           '1008', 'suspendida', DATE_SUB(CURDATE(), INTERVAL 700 DAY), 'Suspendida por remodelación del local.'),
(9,  6, 'Casa Cedeño',                   'Los Ceibos, Calle 5ta y Av. 2da',          'Los Ceibos',      -2.1682000, -79.9441000, 'alarma',         '1009', 'activa',     DATE_SUB(CURDATE(), INTERVAL 90 DAY),  NULL),
(10, 7, 'Campus Nuevo Horizonte',        'Vía a la Costa km 14',                     'Vía a la Costa',  -2.1867000, -80.0065000, 'mixto',          '1010', 'activa',     DATE_SUB(CURDATE(), INTERVAL 365 DAY), 'Control de acceso en garita principal.'),
(11, 8, 'Departamento Zambrano',         'Alborada 9na etapa, Mz. 912',              'Alborada',        -2.1321000, -79.9088000, 'videoportero',   '1011', 'activa',     DATE_SUB(CURDATE(), INTERVAL 60 DAY),  NULL),
(12, 4, 'Local Comercial Alvarado',      'Plaza Lagos, Samborondón',                 'La Puntilla',     -2.1516000, -79.8647000, 'cctv',           '1012', 'activa',     DATE_SUB(CURDATE(), INTERVAL 30 DAY),  NULL);

-- ---------------------------------------------------------------------
-- Catálogo e inventario de equipos
-- ---------------------------------------------------------------------
INSERT INTO equipos (id, codigo, nombre, marca, modelo, categoria, stock, stock_minimo, precio_unitario) VALUES
(1,  'PAN-V48',   'Panel de alarma 48 zonas',        'Honeywell', 'VISTA-48LA',      'panel',        6,  2, 145.00),
(2,  'PAN-V21',   'Panel de alarma 8 zonas',         'Honeywell', 'VISTA-21IP',      'panel',        2,  2, 168.00),
(3,  'TEC-6160',  'Teclado alfanumérico',            'Honeywell', '6160',            'teclado',      9,  3,  72.50),
(4,  'SEN-PIR',   'Sensor de movimiento PIR',        'Honeywell', 'IS3035',          'sensor',      35, 10,  18.90),
(5,  'SEN-MAG',   'Contacto magnético inalámbrico',  'Honeywell', '5816',            'sensor',      24, 10,  22.40),
(6,  'SEN-HUMO',  'Detector de humo fotoeléctrico',  'System Sensor', '2W-B',        'sensor',       4,  5,  35.00),
(7,  'COM-GSM',   'Comunicador GSM/IP',              'Honeywell', 'LTE-IA',          'comunicador',  5,  2, 189.00),
(8,  'SIR-30W',   'Sirena exterior 30 W',            'Genérica',  'SR-30',           'sirena',      12,  4,  16.00),
(9,  'CAM-B4MP',  'Cámara IP bala 4 MP',             'Hikvision', 'DS-2CD1043G2',    'camara',      14,  6,  58.00),
(10, 'CAM-D4MP',  'Cámara IP domo 4 MP',             'Hikvision', 'DS-2CD1143G2',    'camara',       3,  6,  61.00),
(11, 'NVR-8CH',   'Grabador NVR 8 canales',          'Hikvision', 'DS-7608NI-K1',    'grabador',     4,  2, 132.00),
(12, 'VP-MON7',   'Monitor de videoportero 7"',      'Hikvision', 'DS-KH6320-WTE1',  'videoportero', 5,  2, 118.00),
(13, 'VP-TIM',    'Timbre de videoportero IP',       'Hikvision', 'DS-KV6113-WPE1',  'videoportero', 6,  2,  96.00),
(14, 'FUE-12V',   'Fuente de poder 12 V 5 A',        'Genérica',  'PS-12V5A',        'fuente',      10,  4,  24.00),
(15, 'BAT-7AH',   'Batería de respaldo 12 V 7 Ah',   'Genérica',  'BT-7AH',          'accesorio',    7,  8,  19.50),
(16, 'CAB-UTP',   'Cable UTP Cat 6 (rollo 305 m)',   'Genérica',  'UTP6-305',        'accesorio',    3,  2,  89.00);

INSERT INTO movimientos_inventario (equipo_id, tipo, cantidad, referencia, nota, usuario_id, fecha) VALUES
(1,  'entrada', 8,  'FAC-000812', 'Compra inicial',              1, DATE_SUB(NOW(), INTERVAL 60 DAY)),
(4,  'entrada', 40, 'FAC-000812', 'Compra inicial',              1, DATE_SUB(NOW(), INTERVAL 60 DAY)),
(9,  'entrada', 20, 'FAC-000845', 'Compra de cámaras',           2, DATE_SUB(NOW(), INTERVAL 40 DAY)),
(15, 'salida',  3,  'OT-2026-0003', 'Cambio de baterías',        3, DATE_SUB(NOW(), INTERVAL 20 DAY)),
(10, 'ajuste',  -1, NULL,       'Equipo dañado en bodega',       2, DATE_SUB(NOW(), INTERVAL 10 DAY));

INSERT INTO equipos_instalados (instalacion_id, equipo_id, numero_serie, ubicacion, fecha_instalacion, estado) VALUES
(1, 1,  'V48-2291034', 'Cuarto de máquinas',      DATE_SUB(CURDATE(), INTERVAL 420 DAY), 'operativo'),
(1, 3,  'K61-889120',  'Entrada principal',       DATE_SUB(CURDATE(), INTERVAL 420 DAY), 'operativo'),
(1, 4,  NULL,          'Zona 2 - Sala',           DATE_SUB(CURDATE(), INTERVAL 420 DAY), 'operativo'),
(1, 5,  NULL,          'Zona 1 - Puerta principal', DATE_SUB(CURDATE(), INTERVAL 420 DAY), 'falla'),
(1, 7,  'LTE-5521098', 'Junto al panel',          DATE_SUB(CURDATE(), INTERVAL 420 DAY), 'operativo'),
(3, 11, 'NVR-K1-77812', 'Oficina gerencia',       DATE_SUB(CURDATE(), INTERVAL 610 DAY), 'operativo'),
(3, 9,  'CB-440912',   'Fachada',                 DATE_SUB(CURDATE(), INTERVAL 610 DAY), 'operativo'),
(3, 10, 'CD-551903',   'Área de cajas',           DATE_SUB(CURDATE(), INTERVAL 610 DAY), 'operativo'),
(5, 12, 'KH-63209981', 'Sala',                    DATE_SUB(CURDATE(), INTERVAL 150 DAY), 'operativo'),
(5, 13, 'KV-61130021', 'Puerta peatonal',         DATE_SUB(CURDATE(), INTERVAL 150 DAY), 'operativo'),
(5, 13, 'KV-61130022', 'Puerta vehicular',        DATE_SUB(CURDATE(), INTERVAL 150 DAY), 'operativo'),
(10, 9, 'CB-991201',   'Garita principal',        DATE_SUB(CURDATE(), INTERVAL 365 DAY), 'operativo'),
(10, 11, 'NVR-K1-99120', 'Rectorado',             DATE_SUB(CURDATE(), INTERVAL 365 DAY), 'operativo');

-- ---------------------------------------------------------------------
-- Planes de mantenimiento preventivo
-- ---------------------------------------------------------------------
INSERT INTO planes_mantenimiento (id, instalacion_id, descripcion, frecuencia_dias, proxima_fecha, tecnico_id, activo) VALUES
(1, 3,  'Limpieza de cámaras y revisión de grabación', 90,  DATE_ADD(CURDATE(), INTERVAL 3 DAY),  2, 1),
(2, 6,  'Prueba de zonas y cambio de batería',          180, DATE_ADD(CURDATE(), INTERVAL 5 DAY),  1, 1),
(3, 7,  'Prueba de zonas y comunicación con la central', 180, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  1, 1),
(4, 10, 'Revisión integral del sistema del campus',     90,  DATE_ADD(CURDATE(), INTERVAL 20 DAY), 4, 1),
(5, 5,  'Revisión de videoportero y timbres',           365, DATE_ADD(CURDATE(), INTERVAL 45 DAY), 3, 1),
(6, 1,  'Mantenimiento preventivo de alarma',           180, DATE_ADD(CURDATE(), INTERVAL 12 DAY), 1, 1);

-- ---------------------------------------------------------------------
-- Órdenes de trabajo en distintos estados (para dashboard y agenda)
-- ---------------------------------------------------------------------
INSERT INTO ordenes_trabajo (id, codigo, instalacion_id, tipo, prioridad, estado, descripcion, tecnico_id, plan_id, fecha_programada, fecha_inicio, fecha_cierre, origen, creado_por, creado_en) VALUES
(1,  'OT-2026-0001', 1,  'correctivo',    'alta',    'completada', 'Zona 1 en falla permanente, revisar contacto de la puerta principal.', 1, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 40 DAY), '08:30:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 40 DAY), '08:30:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 40 DAY), '10:30:00'), 'portal_cliente', 7, DATE_SUB(NOW(), INTERVAL 41 DAY)),
(2,  'OT-2026-0002', 3,  'mantenimiento', 'media',   'completada', 'Mantenimiento trimestral de CCTV.',                                    2, 1,    TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 35 DAY), '10:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 35 DAY), '10:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 35 DAY), '12:00:00'), 'plan_preventivo', 2, DATE_SUB(NOW(), INTERVAL 38 DAY)),
(3,  'OT-2026-0003', 6,  'mantenimiento', 'media',   'completada', 'Cambio de baterías del panel y prueba de sirenas.',                    1, 2,    TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 20 DAY), '11:30:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 20 DAY), '11:30:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 20 DAY), '13:30:00'), 'plan_preventivo', 2, DATE_SUB(NOW(), INTERVAL 22 DAY)),
(4,  'OT-2026-0004', 9,  'instalacion',   'alta',    'completada', 'Instalación de sistema de alarma con 6 zonas.',                       1, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 90 DAY), '14:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 90 DAY), '14:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 89 DAY), '16:00:00'), 'interno', 2, DATE_SUB(NOW(), INTERVAL 95 DAY)),
(5,  'OT-2026-0005', 5,  'correctivo',    'media',   'completada', 'El monitor no recibe llamadas del timbre vehicular.',                  3, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 15 DAY), '15:30:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 15 DAY), '15:30:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 15 DAY), '17:30:00'), 'interno', 2, DATE_SUB(NOW(), INTERVAL 16 DAY)),
(6,  'OT-2026-0006', 10, 'inspeccion',    'baja',    'completada', 'Inspección de cámaras perimetrales.',                                  4, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 10 DAY), '09:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 10 DAY), '09:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 10 DAY), '11:00:00'), 'interno', 2, DATE_SUB(NOW(), INTERVAL 12 DAY)),
(7,  'OT-2026-0007', 12, 'instalacion',   'alta',    'completada', 'Instalación de 4 cámaras IP y NVR.',                                   2, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 30 DAY), '16:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 30 DAY), '16:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 29 DAY), '18:00:00'), 'interno', 2, DATE_SUB(NOW(), INTERVAL 33 DAY)),
(8,  'OT-2026-0008', 2,  'correctivo',    'urgente', 'en_progreso','Alarma se dispara sola en la madrugada.',                              1, NULL, TIMESTAMP(CURDATE(), '08:30:00'),                             TIMESTAMP(CURDATE(), '08:30:00'),                             NULL, 'interno', 2, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '10:30:00')),
(9,  'OT-2026-0009', 4,  'correctivo',    'alta',    'asignada',   'Comunicador sin reportar a la central desde hace 2 días.',            1, NULL, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00'),   NULL, NULL, 'interno', 2, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '10:00:00')),
(10, 'OT-2026-0010', 11, 'correctivo',    'media',   'asignada',   'Instalar segundo monitor en dormitorio.',                              3, NULL, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '11:30:00'),   NULL, NULL, 'interno', 2, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '11:30:00')),
(11, 'OT-2026-0011', 3,  'mantenimiento', 'media',   'asignada',   'Mantenimiento trimestral de CCTV.',                                    2, 1,    TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 3 DAY), '14:00:00'),   NULL, NULL, 'plan_preventivo', 2, TIMESTAMP(CURDATE(), '14:00:00')),
(12, 'OT-2026-0012', 7,  'mantenimiento', 'media',   'pendiente',  'Prueba de zonas y comunicación con la central.',                       NULL, 3, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '15:30:00'),  NULL, NULL, 'plan_preventivo', 2, TIMESTAMP(CURDATE(), '15:30:00')),
(13, 'OT-2026-0013', 1,  'correctivo',    'baja',    'pendiente',  'El teclado pita al armar el sistema.',                                 NULL, NULL, NULL, NULL, NULL, 'portal_cliente', 7, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:00:00')),
(14, 'OT-2026-0014', 6,  'inspeccion',    'media',   'asignada',   'Inspección de cámaras tras robo en local vecino.',                     2, NULL, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 4 DAY), '16:00:00'),   NULL, NULL, 'interno', 2, TIMESTAMP(CURDATE(), '16:00:00')),
(15, 'OT-2026-0015', 8,  'instalacion',   'baja',    'cancelada',  'Reubicación de cámaras (cancelada por remodelación).',                 2, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:30:00'),   NULL, NULL, 'interno', 2, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 8 DAY), '08:30:00')),
(16, 'OT-2026-0016', 10, 'correctivo',    'alta',    'pendiente',  'Barrera vehicular no abre con la tarjeta.',                            NULL, NULL, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '10:00:00'), NULL, NULL, 'interno', 2, TIMESTAMP(CURDATE(), '10:00:00')),
(17, 'OT-2026-0017', 2,  'mantenimiento', 'media',   'completada', 'Mantenimiento semestral de alarma y cámaras.',                         1, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 60 DAY), '11:30:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 60 DAY), '11:30:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 60 DAY), '13:30:00'), 'interno', 2, DATE_SUB(NOW(), INTERVAL 62 DAY)),
(18, 'OT-2026-0018', 4,  'instalacion',   'media',   'completada', 'Ampliación de 4 sensores PIR en bodega.',                              1, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 75 DAY), '14:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 75 DAY), '14:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 75 DAY), '16:00:00'), 'interno', 2, DATE_SUB(NOW(), INTERVAL 78 DAY));

-- Informes de visita de las órdenes completadas
INSERT INTO informes_visita (orden_id, diagnostico, trabajos_realizados, recomendaciones, estado_sistema, firma_nombre, calificacion, creado_en) VALUES
(1,  'Contacto magnético con batería agotada.', 'Se reemplazó el contacto 5816 de la zona 1 y se probó la comunicación con la central.', 'Revisar las baterías de los sensores inalámbricos cada 12 meses.', 'operativo', 'Juan Mora', 5, DATE_SUB(NOW(), INTERVAL 40 DAY)),
(2,  'Lentes con polvo y disco al 80 %.',       'Limpieza de 6 cámaras, ajuste de enfoque y depuración de grabaciones antiguas.',   'Programar reemplazo del disco duro en 6 meses.',                 'con_observaciones', 'Gerente El Faro', 4, DATE_SUB(NOW(), INTERVAL 35 DAY)),
(3,  'Batería del panel con 9,8 V.',            'Cambio de 3 baterías de respaldo y prueba de sirenas.',                           NULL,                                                             'operativo', 'Jefa de local', 5, DATE_SUB(NOW(), INTERVAL 20 DAY)),
(4,  NULL,                                      'Instalación de panel VISTA-48LA, teclado, 4 PIR, 2 contactos y comunicador.',     'Capacitar a todos los miembros de la familia en el uso del teclado.', 'operativo', 'Luis Cedeño', 5, DATE_SUB(NOW(), INTERVAL 89 DAY)),
(5,  'Timbre vehicular con IP duplicada.',      'Se asignó IP fija al timbre y se reconfiguró el monitor.',                        'No conectar equipos nuevos sin consultar al soporte técnico.',   'operativo', 'María José Alvarado', 4, DATE_SUB(NOW(), INTERVAL 15 DAY)),
(6,  'Cámara 3 con imagen nocturna deficiente.', 'Revisión de 8 cámaras; se reorientó la cámara 3.',                               'Reemplazar el reflector infrarrojo de la cámara 3.',             'con_observaciones', 'Inspector del colegio', 3, DATE_SUB(NOW(), INTERVAL 10 DAY)),
(7,  NULL,                                      'Instalación de 4 cámaras bala 4 MP y NVR de 8 canales con acceso remoto.',        NULL,                                                             'operativo', 'María José Alvarado', 5, DATE_SUB(NOW(), INTERVAL 29 DAY)),
(17, NULL,                                      'Prueba de zonas, limpieza de cámaras y actualización de firmware.',               NULL,                                                             'operativo', 'Carlos Villacís', 4, DATE_SUB(NOW(), INTERVAL 60 DAY)),
(18, NULL,                                      'Instalación y programación de 4 sensores PIR adicionales.',                       NULL,                                                             'operativo', 'Bodeguero', 5, DATE_SUB(NOW(), INTERVAL 75 DAY));

INSERT INTO materiales_informe (informe_id, equipo_id, cantidad) VALUES
(1, 5, 1), (3, 15, 3), (4, 1, 1), (4, 3, 1), (4, 4, 4), (4, 5, 2), (4, 7, 1), (7, 9, 4), (7, 11, 1), (9, 4, 4);

-- Algunos registros de auditoría iniciales
INSERT INTO auditoria (usuario_id, accion, entidad, entidad_id, detalle, ip, fecha) VALUES
(1, 'LOGIN',  'usuarios',        1,  'Inicio de sesión correcto',          '127.0.0.1', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 'CREAR',  'ordenes_trabajo', 8,  'Orden OT-2026-0008 creada',          '127.0.0.1', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(7, 'CREAR',  'ordenes_trabajo', 13, 'Solicitud desde el portal del cliente', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 1 DAY));
