<?php
/**
 * MÓDULO 3 - Instalaciones y equipos instalados en cada sitio.
 */
class InstalacionController extends Controller
{
    private const REGLAS = [
        'cliente_id'        => 'requerido|entero',
        'nombre'            => 'requerido|texto|max:120',
        'direccion'         => 'requerido|texto|max:200',
        'sector'            => 'nulo|texto|max:80',
        'latitud'           => 'nulo|decimal|entre:-90,90',
        'longitud'          => 'nulo|decimal|entre:-180,180',
        'tipo_sistema'      => 'requerido|en:alarma,cctv,videoportero,control_acceso,incendio,mixto',
        'cuenta_monitoreo'  => 'nulo|texto|max:10',
        'estado'            => 'opcional|en:activa,suspendida,retirada',
        'fecha_instalacion' => 'nulo|fecha',
        'observaciones'     => 'nulo|texto|max:2000',
    ];

    private const REGLAS_EQUIPO = [
        'equipo_id'         => 'requerido|entero',
        'numero_serie'      => 'nulo|texto|max:60',
        'ubicacion'         => 'nulo|texto|max:100',
        'fecha_instalacion' => 'nulo|fecha',
        'estado'            => 'opcional|en:operativo,falla,retirado',
    ];

    /**
     * GET /api/instalaciones
     * Filtros: q, cliente_id, estado, tipo_sistema. El cliente solo ve las suyas.
     * Incluye el número de órdenes abiertas para pintarlas en el mapa.
     */
    public function listar(Request $req): void
    {
        $sql = "SELECT i.*, c.nombre AS cliente_nombre,
                       (SELECT COUNT(*) FROM ordenes_trabajo o
                         WHERE o.instalacion_id = i.id AND o.estado IN ('pendiente','asignada','en_progreso')) AS ordenes_abiertas,
                       (SELECT COUNT(*) FROM equipos_instalados e
                         WHERE e.instalacion_id = i.id AND e.estado = 'falla') AS equipos_en_falla
                FROM instalaciones i JOIN clientes c ON c.id = i.cliente_id WHERE 1 = 1";
        $parametros = [];

        if ($req->usuario['rol'] === 'cliente') {
            $sql .= ' AND i.cliente_id = ?';
            $parametros[] = $req->usuario['cliente_id'];
        } elseif ($req->q('cliente_id')) {
            $sql .= ' AND i.cliente_id = ?';
            $parametros[] = (int) $req->q('cliente_id');
        }
        if ($texto = $req->q('q')) {
            $sql .= ' AND (i.nombre LIKE ? OR i.direccion LIKE ? OR i.sector LIKE ? OR c.nombre LIKE ? OR i.cuenta_monitoreo = ?)';
            array_push($parametros, "%{$texto}%", "%{$texto}%", "%{$texto}%", "%{$texto}%", $texto);
        }
        foreach (['estado', 'tipo_sistema'] as $filtro) {
            if ($req->q($filtro)) {
                $sql .= " AND i.{$filtro} = ?";
                $parametros[] = $req->q($filtro);
            }
        }
        Response::ok(Database::todos($sql . ' ORDER BY i.nombre', $parametros));
    }

    /** GET /api/instalaciones/{id} - Ficha completa: equipos, órdenes y planes. */
    public function mostrar(Request $req): void
    {
        $id = $req->id();
        $instalacion = Database::uno(
            'SELECT i.*, c.nombre AS cliente_nombre, c.telefono AS cliente_telefono, c.email AS cliente_email
             FROM instalaciones i JOIN clientes c ON c.id = i.cliente_id WHERE i.id = ?', [$id]
        );
        if (!$instalacion) {
            throw new HttpException(404, 'Instalación no encontrada');
        }
        $this->verificarCliente($req, (int) $instalacion['cliente_id']);

        $instalacion['equipos'] = Database::todos(
            'SELECT ei.*, e.codigo, e.nombre, e.marca, e.modelo, e.categoria
             FROM equipos_instalados ei JOIN equipos e ON e.id = ei.equipo_id
             WHERE ei.instalacion_id = ? ORDER BY ei.estado = "falla" DESC, e.categoria', [$id]
        );
        $instalacion['ordenes'] = Database::todos(
            'SELECT id, codigo, tipo, prioridad, estado, descripcion, fecha_programada, fecha_cierre, tecnico_nombre
             FROM v_ordenes WHERE instalacion_id = ? ORDER BY creado_en DESC LIMIT 20', [$id]
        );
        $instalacion['planes'] = Database::todos(
            'SELECT id, descripcion, frecuencia_dias, proxima_fecha, activo FROM planes_mantenimiento WHERE instalacion_id = ?', [$id]
        );
        Response::ok($instalacion);
    }

