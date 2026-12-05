<?php
/**
 * MÓDULO 2 - Clientes.
 */
class ClienteController extends Controller
{
    private const REGLAS = [
        'tipo'           => 'requerido|en:persona,empresa',
        'nombre'         => 'requerido|texto|max:150',
        'identificacion' => 'requerido|identificacion',
        'email'          => 'nulo|email|max:120',
        'telefono'       => 'nulo|texto|max:20',
        'direccion'      => 'nulo|texto|max:200',
        'ciudad'         => 'opcional|texto|max:80',
        'activo'         => 'opcional|booleano',
    ];

    /** GET /api/clientes - Lista paginada con búsqueda y conteo de instalaciones. */
    public function listar(Request $req): void
    {
        [$limite, $desde, $pagina] = $this->paginacion($req);
        $donde = ' WHERE 1 = 1';
        $parametros = [];

        if ($texto = $req->q('q')) {
            $donde .= ' AND (c.nombre LIKE ? OR c.identificacion LIKE ? OR c.email LIKE ?)';
            array_push($parametros, "%{$texto}%", "%{$texto}%", "%{$texto}%");
        }
        if ($req->q('tipo')) {
            $donde .= ' AND c.tipo = ?';
            $parametros[] = $req->q('tipo');
        }
        if ($req->q('activo') !== null && $req->q('activo') !== '') {
            $donde .= ' AND c.activo = ?';
            $parametros[] = (int) $req->q('activo');
        }

        $total = (int) Database::valor("SELECT COUNT(*) FROM clientes c{$donde}", $parametros);
        $filas = Database::todos(
            "SELECT c.*,
                    (SELECT COUNT(*) FROM instalaciones i WHERE i.cliente_id = c.id) AS total_instalaciones,
                    (SELECT COUNT(*) FROM ordenes_trabajo o JOIN instalaciones i ON i.id = o.instalacion_id
                      WHERE i.cliente_id = c.id AND o.estado IN ('pendiente','asignada','en_progreso')) AS ordenes_abiertas
             FROM clientes c{$donde}
             ORDER BY c.nombre LIMIT {$limite} OFFSET {$desde}",
            $parametros
        );
        Response::ok($filas, 200, $this->meta($total, $pagina, $limite));
    }

    /** GET /api/clientes/opciones - Lista corta (id, nombre) para selectores. */
    public function opciones(Request $req): void
    {
        Response::ok(Database::todos('SELECT id, nombre, identificacion FROM clientes WHERE activo = 1 ORDER BY nombre'));
    }

    /** GET /api/clientes/{id} - Ficha del cliente con sus instalaciones. */
    public function mostrar(Request $req): void
    {
        $id = $req->id();
        $this->verificarCliente($req, $id);
        $cliente = $this->buscarOFallar('clientes', $id, 'Cliente');
        $cliente['instalaciones'] = Database::todos(
            'SELECT * FROM instalaciones WHERE cliente_id = ? ORDER BY nombre', [$id]
        );
        $cliente['ultimas_ordenes'] = Database::todos(
            'SELECT id, codigo, tipo, estado, prioridad, fecha_programada, instalacion_nombre, tecnico_nombre
             FROM v_ordenes WHERE cliente_id = ? ORDER BY creado_en DESC LIMIT 10', [$id]
        );
        Response::ok($cliente);
    }

    /** POST /api/clientes */
    public function crear(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, self::REGLAS);
        $this->validarTipoIdentificacion($datos);
        $this->validarDuplicado($datos['identificacion']);
        $id = Database::insertar('clientes', $datos);
        Auditoria::registrar($req, 'CREAR', 'clientes', $id, $datos['nombre']);
        Response::ok(['id' => $id], 201);
    }

    /** PUT /api/clientes/{id} */
    public function actualizar(Request $req): void
    {
        $id = $req->id();
        $actual = $this->buscarOFallar('clientes', $id, 'Cliente');
        $datos = Validator::validar($req->cuerpo, self::REGLAS, true);
        $this->validarTipoIdentificacion(array_merge($actual, $datos));
        if (isset($datos['identificacion'])) {
            $this->validarDuplicado($datos['identificacion'], $id);
        }
        Database::actualizar('clientes', $id, $datos);
        Auditoria::registrar($req, 'EDITAR', 'clientes', $id, $actual['nombre']);
        Response::ok(['id' => $id]);
    }

    /** DELETE /api/clientes/{id} - Desactiva el cliente (conserva su historial). */
    public function eliminar(Request $req): void
    {
        $id = $req->id();
        $cliente = $this->buscarOFallar('clientes', $id, 'Cliente');
        Database::actualizar('clientes', $id, ['activo' => 0]);
        Auditoria::registrar($req, 'DESACTIVAR', 'clientes', $id, $cliente['nombre']);
        Response::ok(['id' => $id]);
    }

    /** Una empresa debe registrarse con RUC (13 dígitos). */
    private function validarTipoIdentificacion(array $datos): void
    {
        if ($datos['tipo'] === 'empresa' && strlen($datos['identificacion']) !== 13) {
            throw new HttpException(422, 'Revise los datos ingresados', ['identificacion' => 'Una empresa debe registrarse con RUC de 13 dígitos']);
        }
    }

    private function validarDuplicado(string $identificacion, int $excepto = 0): void
    {
        if (Database::valor('SELECT id FROM clientes WHERE identificacion = ? AND id <> ?', [$identificacion, $excepto])) {
            throw new HttpException(409, 'Ya existe un cliente con esa cédula o RUC');
        }
    }
}
