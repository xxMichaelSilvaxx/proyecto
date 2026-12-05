<?php
/**
 * Excepción que representa un error HTTP controlado (400, 401, 403, 404, 409, 422...).
 * El punto de entrada (index.php) la captura y la convierte en una respuesta JSON.
 */
class HttpException extends Exception
{
    /** @var array Errores de validación por campo, si los hay. */
    private array $errores;

    public function __construct(int $estado, string $mensaje, array $errores = [])
    {
        parent::__construct($mensaje, $estado);
        $this->errores = $errores;
    }

    public function getErrores(): array
    {
        return $this->errores;
    }
}
