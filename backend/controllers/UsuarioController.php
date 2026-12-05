<?php
/**
 * MÓDULO 1 - Gestión de usuarios (solo administrador).
 */
class UsuarioController extends Controller
{
    /** GET /api/usuarios - Lista con búsqueda por nombre o correo y filtro por rol. */
    public function listar(Request $req): void
    {
        $sql = 'SELECT u.id, u.nombre, u.email, u.rol, u.telefono, u.cliente_id, u.activo,
                       u.ultimo_acceso, u.creado_en, c.nombre AS cliente_nombre
                FROM usuarios u LEFT JOIN clientes c ON c.id = u.cliente_id WHERE 1 = 1';
        $parametros = [];

        if ($texto = $req->q('q')) {
            $sql .= ' AND (u.nombre LIKE ? OR u.email LIKE ?)';
            array_push($parametros, "%{$texto}%", "%{$texto}%");
        }
        if ($rol = $req->q('rol')) {
            $sql .= ' AND u.rol = ?';
            $parametros[] = $rol;
        }
        Response::ok(Database::todos($sql . ' ORDER BY u.nombre', $parametros));
    }

    /** POST /api/usuarios - Crea un usuario. */
    public function crear(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, $this->reglas(true));
        AuthController::validarFortaleza($datos['clave'], 'clave');
        $datos['email'] = mb_strtolower($datos['email']);
        $this->validarCliente($datos);

        $datos['password_hash'] = password_hash($datos['clave'], PASSWORD_BCRYPT);
        unset($datos['clave']);

        $id = Database::insertar('usuarios', $datos);

        // Un usuario técnico necesita también su ficha en la tabla tecnicos.
        if ($datos['rol'] === 'tecnico') {
            Database::insertar('tecnicos', ['usuario_id' => $id]);
        }
        Auditoria::registrar($req, 'CREAR', 'usuarios', $id, "Usuario {$datos['email']} ({$datos['rol']})");
        Response::ok(['id' => $id], 201);
    }

    /** PUT /api/usuarios/{id} - Edita datos, rol, estado o contraseña. */
    public function actualizar(Request $req): void
    {
        $id = $req->id();
        $actual = $this->buscarOFallar('usuarios', $id, 'Usuario');
        $datos = Validator::validar($req->cuerpo, $this->reglas(false), true);

        if ($id === (int) $req->usuario['id'] && (isset($datos['rol']) && $datos['rol'] !== 'admin' || (isset($datos['activo']) && !$datos['activo']))) {
            throw new HttpException(409, 'No puede quitarse el rol de administrador ni desactivar su propia cuenta');
        }
        if (isset($datos['email'])) {
            $datos['email'] = mb_strtolower($datos['email']);
        }
        if (!empty($datos['clave'])) {
            AuthController::validarFortaleza($datos['clave'], 'clave');
            $datos['password_hash'] = password_hash($datos['clave'], PASSWORD_BCRYPT);
        }
        unset($datos['clave']);
        $this->validarCliente(array_merge($actual, $datos));

        Database::actualizar('usuarios', $id, $datos);
        if (($datos['rol'] ?? null) === 'tecnico' && !Database::valor('SELECT id FROM tecnicos WHERE usuario_id = ?', [$id])) {
            Database::insertar('tecnicos', ['usuario_id' => $id]);
        }
        Auditoria::registrar($req, 'EDITAR', 'usuarios', $id, 'Campos: ' . implode(', ', array_keys($datos)));
        Response::ok(['id' => $id]);
    }

    /**
     * DELETE /api/usuarios/{id}
     * Se desactiva en lugar de borrar para conservar el historial
     * (órdenes creadas, auditoría, informes).
     */
    public function eliminar(Request $req): void
    {
        $id = $req->id();
        $this->buscarOFallar('usuarios', $id, 'Usuario');
        if ($id === (int) $req->usuario['id']) {
            throw new HttpException(409, 'No puede desactivar su propia cuenta');
        }
        Database::actualizar('usuarios', $id, ['activo' => 0]);
        Auditoria::registrar($req, 'DESACTIVAR', 'usuarios', $id);
        Response::ok(['id' => $id]);
    }

    private function reglas(bool $creando): array
    {
        return [
            'nombre'     => 'requerido|texto|max:120',
            'email'      => 'requerido|email|max:120',
            'clave'      => ($creando ? 'requerido' : 'opcional') . '|texto|min:8|max:72',
            'rol'        => 'requerido|en:admin,supervisor,tecnico,cliente',
            'telefono'   => 'nulo|texto|max:20',
            'cliente_id' => 'nulo|entero',
            'activo'     => 'opcional|booleano',
        ];
    }

    /** Un usuario con rol cliente debe estar vinculado a un cliente existente. */
    private function validarCliente(array $datos): void
    {
        if (($datos['rol'] ?? '') === 'cliente') {
            if (empty($datos['cliente_id']) || !Database::valor('SELECT id FROM clientes WHERE id = ?', [$datos['cliente_id']])) {
                throw new HttpException(422, 'Revise los datos ingresados', ['cliente_id' => 'Seleccione el cliente al que pertenece']);
            }
        }
    }
}
