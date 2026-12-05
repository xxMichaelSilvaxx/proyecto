/**
 * MÓDULO 5 - Detalle de una orden de trabajo.
 * Muestra la información, las acciones permitidas según el rol y el
 * estado (iniciar, completar, cancelar).
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Ban, CheckCircle2, Download, FileSignature, Navigation, Pencil, Phone, Play, Undo2 } from 'lucide-react';
import { api } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta, useEnvio } from '../hooks/useApi';
import { Boton, Campo, Cargando, InsigniaCatalogo, MensajeError, Modal } from '../components/ui';
import FormularioOrden from '../components/FormularioOrden';
import MapaInstalaciones from '../components/MapaInstalaciones';
import { ESTADOS_EQUIPO, ESTADOS_ORDEN, ESTADOS_SISTEMA, PRIORIDADES, TIPOS_ORDEN, dinero, fechaHora } from '../utils/formato';

const ORIGENES = { interno: 'Creada por el personal', portal_cliente: 'Solicitada por el cliente', plan_preventivo: 'Plan de mantenimiento' };

export default function OrdenDetalle() {
  const { id } = useParams();
  const { usuario, tieneRol } = useAuth();
  const avisar = useAvisos();
  const { datos: orden, cargando, error, recargar } = useConsulta(`/api/ordenes/${id}`);
  const [modal, setModal] = useState(null); // 'editar' | 'informe' | 'cancelar'
  const [motivo, setMotivo] = useState('');
  const accion = useEnvio();

  if (cargando && !orden) return <Cargando />;
  if (error) return <MensajeError error={error} />;

  const personal = tieneRol('admin', 'supervisor');
  const esSuTecnico = usuario.rol === 'tecnico' && Number(usuario.tecnico_id) === Number(orden.tecnico_id);
  const abierta = ['pendiente', 'asignada', 'en_progreso'].includes(orden.estado);

  const cambiarEstado = (estado, extra = {}) =>
    accion.enviar(async () => {
      await api.patch(`/api/ordenes/${orden.id}/estado`, { estado, ...extra });
      avisar(`Orden ${ESTADOS_ORDEN[estado].texto.toLowerCase()}`);
      setModal(null);
      recargar();
    }).catch((e) => avisar(e.message, 'advertencia'));


  return (
    <>
      <Link to="/ordenes" className="volver"><ArrowLeft size={16} /> Volver a órdenes</Link>

      <div className="encabezado">
        <div>
          <h1>{orden.codigo} <InsigniaCatalogo catalogo={ESTADOS_ORDEN} valor={orden.estado} /></h1>
          <p>{TIPOS_ORDEN[orden.tipo]} · {orden.instalacion_nombre} · {ORIGENES[orden.origen]}</p>
        </div>
        <div className="encabezado-acciones">
          {orden.estado === 'asignada' && (esSuTecnico || personal) && (
            <Boton icono={Play} cargando={accion.guardando} onClick={() => cambiarEstado('en_progreso')}>Iniciar trabajo</Boton>
          )}
          {orden.estado === 'en_progreso' && (esSuTecnico || personal) && (
            <Boton icono={CheckCircle2} cargando={accion.guardando} onClick={() => cambiarEstado('completada')}>Completar trabajo</Boton>
          )}
          {personal && abierta && <Boton variante="secundario" icono={Pencil} onClick={() => setModal('editar')}>Editar</Boton>}
          {personal && orden.estado === 'asignada' && (
            <Boton variante="secundario" icono={Undo2} onClick={() => cambiarEstado('pendiente')}>Quitar técnico</Boton>
          )}
          {personal && abierta && <Boton variante="peligro" icono={Ban} onClick={() => setModal('cancelar')}>Cancelar</Boton>}
        </div>
      </div>

      <div className="rejilla-detalle">
        <div>
          <section className="tarjeta">
            <h3>Trabajo solicitado</h3>
            <p className="parrafo">{orden.descripcion}</p>
            <dl className="datos">
              <div><dt>Prioridad</dt><dd><InsigniaCatalogo catalogo={PRIORIDADES} valor={orden.prioridad} /></dd></div>
              <div><dt>Técnico</dt><dd>{orden.tecnico_nombre || 'Sin asignar'}</dd></div>
              <div><dt>Programada</dt><dd>{fechaHora(orden.fecha_programada)}</dd></div>
              <div><dt>Creada</dt><dd>{fechaHora(orden.creado_en)}</dd></div>
              <div><dt>Inicio</dt><dd>{fechaHora(orden.fecha_inicio)}</dd></div>
              <div><dt>Cierre</dt><dd>{fechaHora(orden.fecha_cierre)}</dd></div>
            </dl>
          </section>


          {orden.equipos_instalacion.length > 0 && (
            <section className="tarjeta">
              <h3>Equipos en el sitio</h3>
              <ul className="lista lista-simple">
                {orden.equipos_instalacion.map((e) => (
                  <li key={e.id}>
                    <div><strong>{e.nombre} {e.modelo}</strong><span>{e.ubicacion}{e.numero_serie ? ` · S/N ${e.numero_serie}` : ''}</span></div>
                    <InsigniaCatalogo catalogo={ESTADOS_EQUIPO} valor={e.estado} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside>
          <section className="tarjeta">
            <h3>Cliente e instalación</h3>
            <dl className="datos datos-una-columna">
              <div><dt>Cliente</dt><dd>{orden.cliente_nombre}</dd></div>
              <div><dt>Instalación</dt><dd><Link to={`/instalaciones/${orden.instalacion_id}`}>{orden.instalacion_nombre}</Link></dd></div>
              <div><dt>Dirección</dt><dd>{orden.instalacion_direccion}</dd></div>
              <div><dt>Sector</dt><dd>{orden.instalacion_sector || '—'}</dd></div>
            </dl>
            <div className="acciones-columna">
              {orden.cliente_telefono && (
                <a className="boton boton-secundario" href={`tel:${orden.cliente_telefono}`}><Phone size={16} /> Llamar {orden.cliente_telefono}</a>
              )}
              {orden.latitud && (
                <a className="boton boton-secundario" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${orden.latitud},${orden.longitud}`}>
                  <Navigation size={16} /> Cómo llegar
                </a>
              )}
            </div>
          </section>
          {orden.latitud && (
            <section className="tarjeta sin-relleno">
              <MapaInstalaciones alto={240} instalaciones={[{
                id: orden.instalacion_id, nombre: orden.instalacion_nombre, cliente_nombre: orden.cliente_nombre,
                latitud: orden.latitud, longitud: orden.longitud, estado: 'activa', ordenes_abiertas: abierta ? 1 : 0, sector: orden.instalacion_sector,
              }]} />
            </section>
          )}
        </aside>
      </div>

      {modal === 'editar' && (
        <FormularioOrden abierto orden={orden} alCerrar={() => setModal(null)} alGuardar={() => { setModal(null); recargar(); }} />
      )}
      <Modal
        abierto={modal === 'cancelar'}
        titulo={`Cancelar ${orden.codigo}`}
        alCerrar={() => setModal(null)}
        pie={<>
          <Boton variante="secundario" onClick={() => setModal(null)}>Volver</Boton>
          <Boton variante="peligro" icono={Ban} cargando={accion.guardando} onClick={() => cambiarEstado('cancelada', { motivo })}>Confirmar cancelación</Boton>
        </>}
      >
        <Campo etiqueta="Motivo de la cancelación" tipo="textarea" value={motivo} onChange={(e) => setMotivo(e.target.value)} error={accion.errores.motivo} required ancho="completo" />
      </Modal>
    </>
  );
}
