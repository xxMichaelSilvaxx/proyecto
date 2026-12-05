/**
 * MÓDULO 3 - Instalaciones: vista de mapa y de lista.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { List, Map as IconoMapa, Plus, Save, Search } from 'lucide-react';
import { api, consulta } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta, useDiferido, useEnvio } from '../hooks/useApi';
import { Boton, Campo, Cargando, Encabezado, Insignia, InsigniaCatalogo, MensajeError, Modal, Vacio } from '../components/ui';
import MapaInstalaciones from '../components/MapaInstalaciones';
import SelectorUbicacion from '../components/SelectorUbicacion';
import { ESTADOS_INSTALACION, TIPOS_SISTEMA, opciones } from '../utils/formato';

const CAMPOS = ['cliente_id', 'nombre', 'direccion', 'sector', 'latitud', 'longitud', 'tipo_sistema', 'cuenta_monitoreo', 'estado', 'fecha_instalacion', 'observaciones'];

/** Formulario de instalación con selector de ubicación en el mapa. */
export function FormularioInstalacion({ instalacion, clienteId, alCerrar, alGuardar }) {
  const avisar = useAvisos();
  const clientes = useConsulta('/api/clientes/opciones');
  const { guardando, errores, error, enviar } = useEnvio();
  const [form, setForm] = useState(() => {
    const base = Object.fromEntries(CAMPOS.map((c) => [c, instalacion?.[c] ?? '']));
    return { ...base, cliente_id: base.cliente_id || clienteId || '', tipo_sistema: base.tipo_sistema || 'alarma', estado: base.estado || 'activa' };
  });
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    enviar(async () => {
      const { datos } = instalacion
        ? await api.put(`/api/instalaciones/${instalacion.id}`, form)
        : await api.post('/api/instalaciones', form);
      avisar(instalacion ? 'Instalación actualizada' : 'Instalación registrada');
      alGuardar(datos);
    }).catch(() => {});
  };

  return (
    <Modal
      abierto
      ancho="amplio"
      titulo={instalacion ? 'Editar instalación' : 'Nueva instalación'}
      alCerrar={alCerrar}
      pie={<>
        <Boton variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton form="form-instalacion" type="submit" icono={Save} cargando={guardando}>Guardar</Boton>
      </>}
    >
      <form id="form-instalacion" className="formulario" onSubmit={guardar}>
        <MensajeError error={error && !Object.keys(errores).length ? error : null} />
        <Campo etiqueta="Cliente" tipo="select" placeholder="Seleccione..." opciones={(clientes.datos || []).map((c) => ({ valor: c.id, texto: c.nombre }))} value={form.cliente_id} onChange={cambiar('cliente_id')} error={errores.cliente_id} required />
        <Campo etiqueta="Nombre del sitio" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} required placeholder="Ej.: Residencia principal" />
        <Campo etiqueta="Dirección" value={form.direccion} onChange={cambiar('direccion')} error={errores.direccion} required ancho="completo" />
        <Campo etiqueta="Sector" value={form.sector ?? ''} onChange={cambiar('sector')} error={errores.sector} placeholder="Ej.: Urdesa" />
        <Campo etiqueta="Tipo de sistema" tipo="select" opciones={opciones(TIPOS_SISTEMA)} value={form.tipo_sistema} onChange={cambiar('tipo_sistema')} required />
        <Campo etiqueta="Cuenta de monitoreo" value={form.cuenta_monitoreo ?? ''} onChange={cambiar('cuenta_monitoreo')} error={errores.cuenta_monitoreo} maxLength={10} ayuda="Número de abonado en la central" />
        <Campo etiqueta="Estado" tipo="select" opciones={opciones(ESTADOS_INSTALACION)} value={form.estado} onChange={cambiar('estado')} />
        <Campo etiqueta="Fecha de instalación" tipo="date" value={form.fecha_instalacion ?? ''} onChange={cambiar('fecha_instalacion')} error={errores.fecha_instalacion} />
        <div className="campo campo-completo">
          <span className="campo-etiqueta">Ubicación (haga clic en el mapa)</span>
          <SelectorUbicacion latitud={form.latitud} longitud={form.longitud} alElegir={(latitud, longitud) => setForm({ ...form, latitud, longitud })} />
          <small className="campo-ayuda">{form.latitud ? `Lat ${form.latitud}, Lng ${form.longitud}` : 'Sin ubicación'}</small>
        </div>
        <Campo etiqueta="Observaciones" tipo="textarea" value={form.observaciones ?? ''} onChange={cambiar('observaciones')} ancho="completo" placeholder="Ej.: avisar antes de ingresar, hay mascotas" />
      </form>
    </Modal>
  );
}

