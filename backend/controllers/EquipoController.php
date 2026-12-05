<?php
/**
 * MÓDULO 4 - Inventario de equipos.
 * Catálogo de productos, control de stock y movimientos (kárdex).
 */
class EquipoController extends Controller
{
    private const REGLAS = [
        'codigo'          => 'requerido|texto|max:30',
        'nombre'          => 'requerido|texto|max:150',
        'marca'           => 'nulo|texto|max:60',
        'modelo'          => 'nulo|texto|max:60',
        'categoria'       => 'requerido|en:panel,teclado,sensor,camara,grabador,videoportero,comunicador,sirena,fuente,accesorio',
        'stock_minimo'    => 'opcional|entero|mayor_igual:0',
        'precio_unitario' => 'opcional|decimal|mayor_igual:0',
        'activo'          => 'opcional|booleano',
    ];

    /** GET /api/equipos - Filtros: q, categoria, bajo_stock=1. */
    public function listar(Request $req): void
    {
        $sql = 'SELECT e.*, (e.stock <= e.stock_minimo) AS bajo_stock, (e.stock * e.precio_unitario) AS valor_total
                FROM equipos e WHERE 1 = 1';
        $parametros = [];
        if ($texto = $req->q('q')) {
            $sql .= ' AND (e.codigo LIKE ? OR e.nombre LIKE ? OR e.marca LIKE ? OR e.modelo LIKE ?)';
            array_push($parametros, "%{$texto}%", "%{$texto}%", "%{$texto}%", "%{$texto}%");
        }
        if ($req->q('categoria')) {
            $sql .= ' AND e.categoria = ?';
            $parametros[] = $req->q('categoria');
        }
        if ($req->q('bajo_stock') === '1') {
            $sql .= ' AND e.stock <= e.stock_minimo';
        }
        if ($req->q('todos') !== '1') {
            $sql .= ' AND e.activo = 1';
        }
        Response::ok(Database::todos($sql . ' ORDER BY e.categoria, e.nombre', $parametros));
    }

    /** POST /api/equipos - El stock inicial se registra como movimiento de entrada. */
    public function crear(Request $req): void
    {
        $datos = Validator::validar($req->cuerpo, self::REGLAS + ['stock' => 'opcional|entero|mayor_igual:0']);
        $this->validarCodigo($datos['codigo']);
        $stockInicial = $datos['stock'] ?? 0;

        $id = Database::transaccion(function () use ($datos, $stockInicial, $req) {
            $id = Database::insertar('equipos', $datos);
            if ($stockInicial > 0) {
                Database::insertar('movimientos_inventario', [
                    'equipo_id' => $id, 'tipo' => 'entrada', 'cantidad' => $stockInicial,
                    'nota' => 'Stock inicial', 'usuario_id' => $req->usuario['id'],
                ]);
            }
            return $id;
        });
        Auditoria::registrar($req, 'CREAR', 'equipos', $id, $datos['codigo']);
        Response::ok(['id' => $id], 201);
    }

    /**
     * PUT /api/equipos/{id}
     * El stock no se edita aquí: solo cambia mediante movimientos,
     * así el kárdex siempre explica el saldo.
     */
    public function actualizar(Request $req): void
    {
        $id = $req->id();
        $this->buscarOFallar('equipos', $id, 'Equipo');
        $datos = Validator::validar($req->cuerpo, self::REGLAS, true);
        if (isset($datos['codigo'])) {
            $this->validarCodigo($datos['codigo'], $id);
        }
        Database::actualizar('equipos', $id, $datos);
        Auditoria::registrar($req, 'EDITAR', 'equipos', $id);
        Response::ok(['id' => $id]);
    }

    /** DELETE /api/equipos/{id} - Desactiva el equipo del catálogo. */
    public function eliminar(Request $req): void
    {
        $id = $req->id();
        $this->buscarOFallar('equipos', $id, 'Equipo');
        Database::actualizar('equipos', $id, ['activo' => 0]);
        Auditoria::registrar($req, 'DESACTIVAR', 'equipos', $id);
        Response::ok(['id' => $id]);
    }

    /**
     * POST /api/equipos/{id}/movimientos
     * Registra una entrada (compra), salida o ajuste y actualiza el stock
     * en la misma transacción. Nunca permite stock negativo.
     */
    public function registrarMovimiento(Request $req): void
    {
        $id = $req->id();
        $datos = Validator::validar($req->cuerpo, [
            'tipo'       => 'requerido|en:entrada,salida,ajuste',
            'cantidad'   => 'requerido|entero',
            'referencia' => 'nulo|texto|max:60',
            'nota'       => 'nulo|texto|max:200',
        ]);
        if ($datos['tipo'] !== 'ajuste' && $datos['cantidad'] <= 0) {
            throw new HttpException(422, 'Revise los datos ingresados', ['cantidad' => 'Debe ser mayor que cero']);
        }

        $nuevoStock = Database::transaccion(function () use ($id, $datos, $req) {
            // FOR UPDATE bloquea la fila para que dos movimientos simultáneos no se pisen.
            $equipo = Database::uno('SELECT id, stock FROM equipos WHERE id = ? FOR UPDATE', [$id]);
            if (!$equipo) {
                throw new HttpException(404, 'Equipo no encontrado');
            }
            $variacion = $datos['tipo'] === 'salida' ? -$datos['cantidad'] : $datos['cantidad'];
            $nuevoStock = $equipo['stock'] + $variacion;
            if ($nuevoStock < 0) {
                throw new HttpException(409, "Stock insuficiente: hay {$equipo['stock']} unidad(es)");
            }
            Database::actualizar('equipos', $id, ['stock' => $nuevoStock]);
            Database::insertar('movimientos_inventario', $datos + ['equipo_id' => $id, 'usuario_id' => $req->usuario['id']]);
            return $nuevoStock;
        });

        Auditoria::registrar($req, 'MOVIMIENTO', 'equipos', $id, "{$datos['tipo']} de {$datos['cantidad']}");
        Response::ok(['id' => $id, 'stock' => $nuevoStock], 201);
    }

    /** GET /api/movimientos - Kárdex general o de un equipo (?equipo_id=). */
    public function movimientos(Request $req): void
    {
        [$limite, $desde, $pagina] = $this->paginacion($req, 30);
        $donde = ' WHERE 1 = 1';
        $parametros = [];
        if ($req->q('equipo_id')) {
            $donde .= ' AND m.equipo_id = ?';
            $parametros[] = (int) $req->q('equipo_id');
        }
        $total = (int) Database::valor("SELECT COUNT(*) FROM movimientos_inventario m{$donde}", $parametros);
        $filas = Database::todos(
            "SELECT m.*, e.codigo, e.nombre AS equipo_nombre, u.nombre AS usuario_nombre
             FROM movimientos_inventario m
             JOIN equipos e ON e.id = m.equipo_id
             LEFT JOIN usuarios u ON u.id = m.usuario_id
             {$donde} ORDER BY m.fecha DESC, m.id DESC LIMIT {$limite} OFFSET {$desde}",
            $parametros
        );
        Response::ok($filas, 200, $this->meta($total, $pagina, $limite));
    }

    private function validarCodigo(string $codigo, int $excepto = 0): void
    {
        if (Database::valor('SELECT id FROM equipos WHERE codigo = ? AND id <> ?', [$codigo, $excepto])) {
            throw new HttpException(409, 'Ya existe un equipo con ese código');
        }
    }
}
