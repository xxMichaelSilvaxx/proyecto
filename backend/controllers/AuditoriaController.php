<?php
/**
 * MÓDULO 1 (seguridad) - Consulta de la bitácora de auditoría.
 */
class AuditoriaController extends Controller
{
    /** GET /api/auditoria - Filtros: q, accion, usuario_id, desde, hasta. */
    public function listar(Request $req): void
    {
        [$limite, $desde, $pagina] = $this->paginacion($req, 30);
        $donde = ' WHERE 1 = 1';
        $parametros = [];

        if ($req->q('accion')) {
            $donde .= ' AND a.accion = ?';
            $parametros[] = $req->q('accion');
        }
        if ($req->q('usuario_id')) {
            $donde .= ' AND a.usuario_id = ?';
            $parametros[] = (int) $req->q('usuario_id');
        }
        if ($texto = $req->q('q')) {
            $donde .= ' AND (a.detalle LIKE ? OR a.entidad LIKE ? OR u.nombre LIKE ?)';
            array_push($parametros, "%{$texto}%", "%{$texto}%", "%{$texto}%");
        }
        if ($req->q('desde')) {
            $donde .= ' AND DATE(a.fecha) >= ?';
            $parametros[] = $req->q('desde');
        }
        if ($req->q('hasta')) {
            $donde .= ' AND DATE(a.fecha) <= ?';
            $parametros[] = $req->q('hasta');
        }

        $total = (int) Database::valor("SELECT COUNT(*) FROM auditoria a LEFT JOIN usuarios u ON u.id = a.usuario_id{$donde}", $parametros);
        $filas = Database::todos(
            "SELECT a.*, u.nombre AS usuario_nombre, u.rol AS usuario_rol
             FROM auditoria a LEFT JOIN usuarios u ON u.id = a.usuario_id
             {$donde} ORDER BY a.fecha DESC, a.id DESC LIMIT {$limite} OFFSET {$desde}",
            $parametros
        );
        Response::ok($filas, 200, $this->meta($total, $pagina, $limite));
    }
}
