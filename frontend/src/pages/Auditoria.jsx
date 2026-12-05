/**
 * MÓDULO 1 (seguridad) - Bitácora de auditoría: quién hizo qué y cuándo.
 */
import { useState } from 'react';
import { Search } from 'lucide-react';
import { consulta } from '../api/cliente';
import { useConsulta, useDiferido } from '../hooks/useApi';
import { Cargando, Encabezado, Insignia, MensajeError, Paginacion, Vacio } from '../components/ui';
import { ROLES, fechaHora } from '../utils/formato';

const ACCIONES = {
  LOGIN: 'verde', LOGIN_FALLIDO: 'rojo', CREAR: 'azul', EDITAR: 'ambar', ESTADO: 'ambar', CERRAR: 'verde',
  DESACTIVAR: 'rojo', ELIMINAR: 'rojo', RETIRAR: 'rojo', MOVIMIENTO: 'azul', GENERAR: 'azul', CAMBIO_CLAVE: 'ambar',
};

export default function Auditoria() {
  const [filtros, setFiltros] = useState({ accion: '', desde: '', hasta: '', pagina: 1 });
  const [texto, setTexto] = useState('');
  const q = useDiferido(texto);
  const { datos, meta, cargando, error } = useConsulta('/api/auditoria' + consulta({ ...filtros, q }));
  const filtrar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value, pagina: 1 });

  return (
    <>
      <Encabezado titulo="Auditoría" descripcion="Registro de seguridad de las acciones realizadas en el sistema" />
      <div className="filtros">
        <div className="buscador"><Search size={16} /><input placeholder="Buscar en el detalle, módulo o usuario" value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
        <select value={filtros.accion} onChange={filtrar('accion')}>
          <option value="">Todas las acciones</option>
          {Object.keys(ACCIONES).map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <input type="date" value={filtros.desde} onChange={filtrar('desde')} aria-label="Desde" />
        <input type="date" value={filtros.hasta} onChange={filtrar('hasta')} aria-label="Hasta" />
      </div>
      <MensajeError error={error} />
      <section className="tarjeta sin-relleno">
        {cargando && !datos ? <Cargando /> : datos?.length === 0 ? <Vacio /> : (
          <div className="tabla-contenedor">
            <table className="tabla tabla-compacta">
              <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Módulo</th><th>Detalle</th><th>IP</th></tr></thead>
              <tbody>
                {datos?.map((a) => (
                  <tr key={a.id}>
                    <td>{fechaHora(a.fecha)}</td>
                    <td><div className="celda-doble"><strong>{a.usuario_nombre || 'Sistema'}</strong><span>{ROLES[a.usuario_rol] || ''}</span></div></td>
                    <td><Insignia tono={ACCIONES[a.accion] || 'gris'}>{a.accion}</Insignia></td>
                    <td>{a.entidad}{a.entidad_id ? ` #${a.entidad_id}` : ''}</td>
                    <td>{a.detalle || '—'}</td>
                    <td className="texto-suave">{a.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Paginacion meta={meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </section>
    </>
  );
}
