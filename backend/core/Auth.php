<?php
/**
 * Autenticación y autorización.
 * Obtiene el usuario a partir del token y comprueba sus permisos por rol.
 */
class Auth
{
    /** Roles del sistema y lo que representan. */
    public const ROLES = ['admin', 'supervisor', 'tecnico', 'cliente'];

    /**
     * Valida el token de la petición y devuelve el usuario activo.
     * Lanza 401 si no hay token, es inválido o la cuenta está desactivada.
     */
    public static function usuario(Request $req): array
    {
        $token = $req->token();
        if (!$token) {
            throw new HttpException(401, 'Debe iniciar sesión');
        }

        $carga = Jwt::verificar($token, $GLOBALS['config']['jwt_clave']);
        if (!$carga) {
            throw new HttpException(401, 'La sesión expiró o no es válida');
        }

        // Se consulta la base en cada petición para que un usuario
        // desactivado pierda el acceso de inmediato.
        $usuario = Database::uno(
            'SELECT u.id, u.nombre, u.email, u.rol, u.cliente_id, u.activo, t.id AS tecnico_id
             FROM usuarios u LEFT JOIN tecnicos t ON t.usuario_id = u.id
             WHERE u.id = ?',
            [$carga['sub']]
        );
        if (!$usuario || !$usuario['activo']) {
            throw new HttpException(401, 'La cuenta no está activa');
        }
        return $usuario;
    }

    /** Lanza 403 si el rol del usuario no está entre los permitidos. */
    public static function exigirRol(array $usuario, array $roles): void
    {
        if (!in_array($usuario['rol'], $roles, true)) {
            throw new HttpException(403, 'No tiene permisos para realizar esta acción');
        }
    }

    /** Indica si el usuario pertenece al personal interno de la empresa. */
    public static function esPersonal(array $usuario): bool
    {
        return in_array($usuario['rol'], ['admin', 'supervisor'], true);
    }
}