export default function Instalaciones() {
  const { usuario, tieneRol } = useAuth();
  const navegar = useNavigate();
  const [vista, setVista] = useState('mapa');
  const [texto, setTexto] = useState('');
  const [filtros, setFiltros] = useState({ estado: '', tipo_sistema: '' });
  const [nueva, setNueva] = useState(false);
  const q = useDiferido(texto);
  const { datos, cargando, error, recargar } = useConsulta('/api/instalaciones' + consulta({ ...filtros, q }));

  return (
    <>
      <Encabezado
        titulo={usuario.rol === 'cliente' ? 'Mis instalaciones' : 'Instalaciones'}
        descripcion="Sitios protegidos, sus equipos y su ubicación en la ciudad"
      >
        <div className="interruptor">
          <button className={vista === 'mapa' ? 'activo' : ''} onClick={() => setVista('mapa')}><IconoMapa size={16} /> Mapa</button>
          <button className={vista === 'lista' ? 'activo' : ''} onClick={() => setVista('lista')}><List size={16} /> Lista</button>
        </div>
        {tieneRol('admin', 'supervisor') && <Boton icono={Plus} onClick={() => setNueva(true)}>Nueva instalación</Boton>}
      </Encabezado>

      <div className="filtros">
        <div className="buscador">
          <Search size={16} />
          <input placeholder="Buscar por nombre, dirección, sector, cliente o cuenta" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <select value={filtros.tipo_sistema} onChange={(e) => setFiltros({ ...filtros, tipo_sistema: e.target.value })}>
          <option value="">Todos los sistemas</option>
          {opciones(TIPOS_SISTEMA).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
        </select>
        <select value={filtros.estado} onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}>
          <option value="">Todos los estados</option>
          {opciones(ESTADOS_INSTALACION).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
        </select>
      </div>

      <MensajeError error={error} />
      {cargando && !datos ? <Cargando /> : vista === 'mapa' ? (
        <section className="tarjeta sin-relleno"><MapaInstalaciones instalaciones={datos || []} alto={520} /></section>
      ) : datos.length === 0 ? <section className="tarjeta"><Vacio /></section> : (
        <section className="tarjeta sin-relleno">
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr><th>Instalación</th><th>Cliente</th><th>Sistema</th><th>Cuenta</th><th>Novedades</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {datos.map((i) => (
                  <tr key={i.id} className="fila-enlace" onClick={() => navegar(`/instalaciones/${i.id}`)}>
                    <td><div className="celda-doble"><strong>{i.nombre}</strong><span>{i.direccion}</span></div></td>
                    <td>{i.cliente_nombre}</td>
                    <td>{TIPOS_SISTEMA[i.tipo_sistema]}</td>
                    <td>{i.cuenta_monitoreo || '—'}</td>
                    <td className="lista-insignias">
                      {Number(i.ordenes_abiertas) > 0 && <Insignia tono="ambar">{i.ordenes_abiertas} orden(es)</Insignia>}
                      {Number(i.equipos_en_falla) > 0 && <Insignia tono="rojo">{i.equipos_en_falla} en falla</Insignia>}
                      {!Number(i.ordenes_abiertas) && !Number(i.equipos_en_falla) && <span className="texto-suave">Sin novedades</span>}
                    </td>
                    <td><InsigniaCatalogo catalogo={ESTADOS_INSTALACION} valor={i.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {nueva && <FormularioInstalacion alCerrar={() => setNueva(false)} alGuardar={(d) => { setNueva(false); recargar(); navegar(`/instalaciones/${d.id}`); }} />}
    </>
  );
}
