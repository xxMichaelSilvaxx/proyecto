<?php
/**
 * Clase base de los controladores con utilidades comunes:
 * paginación, búsqueda de registros y control de acceso por cliente.
 */
abstract class Controller
{
    /**
     * Lee los parámetros ?pagina y ?por_pagina y devuelve
     * [limite, desplazamiento, pagina] para la cláusula LIMIT.
     */
    protected function paginacion(Request $req, int $porDefecto = 20): array
    {
        $pagina    = max(1, (int) $req->q('pagina', 1));
        $porPagina = min(100, max(1, (int) $req->q('por_pagina', $porDefecto)));
        return [$porPagina, ($pagina - 1) * $porPagina, $pagina];
    }

    /** Arma el bloque "meta" de una respuesta paginada. */
    protected function meta(int $total, int $pagina, int $porPagina): array
    {
        return [
            'total'      => $total,
            'pagina'     => $pagina,
            'por_pagina' => $porPagina,
            'paginas'    => (int) ceil($total / $porPagina),
        ];
    }

    /** Obtiene una fila por id o lanza 404. */
    protected function buscarOFallar(string $tabla, int $id, string $nombre = 'Registro'): array
    {
        $fila = Database::uno("SELECT * FROM {$tabla} WHERE id = ?", [$id]);
        if (!$fila) {
            throw new HttpException(404, "{$nombre} no encontrado");
        }
        return $fila;
    }

    /**
     * Un usuario con rol "cliente" solo puede ver datos de su propio
     * cliente. Lanza 403 si intenta acceder a datos de otro.
     */
    protected function verificarCliente(Request $req, int $clienteId): void
    {
        if ($req->usuario['rol'] === 'cliente' && (int) $req->usuario['cliente_id'] !== $clienteId) {
            throw new HttpException(403, 'No tiene acceso a este registro');
        }
    }
}
