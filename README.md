# Centinela · Gestión de Servicios de Seguridad Electrónica

Sistema web para empresas que instalan y mantienen sistemas de seguridad electrónica (alarmas, CCTV, videoporteros y control de acceso).

| Capa | Tecnología |
|---|---|
| Base de datos | MySQL 8 / MariaDB 10.4+ (XAMPP) |
| Backend | PHP 7.4 o superior, puro y sin frameworks (API REST con PDO) |
| Frontend | React 18 + Vite, desplegable en GitHub Pages |

---

## Módulos incluidos en esta versión

| N.º | Módulo | Backend | Frontend |
|---|---|---|---|
| 1 | Usuarios, roles y seguridad (login, auditoría) | `AuthController`, `UsuarioController`, `AuditoriaController` | `Login`, `Usuarios`, `Auditoria`, `Perfil` |
| 2 | Clientes (validación de cédula y RUC) | `ClienteController` | `Clientes`, `ClienteDetalle` |
| 3 | Instalaciones y mapa | `InstalacionController` | `Instalaciones`, `InstalacionDetalle`, `MapaInstalaciones` |
| 4 | Inventario y kárdex | `EquipoController` | `Inventario` |
| 5 | Órdenes de trabajo | `OrdenController` | `Ordenes`, `OrdenDetalle`, `FormularioOrden` |
| 6 | Técnicos y agenda | `TecnicoController` | `Tecnicos`, `Agenda` |
| 9 | Dashboard e indicadores | `DashboardController` | `Dashboard` |
| — | Tolerancia a fallos | `SistemaController`, `Registro`, `Respaldo` | `Sistema`, `EstadoConexion`, `LimiteErrores` |

> La base de datos está diseñada completa desde el inicio. Los módulos que aún no aparecen en esta tabla se implementan en las siguientes etapas.

### Roles

| Rol | Qué puede hacer |
|---|---|
| Administrador | Todo, incluidos usuarios y auditoría |
| Supervisor | Gestión de clientes y operación diaria |
| Técnico | Consultar y ejecutar los trabajos que tiene asignados |
| Cliente | Consultar la información de sus propios servicios |

---

## Instalación local (XAMPP + VS Code)

### Requisitos

