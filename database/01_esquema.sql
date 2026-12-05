-- =====================================================================
-- CENTINELA - Sistema de Gestión de Servicios de Seguridad Electrónica
-- Script 01: creación de la base de datos y de todas las tablas
-- Compatible con MySQL 8.x y MariaDB 10.4+ (XAMPP)
-- =====================================================================

SET NAMES utf8mb4;

DROP DATABASE IF EXISTS centinela;
CREATE DATABASE centinela CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE centinela;

-- ---------------------------------------------------------------------
-- MÓDULO 2: CLIENTES
-- Personas o empresas que contratan los servicios de seguridad.
-- Se crea antes que usuarios porque un usuario con rol "cliente"
-- queda vinculado a un registro de esta tabla.
-- ---------------------------------------------------------------------
CREATE TABLE clientes (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tipo            ENUM('persona','empresa') NOT NULL DEFAULT 'persona',
    nombre          VARCHAR(150) NOT NULL,
    identificacion  VARCHAR(13)  NOT NULL,              -- cédula (10) o RUC (13)
    email           VARCHAR(120) NULL,
    telefono        VARCHAR(20)  NULL,
    direccion       VARCHAR(200) NULL,
    ciudad          VARCHAR(80)  NOT NULL DEFAULT 'Guayaquil',
    activo          TINYINT(1)   NOT NULL DEFAULT 1,
    creado_en       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en  DATETIME     NULL ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_clientes_identificacion (identificacion),
    KEY idx_clientes_nombre (nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MÓDULO 1: USUARIOS Y SEGURIDAD
-- Cuentas de acceso con su rol. Las contraseñas se guardan
-- siempre como hash (password_hash de PHP, algoritmo bcrypt).
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
    id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre            VARCHAR(120) NOT NULL,
    email             VARCHAR(120) NOT NULL,
    password_hash     VARCHAR(255) NOT NULL,
    rol               ENUM('admin','supervisor','tecnico','cliente') NOT NULL,
    telefono          VARCHAR(20)  NULL,
    cliente_id        INT UNSIGNED NULL,                  -- solo para rol cliente
    activo            TINYINT(1)   NOT NULL DEFAULT 1,
    intentos_fallidos TINYINT UNSIGNED NOT NULL DEFAULT 0, -- protección contra fuerza bruta
    bloqueado_hasta   DATETIME     NULL,
    ultimo_acceso     DATETIME     NULL,
    creado_en         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_usuarios_email (email),
    CONSTRAINT fk_usuarios_cliente FOREIGN KEY (cliente_id)
        REFERENCES clientes(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MÓDULO 6: TÉCNICOS Y AGENDA
-- Datos operativos del personal técnico (cada técnico es un usuario).
-- ---------------------------------------------------------------------
CREATE TABLE tecnicos (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id    INT UNSIGNED NOT NULL,
    especialidad  ENUM('alarmas','cctv','videoporteros','control_acceso','incendio','general')
                  NOT NULL DEFAULT 'general',
    zona          VARCHAR(80)  NULL,                      -- zona de Guayaquil que cubre
    disponible    TINYINT(1)   NOT NULL DEFAULT 1,
    UNIQUE KEY uq_tecnicos_usuario (usuario_id),
    CONSTRAINT fk_tecnicos_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MÓDULO 3: INSTALACIONES
-- Cada sitio protegido de un cliente (casa, local, oficina), con su
-- ubicación en el mapa y el número de cuenta en la central de monitoreo.
-- ---------------------------------------------------------------------
CREATE TABLE instalaciones (
    id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id        INT UNSIGNED NOT NULL,
    nombre            VARCHAR(120) NOT NULL,
    direccion         VARCHAR(200) NOT NULL,
    sector            VARCHAR(80)  NULL,
    latitud           DECIMAL(10,7) NULL,
    longitud          DECIMAL(10,7) NULL,
    tipo_sistema      ENUM('alarma','cctv','videoportero','control_acceso','incendio','mixto') NOT NULL,
    cuenta_monitoreo  VARCHAR(10)  NULL,                  -- cuenta Contact ID en la central
    estado            ENUM('activa','suspendida','retirada') NOT NULL DEFAULT 'activa',
    fecha_instalacion DATE         NULL,
    observaciones     TEXT         NULL,
    creado_en         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_instalaciones_cuenta (cuenta_monitoreo),
    KEY idx_instalaciones_cliente (cliente_id),
    CONSTRAINT fk_instalaciones_cliente FOREIGN KEY (cliente_id)
        REFERENCES clientes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MÓDULO 4: INVENTARIO DE EQUIPOS
-- Catálogo de productos con su stock y el historial de movimientos.
-- ---------------------------------------------------------------------
CREATE TABLE equipos (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    codigo           VARCHAR(30)  NOT NULL,
    nombre           VARCHAR(150) NOT NULL,
    marca            VARCHAR(60)  NULL,
    modelo           VARCHAR(60)  NULL,
    categoria        ENUM('panel','teclado','sensor','camara','grabador','videoportero',
                          'comunicador','sirena','fuente','accesorio') NOT NULL,
    stock            INT          NOT NULL DEFAULT 0,
    stock_minimo     INT          NOT NULL DEFAULT 0,
    precio_unitario  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    activo           TINYINT(1)   NOT NULL DEFAULT 1,
    creado_en        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_equipos_codigo (codigo),
    CONSTRAINT chk_equipos_stock CHECK (stock >= 0)
) ENGINE=InnoDB;

CREATE TABLE movimientos_inventario (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    equipo_id   INT UNSIGNED NOT NULL,
    tipo        ENUM('entrada','salida','ajuste') NOT NULL,
    cantidad    INT          NOT NULL,                    -- en "ajuste" puede ser negativo
    referencia  VARCHAR(60)  NULL,                        -- p. ej. código de la orden de trabajo
    nota        VARCHAR(200) NULL,
    usuario_id  INT UNSIGNED NULL,
    fecha       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_mov_equipo (equipo_id),
    CONSTRAINT fk_mov_equipo  FOREIGN KEY (equipo_id)  REFERENCES equipos(id)  ON DELETE CASCADE,
    CONSTRAINT fk_mov_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Equipos físicamente instalados en cada sitio (hoja de vida del sistema)
CREATE TABLE equipos_instalados (
    id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    instalacion_id     INT UNSIGNED NOT NULL,
    equipo_id          INT UNSIGNED NOT NULL,
    numero_serie       VARCHAR(60)  NULL,
    ubicacion          VARCHAR(100) NULL,                 -- p. ej. "Zona 3 - Puerta trasera"
    fecha_instalacion  DATE         NULL,
    estado             ENUM('operativo','falla','retirado') NOT NULL DEFAULT 'operativo',
    KEY idx_eqi_instalacion (instalacion_id),
    CONSTRAINT fk_eqi_instalacion FOREIGN KEY (instalacion_id) REFERENCES instalaciones(id) ON DELETE CASCADE,
    CONSTRAINT fk_eqi_equipo      FOREIGN KEY (equipo_id)      REFERENCES equipos(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MÓDULO 7: MANTENIMIENTO PREVENTIVO
-- Planes periódicos que generan órdenes de trabajo automáticamente.
-- ---------------------------------------------------------------------
CREATE TABLE planes_mantenimiento (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    instalacion_id   INT UNSIGNED NOT NULL,
    descripcion      VARCHAR(200) NOT NULL,
    frecuencia_dias  SMALLINT UNSIGNED NOT NULL,          -- 30, 90, 180, 365...
    proxima_fecha    DATE         NOT NULL,
    tecnico_id       INT UNSIGNED NULL,                   -- técnico sugerido
    activo           TINYINT(1)   NOT NULL DEFAULT 1,
    creado_en        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_planes_fecha (proxima_fecha),
    CONSTRAINT fk_planes_instalacion FOREIGN KEY (instalacion_id) REFERENCES instalaciones(id) ON DELETE CASCADE,
    CONSTRAINT fk_planes_tecnico     FOREIGN KEY (tecnico_id)     REFERENCES tecnicos(id)      ON DELETE SET NULL,
    CONSTRAINT chk_planes_frecuencia CHECK (frecuencia_dias > 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MÓDULO 5: ÓRDENES DE TRABAJO
-- Toda visita técnica: instalación, mantenimiento, correctivo o inspección.
-- ---------------------------------------------------------------------
CREATE TABLE ordenes_trabajo (
    id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    codigo            VARCHAR(20)  NULL,                  -- OT-2026-0001 (se genera al crear)
    instalacion_id    INT UNSIGNED NOT NULL,
    tipo              ENUM('instalacion','mantenimiento','correctivo','inspeccion') NOT NULL,
    prioridad         ENUM('baja','media','alta','urgente') NOT NULL DEFAULT 'media',
    estado            ENUM('pendiente','asignada','en_progreso','completada','cancelada')
                      NOT NULL DEFAULT 'pendiente',
    descripcion       TEXT         NOT NULL,
    tecnico_id        INT UNSIGNED NULL,
    plan_id           INT UNSIGNED NULL,                  -- si la generó un plan preventivo
    fecha_programada  DATETIME     NULL,
    fecha_inicio      DATETIME     NULL,
    fecha_cierre      DATETIME     NULL,
    origen            ENUM('interno','portal_cliente','plan_preventivo') NOT NULL DEFAULT 'interno',
    creado_por        INT UNSIGNED NULL,
    creado_en         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_ordenes_codigo (codigo),
    KEY idx_ordenes_estado (estado),
    KEY idx_ordenes_fecha (fecha_programada),
    CONSTRAINT fk_ordenes_instalacion FOREIGN KEY (instalacion_id) REFERENCES instalaciones(id) ON DELETE CASCADE,
    CONSTRAINT fk_ordenes_tecnico     FOREIGN KEY (tecnico_id)     REFERENCES tecnicos(id) ON DELETE SET NULL,
    CONSTRAINT fk_ordenes_plan        FOREIGN KEY (plan_id)        REFERENCES planes_mantenimiento(id) ON DELETE SET NULL,
    CONSTRAINT fk_ordenes_creador     FOREIGN KEY (creado_por)     REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MÓDULO 8: INFORMES DE VISITA
-- Cierre técnico de una orden: trabajo realizado, materiales y firma.
-- ---------------------------------------------------------------------
CREATE TABLE informes_visita (
    id                    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    orden_id              INT UNSIGNED NOT NULL,
    diagnostico           TEXT         NULL,
    trabajos_realizados   TEXT         NOT NULL,
    recomendaciones       TEXT         NULL,
    estado_sistema        ENUM('operativo','con_observaciones','fuera_de_servicio') NOT NULL,
    firma_nombre          VARCHAR(120) NULL,              -- quien recibe el trabajo
    firma_imagen          MEDIUMTEXT   NULL,              -- firma dibujada (data URL PNG)
    calificacion          TINYINT UNSIGNED NULL,          -- 1 a 5, satisfacción del cliente
    creado_en             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_informes_orden (orden_id),
    CONSTRAINT fk_informes_orden FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id) ON DELETE CASCADE,
    CONSTRAINT chk_informes_calificacion CHECK (calificacion IS NULL OR calificacion BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE materiales_informe (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    informe_id  INT UNSIGNED NOT NULL,
    equipo_id   INT UNSIGNED NOT NULL,
    cantidad    INT UNSIGNED NOT NULL,
    CONSTRAINT fk_mat_informe FOREIGN KEY (informe_id) REFERENCES informes_visita(id) ON DELETE CASCADE,
    CONSTRAINT fk_mat_equipo  FOREIGN KEY (equipo_id)  REFERENCES equipos(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MÓDULO 1 (seguridad): BITÁCORA DE AUDITORÍA
-- Registro de quién hizo qué y cuándo. Solo la consulta el administrador.
-- ---------------------------------------------------------------------
CREATE TABLE auditoria (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id  INT UNSIGNED NULL,
    accion      VARCHAR(40)  NOT NULL,                    -- LOGIN, CREAR, EDITAR, ELIMINAR...
    entidad     VARCHAR(40)  NOT NULL,                    -- tabla o módulo afectado
    entidad_id  INT UNSIGNED NULL,
    detalle     VARCHAR(500) NULL,
    ip          VARCHAR(45)  NULL,
    fecha       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_auditoria_fecha (fecha),
    CONSTRAINT fk_auditoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- VISTA para el MÓDULO 9 (Dashboard): resumen de órdenes con sus datos
-- relacionados, para no repetir los JOIN en cada consulta.
-- ---------------------------------------------------------------------
CREATE VIEW v_ordenes AS
SELECT  o.*,
        i.nombre        AS instalacion_nombre,
        i.direccion     AS instalacion_direccion,
        i.sector        AS instalacion_sector,
        i.latitud, i.longitud,
        c.id            AS cliente_id,
        c.nombre        AS cliente_nombre,
        c.telefono      AS cliente_telefono,
        u.nombre        AS tecnico_nombre
FROM ordenes_trabajo o
JOIN instalaciones i ON i.id = o.instalacion_id
JOIN clientes c      ON c.id = i.cliente_id
LEFT JOIN tecnicos t ON t.id = o.tecnico_id
LEFT JOIN usuarios u ON u.id = t.usuario_id;
