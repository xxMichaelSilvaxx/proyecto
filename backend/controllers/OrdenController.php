<?php
/**
 * MÓDULO 5 - Órdenes de trabajo.
 *
 * Ciclo de vida de una orden:
 *
 *   pendiente ──asignar──► asignada ──iniciar──► en_progreso ──informe──► completada
 *       │                     │                       │
 *       └───────────── cancelar (personal) ───────────┘──────────────► cancelada
 *
 * En esta versión la orden en progreso se completa directamente con
 * PATCH /estado; el informe de visita con firma llega en una etapa posterior.
 */
class OrdenController extends Controller
{
    /** Estados en los que la orden sigue abierta. */
    public const ABIERTAS = ['pendiente', 'asignada', 'en_progreso'];

    /** Transiciones permitidas mediante PATCH /estado. */
    private const TRANSICIONES = [
        'pendiente'   => ['cancelada'],
        'asignada'    => ['en_progreso', 'pendiente', 'cancelada'],
        'en_progreso' => ['asignada', 'completada', 'cancelada'],
    ];

    private const REGLAS = [
        'instalacion_id'   => 'requerido|entero',
        'tipo'             => 'requerido|en:instalacion,mantenimiento,correctivo,inspeccion',
        'prioridad'        => 'opcional|en:baja,media,alta,urgente',
        'descripcion'      => 'requerido|texto|min:5|max:2000',
        'tecnico_id'       => 'nulo|entero',
        'fecha_programada' => 'nulo|fecha_hora',
    ];

    /**
     * GET /api/ordenes
     * Filtros: q, estado (o "abiertas"), tipo, prioridad, tecnico_id, instalacion_id, desde, hasta.
     * El técnico ve solo sus órdenes y el cliente solo las de sus instalaciones.
     */
    public function listar(Request $req): void
    {
        [$limite, $desde, $pagina] = $this->paginacion($req);
        [$donde, $parametros] = $this->filtros($req);

        $total = (int) Database::valor("SELECT COUNT(*) FROM v_ordenes{$donde}", $parametros);
        $filas = Database::todos(
            "SELECT id, codigo, tipo, prioridad, estado, descripcion, fecha_programada, fecha_cierre, origen, creado_en,
                    instalacion_id, instalacion_nombre, instalacion_sector, cliente_id, cliente_nombre, tecnico_id, tecnico_nombre
             FROM v_ordenes{$donde}
             ORDER BY FIELD(estado, 'en_progreso', 'asignada', 'pendiente', 'completada', 'cancelada'),
                      FIELD(prioridad, 'urgente', 'alta', 'media', 'baja'),
                      fecha_programada IS NULL, fecha_programada, id DESC
             LIMIT {$limite} OFFSET {$desde}",
            $parametros
        );
        Response::ok($filas, 200, $this->meta($total, $pagina, $limite));
    }

    /** GET /api/ordenes/{id} - Detalle con informe y materiales usados. */
    public function mostrar(Request $req): void
    {
        $orden = $this->obtenerConAcceso($req, $req->id());
        $orden['equipos_instalacion'] = Database::todos(
            'SELECT ei.id, ei.ubicacion, ei.estado, ei.numero_serie, e.nombre, e.modelo
             FROM equipos_instalados ei JOIN equipos e ON e.id = ei.equipo_id
             WHERE ei.instalacion_id = ? AND ei.estado <> "retirado"', [$orden['instalacion_id']]
        );
        Response::ok($orden);
    }

    /** POST /api/ordenes - Crea una orden (personal interno). */
    public function crear(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, self::REGLAS);
        $this->validarRelaciones($datos);
        $datos['estado'] = !empty($datos['tecnico_id']) ? 'asignada' : 'pendiente';
        $datos['creado_por'] = $req->usuario['id'];
        $datos['origen'] = 'interno';

