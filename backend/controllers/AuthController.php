<?php
/**
 * MÓDULO 1 - Autenticación.
 * Inicio de sesión, datos del usuario actual y cambio de contraseña.
 */
class AuthController extends Controller
{
    /**
     * POST /api/auth/login
     * Verifica credenciales y entrega un token JWT.
     * Tras varios intentos fallidos la cuenta se bloquea temporalmente.
     */
    public function login(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, [
            'email' => 'requerido|email',
            'clave' => 'requerido|texto',
        ]);
        $cfg = $GLOBALS['config'];

        $usuario = Database::uno('SELECT * FROM usuarios WHERE email = ?', [mb_strtolower($datos['email'])]);

        // Mensaje genérico para no revelar si el correo existe.
        $errorCredenciales = new HttpException(401, 'Correo o contraseña incorrectos');

        if (!$usuario) {
            throw $errorCredenciales;
        }
        if (!$usuario['activo']) {
            throw new HttpException(403, 'La cuenta está desactivada. Contacte al administrador.');
        }
        if ($usuario['bloqueado_hasta'] && strtotime($usuario['bloqueado_hasta']) > time()) {
            $minutos = (int) ceil((strtotime($usuario['bloqueado_hasta']) - time()) / 60);
            throw new HttpException(423, "Cuenta bloqueada por intentos fallidos. Intente en {$minutos} minuto(s).");
        }

        if (!password_verify($datos['clave'], $usuario['password_hash'])) {
            $intentos = $usuario['intentos_fallidos'] + 1;
            $bloqueo = $intentos >= $cfg['max_intentos']
                ? date('Y-m-d H:i:s', time() + $cfg['minutos_bloqueo'] * 60)
                : null;
            Database::actualizar('usuarios', $usuario['id'], [
                'intentos_fallidos' => $bloqueo ? 0 : $intentos,
                'bloqueado_hasta'   => $bloqueo,
            ]);
            Auditoria::registrar($req, 'LOGIN_FALLIDO', 'usuarios', $usuario['id'], "Intento {$intentos}", $usuario['id']);
            throw $errorCredenciales;
        }

        Database::actualizar('usuarios', $usuario['id'], [
            'intentos_fallidos' => 0,
            'bloqueado_hasta'   => null,
            'ultimo_acceso'     => date('Y-m-d H:i:s'),
        ]);
        Auditoria::registrar($req, 'LOGIN', 'usuarios', $usuario['id'], 'Inicio de sesión correcto', $usuario['id']);
        // Respaldo automático diario: se revisa cada vez que entra un administrador.
        if ($usuario['rol'] === 'admin') {
            Respaldo::automaticoSiCorresponde();
        }

        $token = Jwt::crear(['sub' => $usuario['id'], 'rol' => $usuario['rol']], $cfg['jwt_clave'], $cfg['jwt_minutos']);

        Response::ok([
            'token'   => $token,
            'usuario' => $this->perfil($usuario['id']),
        ]);
    }

    /** GET /api/auth/perfil - Datos del usuario que inició sesión. */
    public function perfilActual(Request $req): void
    {
        Response::ok($this->perfil($req->usuario['id']));
    }

    /** PUT /api/auth/clave - Cambio de contraseña del propio usuario. */
    public function cambiarClave(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, [
            'clave_actual' => 'requerido|texto',
            'clave_nueva'  => 'requerido|texto|min:8|max:72',
        ]);
        self::validarFortaleza($datos['clave_nueva']);

        $hash = Database::valor('SELECT password_hash FROM usuarios WHERE id = ?', [$req->usuario['id']]);
        if (!password_verify($datos['clave_actual'], $hash)) {
            throw new HttpException(422, 'Revise los datos ingresados', ['clave_actual' => 'La contraseña actual no es correcta']);
        }

        Database::actualizar('usuarios', $req->usuario['id'], [
            'password_hash' => password_hash($datos['clave_nueva'], PASSWORD_BCRYPT),
        ]);
        Auditoria::registrar($req, 'CAMBIO_CLAVE', 'usuarios', $req->usuario['id']);
        Response::ok(['mensaje' => 'Contraseña actualizada']);
    }

    /**
     * Exige contraseñas con al menos una mayúscula, una minúscula,
     * un número y un símbolo. La usan también los otros controladores.
     */
    public static function validarFortaleza(string $clave, string $campo = 'clave_nueva'): void
    {
        $fuerte = preg_match('/[A-Z]/', $clave) && preg_match('/[a-z]/', $clave)
               && preg_match('/\d/', $clave) && preg_match('/[^A-Za-z0-9]/', $clave);
        if (!$fuerte) {
            throw new HttpException(422, 'Revise los datos ingresados', [
                $campo => 'Debe tener mayúscula, minúscula, número y símbolo',
            ]);
        }
    }

    /** Datos públicos del usuario (nunca se envía el hash de la contraseña). */
    private function perfil(int $id): array
    {
        return Database::uno(
            'SELECT u.id, u.nombre, u.email, u.rol, u.telefono, u.cliente_id, u.ultimo_acceso,
                    t.id AS tecnico_id, c.nombre AS cliente_nombre
             FROM usuarios u
             LEFT JOIN tecnicos t ON t.usuario_id = u.id
             LEFT JOIN clientes c ON c.id = u.cliente_id
             WHERE u.id = ?',
            [$id]
        );
    }
}
