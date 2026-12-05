/**
 * TOLERANCIA A FALLOS - Aviso del estado de la conexión.
 *
 * Muestra una franja en la parte superior cuando el servidor no responde
 * y, mientras tanto, comprueba cada 5 segundos si volvió (monitor de
 * salud). Al recuperarse, avisa y las pantallas recargan sus datos.
 * También detecta cuando el equipo se queda sin internet.
 */
import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { comprobarServidor, conexion } from '../api/cliente';
import { useAvisos } from '../context/AvisosContext';

const INTERVALO_MS = 5000;

export default function EstadoConexion() {
  const avisar = useAvisos();
  const [estado, setEstado] = useState(conexion.obtener());
  const [segundos, setSegundos] = useState(INTERVALO_MS / 1000);

  // Escucha los cambios que informa el cliente de la API.
  useEffect(() => conexion.suscribir((nuevo) => {
    setEstado((anterior) => {
      if (anterior === 'sin_conexion' && nuevo === 'en_linea') avisar('Conexión con el servidor restablecida');
      return nuevo;
    });
  }), [avisar]);

  // El navegador avisa cuando el equipo pierde o recupera internet.
  useEffect(() => {
    const sinRed = () => setEstado('sin_conexion');
    const conRed = () => comprobarServidor();
    window.addEventListener('offline', sinRed);
    window.addEventListener('online', conRed);
    return () => {
      window.removeEventListener('offline', sinRed);
      window.removeEventListener('online', conRed);
    };
  }, []);

  // Mientras no hay conexión, se prueba el servidor cada 5 segundos.
  useEffect(() => {
    if (estado !== 'sin_conexion') return undefined;
    setSegundos(INTERVALO_MS / 1000);
    const cuenta = setInterval(() => setSegundos((s) => (s <= 1 ? INTERVALO_MS / 1000 : s - 1)), 1000);
    const sondeo = setInterval(() => comprobarServidor(), INTERVALO_MS);
    return () => { clearInterval(cuenta); clearInterval(sondeo); };
  }, [estado]);

  if (estado === 'en_linea') return null;

  return (
    <div className={`franja-conexion ${estado === 'reintentando' ? 'reintentando' : ''}`} role="status">
      {estado === 'reintentando' ? (
        <><RefreshCw size={16} className="girar" /> Reintentando la conexión con el servidor...</>
      ) : (
        <>
          <WifiOff size={16} />
          <span>Sin conexión con el servidor. Se muestran los últimos datos guardados. Nuevo intento en {segundos} s.</span>
          <button onClick={() => comprobarServidor()}>Reintentar ahora</button>
        </>
      )}
    </div>
  );
}
