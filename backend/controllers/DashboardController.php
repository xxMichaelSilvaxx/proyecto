<?php
/**
 * MÓDULO 9 - Dashboard y reportes.
 * Indicadores clave, gráficos y alertas según el rol del usuario.
 */
class DashboardController extends Controller
{
    /** GET /api/dashboard */
    public function resumen(Request $req): void
    {
        $usuario = $req->usuario;
        // Filtro que limita los datos al técnico o al cliente que consulta.
        // (Se usa switch en lugar de match para ser compatible con PHP 7.4.)
        switch ($usuario['rol']) {
            case 'tecnico':
                [$filtro, $parametros] = [' AND tecnico_id = ?', [$usuario['tecnico_id']]];
                break;
            case 'cliente':
                [$filtro, $parametros] = [' AND cliente_id = ?', [$usuario['cliente_id']]];
                break;
            default:
                [$filtro, $parametros] = ['', []];
        }

        $datos = [
            'indicadores'       => $this->indicadores($filtro, $parametros, $usuario),
            'ordenes_por_estado'=> Database::todos("SELECT estado, COUNT(*) AS total FROM v_ordenes WHERE 1 = 1{$filtro} GROUP BY estado", $parametros),
            'ordenes_por_tipo'  => Database::todos("SELECT tipo, COUNT(*) AS total FROM v_ordenes WHERE 1 = 1{$filtro} GROUP BY tipo", $parametros),
            'ordenes_por_mes'   => $this->ordenesPorMes($filtro, $parametros),
            'proximas'          => Database::todos(
                "SELECT id, codigo, tipo, prioridad, estado, fecha_programada, instalacion_nombre, cliente_nombre, tecnico_nombre
                 FROM v_ordenes WHERE estado IN ('asignada','en_progreso','pendiente'){$filtro}
                 ORDER BY FIELD(prioridad,'urgente','alta','media','baja'), fecha_programada IS NULL, fecha_programada LIMIT 8",
                $parametros
            ),
        ];

        if (Auth::esPersonal($usuario)) {
            $datos['rendimiento_tecnicos'] = Database::todos(
                "SELECT u.nombre,
                        SUM(o.estado = 'completada') AS completadas,
                        SUM(o.estado IN ('asignada','en_progreso')) AS activas,
                        ROUND(AVG(iv.calificacion), 1) AS calificacion
                 FROM tecnicos t JOIN usuarios u ON u.id = t.usuario_id
                 LEFT JOIN ordenes_trabajo o ON o.tecnico_id = t.id
                 LEFT JOIN informes_visita iv ON iv.orden_id = o.id
                 WHERE u.activo = 1 GROUP BY t.id, u.nombre ORDER BY completadas DESC"
            );
            $datos['stock_bajo'] = Database::todos(
                'SELECT id, codigo, nombre, stock, stock_minimo FROM equipos WHERE activo = 1 AND stock <= stock_minimo ORDER BY stock - stock_minimo'
            );
            $datos['ordenes_por_sector'] = Database::todos(
                "SELECT COALESCE(instalacion_sector, 'Sin sector') AS sector, COUNT(*) AS total
                 FROM v_ordenes GROUP BY instalacion_sector ORDER BY total DESC LIMIT 8"
            );
        }
        Response::ok($datos);
    }

    /** Tarjetas de indicadores clave (KPI). */
    private function indicadores(string $filtro, array $parametros, array $usuario): array
    {
        $ind = Database::uno(
            "SELECT
                SUM(estado IN ('pendiente','asignada','en_progreso'))                          AS ordenes_abiertas,
                SUM(estado IN ('pendiente','asignada','en_progreso') AND prioridad = 'urgente') AS urgentes,
                SUM(estado = 'pendiente')                                                    AS sin_asignar,
                SUM(estado = 'completada' AND fecha_cierre >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS completadas_mes,
                ROUND(AVG(CASE WHEN estado = 'completada' THEN TIMESTAMPDIFF(HOUR, creado_en, fecha_cierre) END), 1) AS horas_promedio_cierre
             FROM v_ordenes WHERE 1 = 1{$filtro}",
            $parametros
        );

        if ($usuario['rol'] === 'cliente') {
            $ind['instalaciones'] = Database::valor("SELECT COUNT(*) FROM instalaciones WHERE cliente_id = ? AND estado = 'activa'", [$usuario['cliente_id']]);
        } else {
            $ind['instalaciones'] = Database::valor("SELECT COUNT(*) FROM instalaciones WHERE estado = 'activa'");
            $ind['clientes'] = Database::valor('SELECT COUNT(*) FROM clientes WHERE activo = 1');
            $ind['stock_bajo'] = Database::valor('SELECT COUNT(*) FROM equipos WHERE activo = 1 AND stock <= stock_minimo');
            $ind['valor_inventario'] = Database::valor('SELECT ROUND(SUM(stock * precio_unitario), 2) FROM equipos WHERE activo = 1');
        }
        // Convierte los textos numéricos de MySQL en números para el frontend.
        return array_map(fn($v) => $v === null ? 0 : $v + 0, $ind);
    }

    /** Órdenes creadas y completadas en los últimos 6 meses. */
    private function ordenesPorMes(string $filtro, array $parametros): array
    {
        $filas = Database::todos(
            "SELECT DATE_FORMAT(creado_en, '%Y-%m') AS mes, COUNT(*) AS creadas, SUM(estado = 'completada') AS completadas
             FROM v_ordenes WHERE creado_en >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 5 MONTH){$filtro}
             GROUP BY mes ORDER BY mes",
            $parametros
        );
        // Rellena con cero los meses sin órdenes para que el gráfico sea continuo.
        $porMes = array_column($filas, null, 'mes');
        $resultado = [];
        for ($i = 5; $i >= 0; $i--) {
            $mes = date('Y-m', strtotime(date('Y-m-01') . " -{$i} month"));
            $resultado[] = [
                'mes'         => $mes,
                'creadas'     => (int) ($porMes[$mes]['creadas'] ?? 0),
                'completadas' => (int) ($porMes[$mes]['completadas'] ?? 0),
            ];
        }
        return $resultado;
    }
}
