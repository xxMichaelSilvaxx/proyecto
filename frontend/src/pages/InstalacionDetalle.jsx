/**
 * MÓDULO 3 - Ficha de la instalación: datos, equipos instalados
 * (hoja de vida del sistema), historial de órdenes y planes preventivos.
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, LifeBuoy, Pencil, Plus, Save } from 'lucide-react';
import { api } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta, useEnvio } from '../hooks/useApi';
import { Boton, Campo, Cargando, InsigniaCatalogo, MensajeError, Modal, Vacio } from '../components/ui';
import MapaInstalaciones from '../components/MapaInstalaciones';
import FormularioOrden from '../components/FormularioOrden';
import { FormularioInstalacion } from './Instalaciones';
import { CATEGORIAS_EQUIPO, ESTADOS_EQUIPO, ESTADOS_INSTALACION, ESTADOS_ORDEN, TIPOS_ORDEN, TIPOS_SISTEMA, fecha, isoFecha, opciones } from '../utils/formato';

function FormularioEquipo({ instalacionId, alCerrar, alGuardar }) {
  const avisar = useAvisos();
  const equipos = useConsulta('/api/equipos');
  const { guardando, errores, error, enviar } = useEnvio();
  const [form, setForm] = useState({ equipo_id: '', numero_serie: '', ubicacion: '', fecha_instalacion: isoFecha(), estado: 'operativo' });
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    enviar(async () => {
      await api.post(`/api/instalaciones/${instalacionId}/equipos`, form);
      avisar('Equipo registrado en la instalación');
      alGuardar();
    }).catch(() => {});
  };

  return (
    <Modal abierto titulo="Registrar equipo instalado" alCerrar={alCerrar} pie={<>
      <Boton variante="secundario" onClick={alCerrar}>Cancelar</Boton>
      <Boton form="form-equipo" type="submit" icono={Save} cargando={guardando}>Guardar</Boton>
    </>}>
      <form id="form-equipo" className="formulario" onSubmit={guardar}>
        <MensajeError error={error && !Object.keys(errores).length ? error : null} />
        <Campo etiqueta="Equipo" tipo="select" placeholder="Seleccione..." ancho="completo"
          opciones={(equipos.datos || []).map((e) => ({ valor: e.id, texto: `${CATEGORIAS_EQUIPO[e.categoria]} · ${e.nombre} ${e.modelo ?? ''}` }))}
          value={form.equipo_id} onChange={cambiar('equipo_id')} error={errores.equipo_id} required />
        <Campo etiqueta="Número de serie" value={form.numero_serie} onChange={cambiar('numero_serie')} />
        <Campo etiqueta="Ubicación / zona" value={form.ubicacion} onChange={cambiar('ubicacion')} placeholder="Ej.: Zona 3 - Puerta trasera" />
        <Campo etiqueta="Fecha de instalación" tipo="date" value={form.fecha_instalacion} onChange={cambiar('fecha_instalacion')} />
        <Campo etiqueta="Estado" tipo="select" opciones={opciones(ESTADOS_EQUIPO)} value={form.estado} onChange={cambiar('estado')} />
      </form>
    </Modal>
  );
}

export default function InstalacionDetalle() {
  const { id } = useParams();
  const { usuario, tieneRol } = useAuth();
  const avisar = useAvisos();
  const { datos: inst, cargando, error, recargar } = useConsulta(`/api/instalaciones/${id}`);
  const [modal, setModal] = useState(null);

  if (cargando && !inst) return <Cargando />;
  if (error) return <MensajeError error={error} />;

  const personal = tieneRol('admin', 'supervisor');
  const operativo = tieneRol('admin', 'supervisor', 'tecnico');

  const cambiarEstadoEquipo = async (equipo, estado) => {
    try {
      await api.put(`/api/equipos-instalados/${equipo.id}`, { estado });
      avisar(`${equipo.nombre}: ${ESTADOS_EQUIPO[estado].texto.toLowerCase()}`);
      recargar();
    } catch (e) {
      avisar(e.message, 'advertencia');
    }
  };

  return (
    <>
      <Link to="/instalaciones" className="volver"><ArrowLeft size={16} /> Volver a instalaciones</Link>
      <div className="encabezado">
        <div>
          <h1>{inst.nombre} <InsigniaCatalogo catalogo={ESTADOS_INSTALACION} valor={inst.estado} /></h1>
          <p>{inst.cliente_nombre} · {TIPOS_SISTEMA[inst.tipo_sistema]} · Cuenta de monitoreo {inst.cuenta_monitoreo || '—'}</p>
        </div>
        <div className="encabezado-acciones">
          {personal && <Boton icono={Plus} onClick={() => setModal('orden')}>Nueva orden</Boton>}
          {personal && <Boton variante="secundario" icono={Pencil} onClick={() => setModal('editar')}>Editar</Boton>}
        </div>
      </div>

      <div className="rejilla-detalle">
        <div>
          <section className="tarjeta">
            <div className="tarjeta-cabecera">
              <h3>Equipos instalados ({inst.equipos.length})</h3>
              {operativo && <Boton variante="secundario" icono={Plus} onClick={() => setModal('equipo')}>Agregar equipo</Boton>}
            </div>
            {inst.equipos.length === 0 ? <Vacio texto="Sin equipos registrados" /> : (
              <div className="tabla-contenedor">
                <table className="tabla tabla-compacta">
                  <thead><tr><th>Equipo</th><th>Ubicación</th><th>Serie</th><th>Instalado</th><th>Estado</th></tr></thead>
                  <tbody>
                    {inst.equipos.map((e) => (
                      <tr key={e.id}>
                        <td><div className="celda-doble"><strong>{e.nombre}</strong><span>{e.marca} {e.modelo}</span></div></td>
                        <td>{e.ubicacion || '—'}</td>
                        <td>{e.numero_serie || '—'}</td>
                        <td>{fecha(e.fecha_instalacion)}</td>
                        <td>
                          {operativo ? (
                            <select className={`selector-estado tono-${ESTADOS_EQUIPO[e.estado].tono}`} value={e.estado} onChange={(ev) => cambiarEstadoEquipo(e, ev.target.value)}>
                              {opciones(ESTADOS_EQUIPO).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
                            </select>
                          ) : <InsigniaCatalogo catalogo={ESTADOS_EQUIPO} valor={e.estado} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="tarjeta">
            <h3>Historial de órdenes</h3>
            {inst.ordenes.length === 0 ? <Vacio texto="Sin órdenes" /> : (
              <ul className="lista">
                {inst.ordenes.map((o) => (
                  <li key={o.id}>
                    <Link to={`/ordenes/${o.id}`}>
                      <div>
                        <strong>{o.codigo} · {TIPOS_ORDEN[o.tipo]}</strong>
                        <span>{o.descripcion}</span>
                        <span className="texto-suave">{fecha(o.fecha_programada)} · {o.tecnico_nombre || 'Sin técnico'}</span>
                      </div>
                      <InsigniaCatalogo catalogo={ESTADOS_ORDEN} valor={o.estado} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside>
          <section className="tarjeta">
            <h3>Datos del sitio</h3>
            <dl className="datos datos-una-columna">
              <div><dt>Dirección</dt><dd>{inst.direccion}</dd></div>
              <div><dt>Sector</dt><dd>{inst.sector || '—'}</dd></div>
              <div><dt>Instalado desde</dt><dd>{fecha(inst.fecha_instalacion)}</dd></div>
              <div><dt>Contacto</dt><dd>{inst.cliente_telefono || '—'}</dd></div>
              {inst.observaciones && <div><dt>Observaciones</dt><dd>{inst.observaciones}</dd></div>}
            </dl>
          </section>
          {inst.latitud && (
            <section className="tarjeta sin-relleno"><MapaInstalaciones instalaciones={[{ ...inst, ordenes_abiertas: 0, equipos_en_falla: inst.equipos.filter((e) => e.estado === 'falla').length }]} alto={240} /></section>
          )}
        </aside>
      </div>

      {modal === 'editar' && <FormularioInstalacion instalacion={inst} alCerrar={() => setModal(null)} alGuardar={() => { setModal(null); recargar(); }} />}
      {modal === 'equipo' && <FormularioEquipo instalacionId={inst.id} alCerrar={() => setModal(null)} alGuardar={() => { setModal(null); recargar(); }} />}
      {(modal === 'orden' || modal === 'solicitud') && (
        <FormularioOrden abierto instalacionId={inst.id} modoCliente={modal === 'solicitud'} alCerrar={() => setModal(null)} alGuardar={() => { setModal(null); recargar(); }} />
      )}
    </>
  );
}
