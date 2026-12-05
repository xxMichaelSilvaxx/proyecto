/**
 * MÓDULO 9 - Dashboard.
 * Indicadores, gráficos y alertas. El contenido cambia según el rol:
 * el personal ve toda la operación; el técnico y el cliente, lo suyo.
 */
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { AlertTriangle, ClipboardList, Gauge, MapPin, PackageX, Siren, Star, Timer, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useConsulta } from '../hooks/useApi';
import { Cargando, Encabezado, Indicador, InsigniaCatalogo, MensajeError, Vacio } from '../components/ui';
import MapaInstalaciones from '../components/MapaInstalaciones';
import { ESTADOS_ORDEN, PRIORIDADES, TIPOS_ORDEN, dinero, fechaHora, fecha } from '../utils/formato';

const COLORES_ESTADO = { pendiente: '#94a3b8', asignada: '#2563eb', en_progreso: '#d97706', completada: '#0d9488', cancelada: '#dc2626' };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export default function Dashboard() {
  const { usuario, tieneRol } = useAuth();
  const { datos, cargando, error } = useConsulta('/api/dashboard');
  const instalaciones = useConsulta(tieneRol('admin', 'supervisor') ? '/api/instalaciones' : null);

  if (cargando && !datos) return <Cargando />;
  if (error) return <MensajeError error={error} />;

  const ind = datos.indicadores;
  const personal = tieneRol('admin', 'supervisor');
  const porMes = datos.ordenes_por_mes.map((m) => ({ ...m, nombre: MESES[Number(m.mes.slice(5)) - 1] }));
  const porEstado = datos.ordenes_por_estado.map((e) => ({ ...e, nombre: ESTADOS_ORDEN[e.estado].texto, total: Number(e.total) }));

  return (
    <>
      <Encabezado
        titulo={`Hola, ${usuario.nombre.split(' ')[0]}`}
        descripcion={personal ? 'Resumen de la operación de hoy' : usuario.rol === 'tecnico' ? 'Su trabajo asignado' : 'Estado de sus servicios de seguridad'}
      />

      <div className="indicadores">
        <Indicador icono={ClipboardList} etiqueta="Órdenes abiertas" valor={ind.ordenes_abiertas} detalle={`${ind.sin_asignar} sin asignar`} />
        <Indicador icono={Siren} etiqueta="Urgentes" valor={ind.urgentes} tono={ind.urgentes > 0 ? 'rojo' : 'verde'} detalle="Prioridad máxima" />
        <Indicador icono={Gauge} etiqueta="Completadas este mes" valor={ind.completadas_mes} tono="verde" />
        {personal && <Indicador icono={Timer} etiqueta="Tiempo de atención" valor={`${ind.horas_promedio_cierre} h`} detalle="Promedio de creación a cierre" />}
        <Indicador icono={MapPin} etiqueta="Instalaciones activas" valor={ind.instalaciones} />
        {personal && <Indicador icono={Users} etiqueta="Clientes" valor={ind.clientes} />}
        {personal && <Indicador icono={PackageX} etiqueta="Stock bajo" valor={ind.stock_bajo} tono={ind.stock_bajo > 0 ? 'rojo' : 'verde'} detalle={`Inventario: ${dinero(ind.valor_inventario)}`} />}
      </div>

      <div className="rejilla-2">
        <section className="tarjeta">
          <h3>Órdenes de los últimos 6 meses</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={porMes} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="nombre" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="creadas" name="Creadas" stroke="#2563eb" strokeWidth={2.5} />
              <Line type="monotone" dataKey="completadas" name="Completadas" stroke="#0d9488" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </section>
        <section className="tarjeta">
          <h3>Órdenes por estado</h3>
          {porEstado.length === 0 ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={porEstado} dataKey="total" nameKey="nombre" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {porEstado.map((e) => <Cell key={e.estado} fill={COLORES_ESTADO[e.estado]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </section>
      </div>

      {personal && instalaciones.datos && (
        <section className="tarjeta">
          <h3>Mapa de instalaciones</h3>
          <MapaInstalaciones instalaciones={instalaciones.datos} alto={380} />
        </section>
      )}

      <div className="rejilla-2">
        <section className="tarjeta">
          <div className="tarjeta-cabecera">
            <h3>Próximos trabajos</h3>
            <Link to="/ordenes">Ver todas</Link>
          </div>
          {datos.proximas.length === 0 ? <Vacio texto="No hay trabajos pendientes" /> : (
            <ul className="lista">
              {datos.proximas.map((o) => (
                <li key={o.id}>
                  <Link to={`/ordenes/${o.id}`}>
                    <div>
                      <strong>{o.codigo} · {TIPOS_ORDEN[o.tipo]}</strong>
                      <span>{o.instalacion_nombre} — {o.cliente_nombre}</span>
                      <span className="texto-suave">{o.fecha_programada ? fechaHora(o.fecha_programada) : 'Sin programar'}{o.tecnico_nombre ? ` · ${o.tecnico_nombre}` : ''}</span>
                    </div>
                    <div className="lista-insignias">
                      <InsigniaCatalogo catalogo={PRIORIDADES} valor={o.prioridad} />
                      <InsigniaCatalogo catalogo={ESTADOS_ORDEN} valor={o.estado} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {personal ? (
          <section className="tarjeta">
            <h3>Rendimiento de técnicos</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={datos.rendimiento_tecnicos.map((t) => ({ ...t, completadas: Number(t.completadas), activas: Number(t.activas) }))} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="nombre" tickFormatter={(n) => n.split(' ')[0]} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="completadas" name="Completadas" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="activas" name="En curso" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </section>
        ) : (
          <section className="tarjeta">
            <h3>Órdenes por tipo</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={datos.ordenes_por_tipo.map((t) => ({ nombre: TIPOS_ORDEN[t.tipo], total: Number(t.total) }))} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="nombre" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="total" name="Órdenes" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </section>
        )}
      </div>

      {personal && (
        <div className="rejilla-2">
          <section className="tarjeta">
            <div className="tarjeta-cabecera">
              <h3><PackageX size={18} className="texto-rojo" /> Equipos con stock bajo</h3>
              <Link to="/inventario">Ver inventario</Link>
            </div>
            {datos.stock_bajo.length === 0 ? <Vacio texto="El inventario está al día" /> : (
              <ul className="lista lista-simple">
                {datos.stock_bajo.map((e) => (
                  <li key={e.id}>
                    <div>
                      <strong>{e.nombre}</strong>
                      <span>{e.codigo}</span>
                    </div>
                    <span className="texto-rojo">{e.stock} / mín. {e.stock_minimo}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
