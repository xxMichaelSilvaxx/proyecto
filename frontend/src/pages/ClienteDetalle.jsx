/**
 * MÓDULO 2 - Ficha del cliente con sus instalaciones y últimas órdenes.
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, UserX } from 'lucide-react';
import { api } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta } from '../hooks/useApi';
import { Boton, Cargando, Insignia, InsigniaCatalogo, MensajeError, Vacio } from '../components/ui';
import { FormularioCliente } from './Clientes';
import { FormularioInstalacion } from './Instalaciones';
import { ESTADOS_INSTALACION, ESTADOS_ORDEN, TIPOS_ORDEN, TIPOS_SISTEMA, fecha, fechaHora } from '../utils/formato';

export default function ClienteDetalle() {
  const { id } = useParams();
  const { tieneRol } = useAuth();
  const avisar = useAvisos();
  const { datos: cliente, cargando, error, recargar } = useConsulta(`/api/clientes/${id}`);
  const [modal, setModal] = useState(null);

  if (cargando && !cliente) return <Cargando />;
  if (error) return <MensajeError error={error} />;

  const desactivar = async () => {
    try {
      await api.delete(`/api/clientes/${id}`);
      avisar('Cliente desactivado');
      recargar();
    } catch (e) {
      avisar(e.message, 'advertencia');
    }
  };

  return (
    <>
      <Link to="/clientes" className="volver"><ArrowLeft size={16} /> Volver a clientes</Link>
      <div className="encabezado">
        <div>
          <h1>{cliente.nombre} {!Number(cliente.activo) && <Insignia>Inactivo</Insignia>}</h1>
          <p>{cliente.tipo === 'empresa' ? 'RUC' : 'Cédula'} {cliente.identificacion} · {cliente.telefono} · {cliente.email}</p>
        </div>
        <div className="encabezado-acciones">
          <Boton icono={Plus} onClick={() => setModal('instalacion')}>Nueva instalación</Boton>
          <Boton variante="secundario" icono={Pencil} onClick={() => setModal('editar')}>Editar</Boton>
          {tieneRol('admin') && Number(cliente.activo) === 1 && <Boton variante="peligro" icono={UserX} onClick={desactivar}>Desactivar</Boton>}
        </div>
      </div>

      <div className="rejilla-2">
        <section className="tarjeta">
          <h3>Instalaciones ({cliente.instalaciones.length})</h3>
          {cliente.instalaciones.length === 0 ? <Vacio texto="Aún no tiene instalaciones" /> : (
            <ul className="lista">
              {cliente.instalaciones.map((i) => (
                <li key={i.id}>
                  <Link to={`/instalaciones/${i.id}`}>
                    <div>
                      <strong>{i.nombre}</strong>
                      <span>{i.direccion}</span>
                      <span className="texto-suave">{TIPOS_SISTEMA[i.tipo_sistema]} · Cuenta {i.cuenta_monitoreo || '—'}</span>
                    </div>
                    <InsigniaCatalogo catalogo={ESTADOS_INSTALACION} valor={i.estado} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="tarjeta">
          <h3>Últimas órdenes</h3>
          {cliente.ultimas_ordenes.length === 0 ? <Vacio texto="Sin órdenes registradas" /> : (
            <ul className="lista">
              {cliente.ultimas_ordenes.map((o) => (
                <li key={o.id}>
                  <Link to={`/ordenes/${o.id}`}>
                    <div>
                      <strong>{o.codigo} · {TIPOS_ORDEN[o.tipo]}</strong>
                      <span>{o.instalacion_nombre}</span>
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

      {modal === 'editar' && <FormularioCliente cliente={cliente} alCerrar={() => setModal(null)} alGuardar={() => { setModal(null); recargar(); }} />}
      {modal === 'instalacion' && <FormularioInstalacion clienteId={cliente.id} alCerrar={() => setModal(null)} alGuardar={() => { setModal(null); recargar(); }} />}
    </>
  );
}
