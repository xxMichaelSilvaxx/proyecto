<?php
/**
 * Bitácora de auditoría: registra las acciones importantes
 * (inicios de sesión, creaciones, ediciones y eliminaciones).
 * Un fallo al auditar nunca debe interrumpir la operación principal.
 */
class Auditoria
{
    public static function registrar(?Request $req, string $accion, string $entidad, ?int $entidadId = null, ?string $detalle = null, ?int $usuarioId = null): void
    {
        try {
            Database::insertar('auditoria', [
                'usuario_id' => $usuarioId ?? ($req->usuario['id'] ?? null),
                'accion'     => $accion,
                'entidad'    => $entidad,
                'entidad_id' => $entidadId,
                'detalle'    => $detalle !== null ? mb_substr($detalle, 0, 500) : null,
                'ip'         => $req ? $req->ip() : null,
            ]);
        } catch (Throwable $e) {
            error_log('No se pudo registrar la auditoría: ' . $e->getMessage());
        }
    }
}
