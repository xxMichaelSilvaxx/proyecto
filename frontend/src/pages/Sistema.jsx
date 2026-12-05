/**
 * TOLERANCIA A FALLOS - Panel "Sistema y respaldos" (solo administrador).
 * Estado del servidor y de la base de datos, respaldos con verificación
 * de integridad y registro de eventos y errores del día.
 */
import { useState } from 'react';
import { Activity, CheckCircle2, Database, DatabaseBackup, Download, HardDrive, ShieldAlert, XCircle } from 'lucide-react';
import { API_URL, api, sesion } from '../api/cliente';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta, useEnvio } from '../hooks/useApi';
import { Boton, Cargando, Encabezado, Indicador, Insignia, MensajeError, Vacio } from '../components/ui';
import { fechaHora } from '../utils/formato';

const TONOS = { INFO: 'azul', ADVERTENCIA: 'ambar', ERROR: 'rojo' };
const tamano = (bytes) => (bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`);

export default function Sistema() {
  const avisar = useAvisos();
  const { datos, cargando, error, recargar } = useConsulta('/api/sistema');
  const respaldo = useEnvio();
  const [descargando, setDescargando] = useState('');

  const crearRespaldo = () =>
    respaldo.enviar(async () => {
      const { datos: r } = await api.post('/api/respaldos');
      avisar(`Respaldo ${r.nombre} creado: ${r.tablas} tablas y ${r.filas} registros`);
      recargar();
    }).catch((e) => avisar(e.message, 'advertencia'));

  // La descarga necesita el token, por eso se pide con fetch y se guarda como archivo.
  const descargar = async (nombre) => {
    setDescargando(nombre);
    try {
      const r = await fetch(`${API_URL}/api/respaldos/descargar?nombre=${encodeURIComponent(nombre)}`, {
        headers: { Authorization: `Bearer ${sesion.obtener()}` },
      });
      if (!r.ok) throw new Error('No se pudo descargar el respaldo');
      const url = URL.createObjectURL(await r.blob());
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombre;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      avisar(e.message, 'advertencia');
    } finally {
      setDescargando('');
    }
  };

  if (cargando && !datos) return <Cargando />;
  if (error) return <MensajeError error={error} />;

  const horasDesdeRespaldo = datos.ultimo_respaldo ? (Date.now() - new Date(datos.ultimo_respaldo.replace(' ', 'T'))) / 3600000 : null;

  return (
    <>
      <Encabezado titulo="Sistema y respaldos" descripcion="Tolerancia a fallos: estado del servicio, copias de seguridad y registro de errores">
        <Boton icono={DatabaseBackup} cargando={respaldo.guardando} onClick={crearRespaldo}>Crear respaldo ahora</Boton>
      </Encabezado>

      <div className="indicadores">
        <Indicador icono={Activity} etiqueta="Estado del servidor" valor="En línea" tono="verde" detalle={`PHP ${datos.php}`} />
        <Indicador icono={Database} etiqueta="Base de datos" valor={`${datos.latencia_ms} ms`} tono="verde" detalle={`MySQL ${datos.mysql}`} />
        <Indicador
          icono={DatabaseBackup}
          etiqueta="Último respaldo"
          valor={datos.ultimo_respaldo ? fechaHora(datos.ultimo_respaldo) : 'Ninguno'}
          tono={horasDesdeRespaldo !== null && horasDesdeRespaldo < 24 ? 'verde' : 'ambar'}
          detalle="Automático cada 24 horas"
        />
        <Indicador icono={ShieldAlert} etiqueta="Errores de hoy" valor={datos.errores_hoy} tono={datos.errores_hoy ? 'rojo' : 'verde'} />
        <Indicador icono={HardDrive} etiqueta="Espacio libre" valor={`${(datos.disco_libre_mb / 1024).toFixed(1)} GB`} tono="azul" />
      </div>

      <div className="rejilla-2">
        <section className="tarjeta">
          <h3>Respaldos de la base de datos</h3>
          <p className="texto-suave">Se conservan los últimos 10. Para restaurar uno, impórtelo en phpMyAdmin.</p>
          {datos.respaldos.length === 0 ? <Vacio texto="Aún no hay respaldos" /> : (
            <ul className="lista lista-simple">
              {datos.respaldos.map((r) => (
                <li key={r.nombre}>
                  <div>
                    <strong>{r.nombre}</strong>
                    <span>{fechaHora(r.fecha)} · {tamano(r.tamano)}</span>
                  </div>
                  <div className="lista-insignias">
                    {r.integro
                      ? <Insignia tono="verde"><CheckCircle2 size={12} /> Íntegro</Insignia>
                      : <Insignia tono="rojo"><XCircle size={12} /> Alterado</Insignia>}
                    <button className="icono-boton" title="Descargar" disabled={descargando === r.nombre} onClick={() => descargar(r.nombre)}><Download size={16} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="tarjeta">
          <h3>Registro de eventos de hoy</h3>
          {datos.registros.length === 0 ? <Vacio texto="Sin eventos registrados hoy" /> : (
            <div className="tabla-contenedor">
              <table className="tabla tabla-compacta">
                <thead><tr><th>Hora</th><th>Nivel</th><th>Evento</th></tr></thead>
                <tbody>
                  {datos.registros.map((r, i) => (
                    <tr key={i}>
                      <td>{r.fecha.slice(11)}</td>
                      <td><Insignia tono={TONOS[r.nivel] || 'gris'}>{r.nivel}</Insignia></td>
                      <td>{r.mensaje}<div className="texto-suave">{r.ruta}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