    /** POST /api/instalaciones */
    public function crear(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, self::REGLAS);
        $this->validarCuenta($datos);
        $id = Database::insertar('instalaciones', $datos);
        Auditoria::registrar($req, 'CREAR', 'instalaciones', $id, $datos['nombre']);
        Response::ok(['id' => $id], 201);
    }

    /** PUT /api/instalaciones/{id} */
    public function actualizar(Request $req): void
    {
        $id = $req->id();
        $this->buscarOFallar('instalaciones', $id, 'Instalación');
        $datos = Validator::validar($req->cuerpo, self::REGLAS, true);
        $this->validarCuenta($datos, $id);
        Database::actualizar('instalaciones', $id, $datos);
        Auditoria::registrar($req, 'EDITAR', 'instalaciones', $id);
        Response::ok(['id' => $id]);
    }

    /** DELETE /api/instalaciones/{id} - Marca la instalación como retirada. */
    public function eliminar(Request $req): void
    {
        $id = $req->id();
        $this->buscarOFallar('instalaciones', $id, 'Instalación');
        Database::actualizar('instalaciones', $id, ['estado' => 'retirada']);
        Auditoria::registrar($req, 'RETIRAR', 'instalaciones', $id);
        Response::ok(['id' => $id]);
    }

    /** POST /api/instalaciones/{id}/equipos - Registra un equipo instalado en el sitio. */
    public function agregarEquipo(Request $req): void
    {
        $id = $req->id();
        $this->buscarOFallar('instalaciones', $id, 'Instalación');
        $datos = Validator::validar($req->cuerpo, self::REGLAS_EQUIPO);
        $this->buscarOFallar('equipos', $datos['equipo_id'], 'Equipo');
        $datos['instalacion_id'] = $id;
        $nuevo = Database::insertar('equipos_instalados', $datos);
        Auditoria::registrar($req, 'CREAR', 'equipos_instalados', $nuevo, "Instalación {$id}");
        Response::ok(['id' => $nuevo], 201);
    }

    /** PUT /api/equipos-instalados/{id} - Cambia estado, serie o ubicación. */
    public function actualizarEquipo(Request $req): void
    {
        $id = $req->id();
        $this->buscarOFallar('equipos_instalados', $id, 'Equipo instalado');
        $datos = Validator::validar($req->cuerpo, self::REGLAS_EQUIPO, true);
        Database::actualizar('equipos_instalados', $id, $datos);
        Auditoria::registrar($req, 'EDITAR', 'equipos_instalados', $id);
        Response::ok(['id' => $id]);
    }

    /** DELETE /api/equipos-instalados/{id} */
    public function eliminarEquipo(Request $req): void
    {
        $id = $req->id();
        $this->buscarOFallar('equipos_instalados', $id, 'Equipo instalado');
        Database::ejecutar('DELETE FROM equipos_instalados WHERE id = ?', [$id]);
        Auditoria::registrar($req, 'ELIMINAR', 'equipos_instalados', $id);
        Response::ok(['id' => $id]);
    }

    /** Verifica que el cliente exista y que la cuenta de monitoreo no se repita. */
    private function validarCuenta(array $datos, int $excepto = 0): void
    {
        if (isset($datos['cliente_id']) && !Database::valor('SELECT id FROM clientes WHERE id = ?', [$datos['cliente_id']])) {
            throw new HttpException(422, 'Revise los datos ingresados', ['cliente_id' => 'El cliente no existe']);
        }
        if (!empty($datos['cuenta_monitoreo'])
            && Database::valor('SELECT id FROM instalaciones WHERE cuenta_monitoreo = ? AND id <> ?', [$datos['cuenta_monitoreo'], $excepto])) {
            throw new HttpException(409, 'Esa cuenta de monitoreo ya está asignada a otra instalación');
        }
    }
}
