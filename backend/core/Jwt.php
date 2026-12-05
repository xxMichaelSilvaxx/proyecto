<?php
/**
 * Implementación propia de JSON Web Token (JWT) con firma HMAC-SHA256.
 *
 * Un token tiene tres partes separadas por puntos:
 *   cabecera.carga.firma
 * La firma garantiza que nadie pueda modificar la carga (por ejemplo,
 * cambiar su rol) sin conocer la clave secreta del servidor.
 */
class Jwt
{
    /** Codifica en Base64 apto para URL (sin +, / ni =). */
    private static function base64Url(string $datos): string
    {
        return rtrim(strtr(base64_encode($datos), '+/', '-_'), '=');
    }

    private static function deBase64Url(string $datos): string
    {
        return base64_decode(strtr($datos, '-_', '+/')) ?: '';
    }

    /** Crea un token firmado que expira en los minutos indicados. */
    public static function crear(array $carga, string $clave, int $minutos): string
    {
        $cabecera = ['alg' => 'HS256', 'typ' => 'JWT'];
        $carga['iat'] = time();
        $carga['exp'] = time() + $minutos * 60;

        $partes = [
            self::base64Url(json_encode($cabecera)),
            self::base64Url(json_encode($carga)),
        ];
        $firma = hash_hmac('sha256', implode('.', $partes), $clave, true);
        $partes[] = self::base64Url($firma);

        return implode('.', $partes);
    }

    /**
     * Verifica la firma y la expiración. Devuelve la carga si el token
     * es válido o null en caso contrario.
     */
    public static function verificar(string $token, string $clave): ?array
    {
        $partes = explode('.', $token);
        if (count($partes) !== 3) {
            return null;
        }
        [$cabecera, $carga, $firma] = $partes;

        $esperada = self::base64Url(hash_hmac('sha256', "{$cabecera}.{$carga}", $clave, true));
        // hash_equals compara en tiempo constante para evitar ataques de temporización.
        if (!hash_equals($esperada, $firma)) {
            return null;
        }

        $datos = json_decode(self::deBase64Url($carga), true);
        if (!is_array($datos) || ($datos['exp'] ?? 0) < time()) {
            return null;
        }
        return $datos;
    }
}
