/**
 * Hooks para consumir la API desde las pantallas.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/cliente';
import { cache, conexion } from '../api/cliente';

/**
 * Carga datos de una ruta GET y los vuelve a pedir cuando cambia la ruta.
 * Devuelve { datos, meta, cargando, error, recargar }.
 *
 * TOLERANCIA A FALLOS (degradación elegante): si el servidor no responde
 * después de los reintentos, se muestran los últimos datos guardados de
 * esa consulta en lugar de una pantalla de error, y se indica su hora en
 * "desdeCache". Cuando la conexión vuelve, la consulta se repite sola.
 */
export function useConsulta(ruta) {
  const [estado, setEstado] = useState({ datos: null, meta: null, cargando: true, error: null, desdeCache: null });
  const ultima = useRef(0);

  const recargar = useCallback(() => {
    if (!ruta) return;
    const id = ++ultima.current;
    setEstado((e) => ({ ...e, cargando: true, error: null }));
    api.get(ruta)
      .then(({ datos, meta }) => id === ultima.current && setEstado({ datos, meta, cargando: false, error: null, desdeCache: null }))
      .catch((error) => {
        if (id !== ultima.current) return;
        const guardado = error.estado === 0 || error.estado >= 500 ? cache.leer(ruta) : null;
        if (guardado) {
          setEstado({ datos: guardado.datos, meta: guardado.meta, cargando: false, error: null, desdeCache: guardado.guardado });
          return;
        }
        setEstado((e) => ({ ...e, cargando: false, error }));
      });
  }, [ruta]);

  useEffect(() => { recargar(); }, [recargar]);

  // Al recuperarse la conexión se vuelve a pedir lo que estaba en caché o con error.
  useEffect(() => conexion.suscribir((nuevo) => {
    if (nuevo === 'en_linea' && (estado.desdeCache || estado.error)) recargar();
  }), [estado.desdeCache, estado.error, recargar]);

  return { ...estado, recargar };
}

/**
 * Maneja el envío de un formulario: estado de "guardando",
 * errores por campo y mensaje general.
 */
export function useEnvio() {
  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);

  const enviar = async (accion) => {
    setGuardando(true);
    setErrores({});
    setError(null);
    try {
      return await accion();
    } catch (e) {
      setErrores(e.errores || {});
      setError(e);
      throw e;
    } finally {
      setGuardando(false);
    }
  };

  const limpiar = () => { setErrores({}); setError(null); };
  return { guardando, errores, error, enviar, limpiar };
}

/** Retrasa la actualización de un valor (para no consultar en cada tecla). */
export function useDiferido(valor, ms = 350) {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setDiferido(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return diferido;
}