- [XAMPP](https://www.apachefriends.org/) con PHP 7.4 o superior (probado en 7.4 y 8.3)
- [Node.js 20 LTS](https://nodejs.org/) o superior
- [Visual Studio Code](https://code.visualstudio.com/)

### 1. Ubicar el proyecto

Copiar la carpeta `centinela` dentro de `C:\xampp\htdocs`. Debe quedar así: `C:\xampp\htdocs\centinela\backend\index.php`.

### 2. Crear la base de datos

1. Abrir el **XAMPP Control Panel** e iniciar **Apache** y **MySQL**.
2. Entrar a <http://localhost/phpmyadmin>, pestaña **Importar**.
3. Importar, en este orden:
   - `database/01_esquema.sql` (crea la base `centinela` con sus tablas)
   - `database/02_datos_prueba.sql` (datos de demostración)

### 3. Verificar el backend

Abrir <http://localhost/centinela/backend/api>. Debe responder `"base_datos":"ok"`.

Si MySQL tiene contraseña, se crea `backend/config/config.local.php`:

```php
<?php
return ['db' => ['usuario' => 'root', 'clave' => 'su_clave']];
```

### 4. Ejecutar el frontend

```bash
cd C:\xampp\htdocs\centinela\frontend
copy .env.example .env
npm install
npm run dev
```

Abrir <http://localhost:5173>.

### Cuentas de demostración

Contraseña para todas: `Centinela2026*`

| Rol | Correo |
|---|---|
| Administrador | admin@centinela.ec |
| Supervisor | supervisor@centinela.ec |
| Técnico | jquinonez@centinela.ec |
| Cliente | mora.andrade@correo.ec |

---

## Pruebas automáticas de la API

```bash
php backend/pruebas/prueba_api.php http://localhost/centinela/backend
```

Verifica los flujos de cada módulo incluido: permisos por rol, validaciones y transacciones. Crea datos de prueba, así que al terminar conviene volver a importar los dos scripts SQL.

---

## Estructura del proyecto

```
centinela/
├── database/
│   ├── 01_esquema.sql            Tablas, relaciones, restricciones y vista
│   └── 02_datos_prueba.sql       Datos de demostración (Guayaquil)
├── backend/                      API REST en PHP puro
│   ├── index.php                 Punto de entrada único (Front Controller)
│   ├── routes.php                Tabla de rutas y permisos por rol
│   ├── .htaccess                 Reescritura de URL para Apache
│   ├── config/config.php         Configuración (BD, JWT, CORS)
│   ├── core/                     Router, Request, Response, Database, Jwt, Auth, Validator, Auditoria
│   ├── controllers/              Un controlador por módulo
│   ├── herramientas/respaldo.php Respaldo programado de la base de datos
│   ├── logs/                     Registro de eventos y errores
│   ├── respaldos/                Copias de seguridad de la base de datos
│   ├── pruebas/prueba_api.php    Pruebas automáticas
│   └── Dockerfile                Imagen para publicar en la nube
├── frontend/                     React + Vite
│   ├── src/api/cliente.js        Conexión con la API
│   ├── src/context/              Sesión y avisos
│   ├── src/components/           Componentes reutilizables
│   ├── src/pages/                Una pantalla por módulo
│   └── src/utils/                Formatos y catálogos
└── .github/workflows/            Despliegue automático en GitHub Pages
```

---

## Seguridad implementada

- Contraseñas con hash **bcrypt** (`password_hash`) y política de contraseña fuerte.
- Sesión con **JWT** firmado con HMAC-SHA256, con implementación propia y expiración de 8 horas.
- Bloqueo temporal de la cuenta tras 5 intentos fallidos de inicio de sesión.
- **Control de acceso por rol** en cada ruta y por propietario.
- **Consultas preparadas** (PDO) en todas las operaciones, contra la inyección SQL.
- **Transacciones** en las operaciones compuestas.
- **CORS** restringido a los orígenes autorizados y cabeceras de seguridad HTTP.
- **Bitácora de auditoría** de inicios de sesión y cambios.

---

## Tolerancia a fallos

| Técnica | Dónde | Qué evita |
|---|---|---|
| Reintento con espera exponencial de la conexión a MySQL (3 intentos) | `core/Database.php` | Que un corte momentáneo de la base tumbe la petición |
| Respuesta 503 con `Retry-After` cuando la base no está disponible | `index.php` | Que el cliente reciba un error genérico sin saber si debe reintentar |
| Tiempo límite de 12 s y reintentos automáticos de las consultas | `frontend/src/api/cliente.js` | Pantallas colgadas o vacías ante fallos temporales de red |
| Caché de respaldo de las consultas (degradación elegante) | `frontend/src/hooks/useApi.js` | Que el usuario pierda la información cuando el servidor cae |
| Monitor de salud y aviso de conexión con reconexión automática | `/api/salud`, `EstadoConexion.jsx` | Que el usuario no sepa qué pasa ni cuándo vuelve el servicio |
| Contención de errores de la interfaz (Error Boundary) | `LimiteErrores.jsx` | Que un error en una pantalla deje toda la aplicación en blanco |
| Registro de eventos y errores con identificador de petición | `core/Registro.php`, `backend/logs/` | Fallos sin rastro que no se pueden diagnosticar |
| Respaldo automático diario, manual y programado con verificación SHA-256 | `core/Respaldo.php`, `herramientas/respaldo.php` | Pérdida definitiva de datos |

**Respaldo programado en Windows:** en el Programador de tareas se crea una tarea diaria que ejecute:

```
C:\xampp\php\php.exe C:\xampp\htdocs\centinela\backend\herramientas\respaldo.php
```

**Restaurar un respaldo:** en phpMyAdmin, seleccionar la base `centinela`, pestaña **Importar**, y elegir el archivo `.sql` de `backend/respaldos/`.

---

## Despliegue

- **Frontend:** GitHub Pages mediante `.github/workflows/desplegar-frontend.yml`. Se define la variable `VITE_API_URL` en el repositorio.
- **Backend:** cualquier hosting con PHP 7.4+ y MySQL, o un contenedor a partir de `backend/Dockerfile`.
