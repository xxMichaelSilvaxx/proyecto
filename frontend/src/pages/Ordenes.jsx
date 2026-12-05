/**
 * MÓDULO 5 - Lista de órdenes de trabajo con filtros.
 * El personal crea órdenes; el cliente solicita servicio desde aquí.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, LifeBuoy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { consulta } from '../api/cliente';
import { useConsulta, useDiferido } from '../hooks/useApi';
import { Boton, Cargando, Encabezado, InsigniaCatalogo, MensajeError, Paginacion, Vacio } from '../components/ui';
import FormularioOrden from '../components/FormularioOrden';
import { ESTADOS_ORDEN, PRIORIDADES, TIPOS_ORDEN, fechaHora, opciones } from '../utils/formato';

const PESTANAS = [
  { valor: 'abiertas', texto: 'Abiertas' },
  { valor: 'pendiente', texto: 'Sin asignar' },
  { valor: 'en_progreso', texto: 'En progreso' },
  { valor: 'completada', texto: 'Completadas' },
  { valor: '', texto: 'Todas' },
];

export default function Ordenes() {
  const { usuario, tieneRol } = useAuth();
  const navegar = useNavigate();
  const personal = tieneRol('admin', 'supervisor');
  const [filtros, setFiltros] = useState({ estado: 'abiertas', tipo: '', prioridad: '', tecnico_id: '', pagina: 1 });
  const [texto, setTexto] = useState('');
  const q = useDiferido(texto);
  const [formulario, setFormulario] = useState(false);

  const { datos, meta, cargando, error, recargar } = useConsulta('/api/ordenes' + consulta({ ...filtros, q }));
  const tecnicos = useConsulta(personal ? '/api/tecnicos' : null);
  const filtrar = (campo, valor) => setFiltros({ ...filtros, [campo]: valor, pagina: 1 });

  return (
    <>
      <Encabezado
        titulo={usuario.rol === 'cliente' ? 'Mis servicios' : usuario.rol === 'tecnico' ? 'Mis órdenes' : 'Órdenes de trabajo'}
        descripcion={usuario.rol === 'cliente' ? 'Historial de visitas técnicas y solicitudes' : 'Seguimiento de instalaciones, mantenimientos y reparaciones'}
      >
        {personal && <Boton icono={Plus} onClick={() => setFormulario(true)}>Nueva orden</Boton>}
      </Encabezado>

      <div className="pestanas">
        {PESTANAS.map((p) => (
          <button key={p.texto} className={filtros.estado === p.valor ? 'activa' : ''} onClick={() => filtrar('estado', p.valor)}>{p.texto}</button>
        ))}
      </div>

      <div className="filtros">
        <div className="buscador">
          <Search size={16} />
          <input placeholder="Buscar por código, cliente o descripción" value={texto} onChange={(e) => { setTexto(e.target.value); setFiltros({ ...filtros, pagina: 1 }); }} />
        </div>
        <select value={filtros.tipo} onChange={(e) => filtrar('tipo', e.target.value)}>
          <option value="">Todos los tipos</option>
          {opciones(TIPOS_ORDEN).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
        </select>
        <select value={filtros.prioridad} onChange={(e) => filtrar('prioridad', e.target.value)}>
          <option value="">Toda prioridad</option>
          {opciones(PRIORIDADES).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
        </select>
        {personal && (
          <select value={filtros.tecnico_id} onChange={(e) => filtrar('tecnico_id', e.target.value)}>
            <option value="">Todos los técnicos</option>
            {(tecnicos.datos || []).map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
        )}
      </div>

      <MensajeError error={error} />
      <section className="tarjeta sin-relleno">
        {cargando && !datos ? <Cargando /> : datos?.length === 0 ? <Vacio texto="No hay órdenes con estos filtros" /> : (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Código</th><th>Instalación / cliente</th><th>Tipo</th><th>Prioridad</th><th>Programada</th><th>Técnico</th><th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {datos?.map((o) => (
                  <tr key={o.id} className="fila-enlace" onClick={() => navegar(`/ordenes/${o.id}`)}>
                    <td><Link to={`/ordenes/${o.id}`} onClick={(e) => e.stopPropagation()}><strong>{o.codigo}</strong></Link></td>
                    <td>
                      <div className="celda-doble">
                        <strong>{o.instalacion_nombre}</strong>
                        <span>{o.cliente_nombre}</span>
                      </div>
                    </td>
                    <td>{TIPOS_ORDEN[o.tipo]}</td>
                    <td><InsigniaCatalogo catalogo={PRIORIDADES} valor={o.prioridad} /></td>
                    <td>{o.fecha_programada ? fechaHora(o.fecha_programada) : <span className="texto-suave">Sin programar</span>}</td>
                    <td>{o.tecnico_nombre || <span className="texto-suave">Sin asignar</span>}</td>
                    <td><InsigniaCatalogo catalogo={ESTADOS_ORDEN} valor={o.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Paginacion meta={meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </section>

      {formulario && (
        <FormularioOrden
          abierto
          modoCliente={usuario.rol === 'cliente'}
          alCerrar={() => setFormulario(false)}
          alGuardar={(d) => { setFormulario(false); recargar(); if (d?.id) navegar(`/ordenes/${d.id}`); }}
        />
      )}
    </>
  );
}
