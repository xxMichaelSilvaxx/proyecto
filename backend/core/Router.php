<?php
/**
 * Enrutador propio (sin framework).
 *
 * Asocia un método HTTP y un patrón de ruta con un controlador.
 * Los segmentos entre llaves, como {id}, se capturan como parámetros.
 * Cada ruta indica qué roles pueden usarla; una lista vacía significa
 * ruta pública (sin inicio de sesión).
 *
 * Ejemplo:
 *   $router->get('/api/clientes/{id}', [ClienteController::class, 'mostrar'], ['admin', 'supervisor']);
 */
class Router
{
    private array $rutas = [];

    public function get(string $patron, array $accion, array $roles = Auth::ROLES): void    { $this->agregar('GET', $patron, $accion, $roles); }
    public function post(string $patron, array $accion, array $roles = Auth::ROLES): void   { $this->agregar('POST', $patron, $accion, $roles); }
    public function put(string $patron, array $accion, array $roles = Auth::ROLES): void    { $this->agregar('PUT', $patron, $accion, $roles); }
    public function patch(string $patron, array $accion, array $roles = Auth::ROLES): void  { $this->agregar('PATCH', $patron, $accion, $roles); }
    public function delete(string $patron, array $accion, array $roles = Auth::ROLES): void { $this->agregar('DELETE', $patron, $accion, $roles); }

    private function agregar(string $metodo, string $patron, array $accion, array $roles): void
    {
        // Convierte "/api/clientes/{id}" en la expresión regular "#^/api/clientes/(?P<id>\d+)$#".
        $regex = preg_replace('#\{(\w+)\}#', '(?P<$1>\d+)', $patron);
        $this->rutas[] = [
            'metodo' => $metodo,
            'regex'  => '#^' . $regex . '$#',
            'accion' => $accion,
            'roles'  => $roles,
        ];
    }

    /** Busca la ruta que coincide con la petición y ejecuta su controlador. */
    public function despachar(Request $req): void
    {
        $rutaEncontrada = false;

        foreach ($this->rutas as $ruta) {
            if (!preg_match($ruta['regex'], $req->ruta, $coincidencias)) {
                continue;
            }
            $rutaEncontrada = true;
            if ($ruta['metodo'] !== $req->metodo) {
                continue;
            }

            // Solo se guardan los grupos con nombre (los parámetros de la ruta).
            $req->parametros = array_filter($coincidencias, 'is_string', ARRAY_FILTER_USE_KEY);

            if (!empty($ruta['roles'])) {
                $req->usuario = Auth::usuario($req);
                Auth::exigirRol($req->usuario, $ruta['roles']);
            }

            [$clase, $metodo] = $ruta['accion'];
            (new $clase())->$metodo($req);
            return;
        }

        if ($rutaEncontrada) {
            throw new HttpException(405, 'Método no permitido para esta ruta');
        }
        throw new HttpException(404, 'Ruta no encontrada: ' . $req->ruta);
    }
}