        $id = self::insertarConCodigo($datos);
        Auditoria::registrar($req, 'CREAR', 'ordenes_trabajo', $id, self::codigo($id));
        Response::ok(['id' => $id, 'codigo' => self::codigo($id), 'advertencia' => $this->conflicto($datos, $id)], 201);
    }

    /** PUT /api/ordenes/{id} - Edita una orden que aún no está cerrada. */
    public function actualizar(Request $req): void
    {
        $id = $req->id();
        $orden = $this->buscarOFallar('ordenes_trabajo', $id, 'Orden');
        if (!in_array($orden['estado'], self::ABIERTAS, true)) {
            throw new HttpException(409, 'No se puede editar una orden completada o cancelada');
        }
        $datos = Validator::validar($req->cuerpo, self::REGLAS, true);
        $this->validarRelaciones($datos);

        // Asignar o quitar técnico mueve automáticamente el estado.
        if (array_key_exists('tecnico_id', $datos) && $orden['estado'] !== 'en_progreso') {
            $datos['estado'] = $datos['tecnico_id'] ? 'asignada' : 'pendiente';
        }
        Database::actualizar('ordenes_trabajo', $id, $datos);
        Auditoria::registrar($req, 'EDITAR', 'ordenes_trabajo', $id, $orden['codigo']);
        Response::ok(['id' => $id, 'advertencia' => $this->conflicto(array_merge($orden, $datos), $id)]);
    }

    /**
     * PATCH /api/ordenes/{id}/estado
     * El técnico solo puede iniciar sus propias órdenes; el personal
     * puede además cancelar o devolverlas a pendiente.
     */
    public function cambiarEstado(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, [
            'estado' => 'requerido|en:pendiente,asignada,en_progreso,completada,cancelada',
            'motivo' => 'nulo|texto|max:300',
        ]);
        $orden = $this->obtenerConAcceso($req, $req->id());
        $nuevo = $datos['estado'];

        if (!in_array($nuevo, self::TRANSICIONES[$orden['estado']] ?? [], true)) {
            throw new HttpException(409, "No se puede pasar de \"{$orden['estado']}\" a \"{$nuevo}\"");
        }
        if ($req->usuario['rol'] === 'tecnico' && !in_array($nuevo, ['en_progreso', 'completada'], true)) {
            throw new HttpException(403, 'El técnico solo puede iniciar o completar la orden');
        }
        if ($nuevo === 'asignada' && !$orden['tecnico_id']) {
            throw new HttpException(409, 'Asigne un técnico antes');
        }
        if ($nuevo === 'cancelada' && empty($datos['motivo'])) {
            throw new HttpException(422, 'Revise los datos ingresados', ['motivo' => 'Indique el motivo de la cancelación']);
        }

        $cambios = ['estado' => $nuevo];
        if ($nuevo === 'en_progreso') {
            $cambios['fecha_inicio'] = date('Y-m-d H:i:s');
        }
        if ($nuevo === 'completada') {
            $cambios['fecha_cierre'] = date('Y-m-d H:i:s');
        }
        if ($nuevo === 'pendiente') {
            $cambios['tecnico_id'] = null;
        }
        Database::actualizar('ordenes_trabajo', $orden['id'], $cambios);
        Auditoria::registrar($req, 'ESTADO', 'ordenes_trabajo', $orden['id'], "{$orden['codigo']}: {$orden['estado']} → {$nuevo}" . (!empty($datos['motivo']) ? ". Motivo: {$datos['motivo']}" : ''));
        Response::ok(['id' => $orden['id'], 'estado' => $nuevo]);
    }


    /** Código legible de la orden, por ejemplo OT-2026-0019. */
    public static function codigo(int $id): string
    {
        return Database::valor('SELECT codigo FROM ordenes_trabajo WHERE id = ?', [$id]) ?? '';
    }

    /** Inserta la orden y le asigna su código correlativo por año. */
    public static function insertarConCodigo(array $datos): int
    {
        return Database::transaccion(function () use ($datos) {
            $id = Database::insertar('ordenes_trabajo', $datos);
            Database::actualizar('ordenes_trabajo', $id, ['codigo' => sprintf('OT-%s-%04d', date('Y'), $id)]);
            return $id;
        });
    }

    /** Arma el WHERE de la lista según los filtros y el rol del usuario. */
    private function filtros(Request $req): array
    {
        $donde = ' WHERE 1 = 1';
        $parametros = [];
        $usuario = $req->usuario;

        if ($usuario['rol'] === 'tecnico') {
            $donde .= ' AND tecnico_id = ?';
            $parametros[] = $usuario['tecnico_id'];
        } elseif ($usuario['rol'] === 'cliente') {
            $donde .= ' AND cliente_id = ?';
            $parametros[] = $usuario['cliente_id'];
        } elseif ($req->q('tecnico_id')) {
            $donde .= ' AND tecnico_id = ?';
            $parametros[] = (int) $req->q('tecnico_id');
        }

        $estado = $req->q('estado');
        if ($estado === 'abiertas') {
            $donde .= " AND estado IN ('pendiente','asignada','en_progreso')";
        } elseif ($estado) {
            $donde .= ' AND estado = ?';
            $parametros[] = $estado;
        }
        foreach (['tipo', 'prioridad'] as $filtro) {
            if ($req->q($filtro)) {
                $donde .= " AND {$filtro} = ?";
                $parametros[] = $req->q($filtro);
            }
        }
        foreach (['instalacion_id', 'cliente_id'] as $filtro) {
            if ($req->q($filtro) && Auth::esPersonal($usuario)) {
                $donde .= " AND {$filtro} = ?";
                $parametros[] = (int) $req->q($filtro);
            }
        }
        if ($texto = $req->q('q')) {
            $donde .= ' AND (codigo LIKE ? OR descripcion LIKE ? OR cliente_nombre LIKE ? OR instalacion_nombre LIKE ?)';
            array_push($parametros, "%{$texto}%", "%{$texto}%", "%{$texto}%", "%{$texto}%");
        }
        if ($req->q('desde')) {
            $donde .= ' AND DATE(creado_en) >= ?';
            $parametros[] = $req->q('desde');
        }
        if ($req->q('hasta')) {
            $donde .= ' AND DATE(creado_en) <= ?';
            $parametros[] = $req->q('hasta');
        }
        return [$donde, $parametros];
    }

    /**
     * Obtiene la orden desde la vista y verifica que el usuario pueda verla:
     * el técnico solo las asignadas a él y el cliente solo las suyas.
     */
    public function obtenerConAcceso(Request $req, int $id): array
    {
        $orden = Database::uno('SELECT * FROM v_ordenes WHERE id = ?', [$id]);
        if (!$orden) {
            throw new HttpException(404, 'Orden no encontrada');
        }
        $usuario = $req->usuario;
        if ($usuario['rol'] === 'tecnico' && (int) $orden['tecnico_id'] !== (int) $usuario['tecnico_id']) {
            throw new HttpException(403, 'Esta orden no está asignada a usted');
        }
        $this->verificarCliente($req, (int) $orden['cliente_id']);
        return $orden;
    }

    /** Comprueba que la instalación y el técnico existan y estén activos. */
    private function validarRelaciones(array $datos): void
    {
        if (isset($datos['instalacion_id'])) {
            $estado = Database::valor('SELECT estado FROM instalaciones WHERE id = ?', [$datos['instalacion_id']]);
            if (!$estado) {
                throw new HttpException(422, 'Revise los datos ingresados', ['instalacion_id' => 'La instalación no existe']);
            }
            if ($estado === 'retirada') {
                throw new HttpException(422, 'Revise los datos ingresados', ['instalacion_id' => 'La instalación está retirada']);
            }
        }
        if (!empty($datos['tecnico_id'])) {
            $activo = Database::valor('SELECT u.activo FROM tecnicos t JOIN usuarios u ON u.id = t.usuario_id WHERE t.id = ?', [$datos['tecnico_id']]);
            if (!$activo) {
                throw new HttpException(422, 'Revise los datos ingresados', ['tecnico_id' => 'El técnico no existe o está inactivo']);
            }
        }
    }

    /**
     * Detecta si el técnico ya tiene otra orden dentro de las 2 horas
     * siguientes o anteriores. No bloquea: devuelve una advertencia.
     */
    private function conflicto(array $orden, int $id): ?string
    {
        if (empty($orden['tecnico_id']) || empty($orden['fecha_programada'])) {
            return null;
        }
        $choque = Database::uno(
            "SELECT codigo, fecha_programada FROM ordenes_trabajo
             WHERE tecnico_id = ? AND id <> ? AND estado IN ('asignada','en_progreso')
               AND ABS(TIMESTAMPDIFF(MINUTE, fecha_programada, ?)) < 120 LIMIT 1",
            [$orden['tecnico_id'], $id, $orden['fecha_programada']]
        );
        return $choque
            ? "El técnico ya tiene la orden {$choque['codigo']} programada el " . date('d/m/Y H:i', strtotime($choque['fecha_programada']))
            : null;
    }
}
