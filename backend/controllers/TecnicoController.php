<?php
/**
 * MÓDULO 6 - Técnicos y agenda.
 */
class TecnicoController extends Controller
{
    /** GET /api/tecnicos - Técnicos con su carga de trabajo y calificación promedio. */
    public function listar(Request $req): void
    {
        Response::ok(Database::todos(
            "SELECT t.id, t.especialidad, t.zona, t.disponible, u.id AS usuario_id, u.nombre, u.email, u.telefono, u.activo,
                    (SELECT COUNT(*) FROM ordenes_trabajo o WHERE o.tecnico_id = t.id
                       AND o.estado IN ('asignada','en_progreso')) AS ordenes_activas,
                    (SELECT COUNT(*) FROM ordenes_trabajo o WHERE o.tecnico_id = t.id
                       AND o.estado = 'completada') AS ordenes_completadas,
                    (SELECT ROUND(AVG(iv.calificacion), 1) FROM informes_visita iv
                       JOIN ordenes_trabajo o ON o.id = iv.orden_id WHERE o.tecnico_id = t.id) AS calificacion_promedio
             FROM tecnicos t JOIN usuarios u ON u.id = t.usuario_id
             ORDER BY u.activo DESC, u.nombre"
        ));
    }

    /**
     * POST /api/tecnicos
     * Crea el usuario (rol técnico) y su ficha técnica en una sola transacción.
     */
    public function crear(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, [
            'nombre'       => 'requerido|texto|max:120',
            'email'        => 'requerido|email|max:120',
            'clave'        => 'requerido|texto|min:8|max:72',
            'telefono'     => 'nulo|texto|max:20',
            'especialidad' => 'requerido|en:alarmas,cctv,videoporteros,control_acceso,incendio,general',
            'zona'         => 'nulo|texto|max:80',
        ]);
        AuthController::validarFortaleza($datos['clave'], 'clave');
        $email = mb_strtolower($datos['email']);
        if (Database::valor('SELECT id FROM usuarios WHERE email = ?', [$email])) {
            throw new HttpException(409, 'Ya existe un usuario con ese correo');
        }

        $id = Database::transaccion(function () use ($datos, $email) {
            $usuarioId = Database::insertar('usuarios', [
                'nombre' => $datos['nombre'], 'email' => $email, 'telefono' => $datos['telefono'] ?? null,
                'rol' => 'tecnico', 'password_hash' => password_hash($datos['clave'], PASSWORD_BCRYPT),
            ]);
            return Database::insertar('tecnicos', [
                'usuario_id' => $usuarioId, 'especialidad' => $datos['especialidad'], 'zona' => $datos['zona'] ?? null,
            ]);
        });
        Auditoria::registrar($req, 'CREAR', 'tecnicos', $id, $datos['nombre']);
        Response::ok(['id' => $id], 201);
    }

    /** PUT /api/tecnicos/{id} - Especialidad, zona, disponibilidad y datos de contacto. */
    public function actualizar(Request $req): void
    {
        $id = $req->id();
        $tecnico = $this->buscarOFallar('tecnicos', $id, 'Técnico');
        $datos = Validator::validar($req->cuerpo, [
            'nombre'       => 'requerido|texto|max:120',
            'telefono'     => 'nulo|texto|max:20',
            'especialidad' => 'requerido|en:alarmas,cctv,videoporteros,control_acceso,incendio,general',
            'zona'         => 'nulo|texto|max:80',
            'disponible'   => 'opcional|booleano',
        ], true);

        Database::transaccion(function () use ($id, $tecnico, $datos) {
            Database::actualizar('tecnicos', $id, array_intersect_key($datos, array_flip(['especialidad', 'zona', 'disponible'])));
            Database::actualizar('usuarios', $tecnico['usuario_id'], array_intersect_key($datos, array_flip(['nombre', 'telefono'])));
        });
        Auditoria::registrar($req, 'EDITAR', 'tecnicos', $id);
        Response::ok(['id' => $id]);
    }

    /**
     * GET /api/agenda?desde=AAAA-MM-DD&hasta=AAAA-MM-DD&tecnico_id=
     * Órdenes programadas en el rango. El técnico solo ve su propia agenda.
     */
    public function agenda(Request $req): void
    {
        $desde = $req->q('desde', date('Y-m-d', strtotime('monday this week')));
        $hasta = $req->q('hasta', date('Y-m-d', strtotime($desde . ' +6 days')));
        Validator::validar(['desde' => $desde, 'hasta' => $hasta], ['desde' => 'requerido|fecha', 'hasta' => 'requerido|fecha']);

        $sql = "SELECT id, codigo, tipo, prioridad, estado, descripcion, fecha_programada, tecnico_id, tecnico_nombre,
                       instalacion_id, instalacion_nombre, instalacion_direccion, instalacion_sector, cliente_nombre, latitud, longitud
                FROM v_ordenes
                WHERE fecha_programada BETWEEN ? AND ? AND estado <> 'cancelada'";
        $parametros = ["{$desde} 00:00:00", "{$hasta} 23:59:59"];

        if ($req->usuario['rol'] === 'tecnico') {
            $sql .= ' AND tecnico_id = ?';
            $parametros[] = $req->usuario['tecnico_id'];
        } elseif ($req->q('tecnico_id')) {
            $sql .= ' AND tecnico_id = ?';
            $parametros[] = (int) $req->q('tecnico_id');
        }
        Response::ok(Database::todos($sql . ' ORDER BY fecha_programada', $parametros), 200, ['desde' => $desde, 'hasta' => $hasta]);
    }
}
