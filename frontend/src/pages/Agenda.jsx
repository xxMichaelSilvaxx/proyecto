/**
 * MÓDULO 6 - Agenda semanal de visitas técnicas.
 * El personal filtra por técnico; el técnico ve solo su agenda.
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { consulta } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import { useConsulta } from '../hooks/useApi';
import { Boton, Cargando, Encabezado, MensajeError } from '../components/ui';
import { TIPOS_ORDEN, hora, isoFecha } from '../utils/formato';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

/** Devuelve el lunes de la semana de la fecha indicada. */
function lunesDe(fecha) {
  const d = new Date(fecha);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export default function Agenda() {
  const { tieneRol } = useAuth();
  const personal = tieneRol('admin', 'supervisor');
  const [lunes, setLunes] = useState(() => lunesDe(new Date()));
  const [tecnico, setTecnico] = useState('');

  const dias = useMemo(() => DIAS.map((_, i) => {
    const d = new Date(lunes);
    d.setDate(d.getDate() + i);
    return d;
  }), [lunes]);

  const { datos, cargando, error } = useConsulta('/api/agenda' + consulta({
    desde: isoFecha(dias[0]), hasta: isoFecha(dias[6]), tecnico_id: tecnico,
  }));
  const tecnicos = useConsulta(personal ? '/api/tecnicos' : null);

  const moverSemana = (semanas) => {
    const d = new Date(lunes);
    d.setDate(d.getDate() + semanas * 7);
    setLunes(d);
  };
  const hoy = isoFecha();
  const rango = `${dias[0].toLocaleDateString('es-EC', { day: 'numeric', month: 'long' })} al ${dias[6].toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })}`;

  return (
    <>
      <Encabezado titulo="Agenda de visitas" descripcion={`Semana del ${rango}`}>
        {personal && (
          <select className="selector" value={tecnico} onChange={(e) => setTecnico(e.target.value)}>
            <option value="">Todos los técnicos</option>
            {(tecnicos.datos || []).map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
        )}
        <Boton variante="secundario" icono={ChevronLeft} onClick={() => moverSemana(-1)} aria-label="Semana anterior" />
        <Boton variante="secundario" icono={CalendarDays} onClick={() => setLunes(lunesDe(new Date()))}>Hoy</Boton>
        <Boton variante="secundario" icono={ChevronRight} onClick={() => moverSemana(1)} aria-label="Semana siguiente" />
      </Encabezado>

      <MensajeError error={error} />
      {cargando && !datos ? <Cargando /> : (
        <div className="agenda">
          {dias.map((d, i) => {
            const clave = isoFecha(d);
            const delDia = (datos || []).filter((o) => o.fecha_programada.slice(0, 10) === clave);
            return (
              <div key={clave} className={`agenda-dia ${clave === hoy ? 'hoy' : ''}`}>
                <header>
                  <span>{DIAS[i]}</span>
                  <strong>{d.getDate()}</strong>
                </header>
                {delDia.length === 0 && <p className="texto-suave agenda-libre">Libre</p>}
                {delDia.map((o) => (
                  <Link key={o.id} to={`/ordenes/${o.id}`} className={`agenda-cita prioridad-${o.prioridad} estado-${o.estado}`}>
                    <span className="agenda-hora">{hora(o.fecha_programada)}</span>
                    <strong>{o.instalacion_nombre}</strong>
                    <span>{TIPOS_ORDEN[o.tipo]} · {o.instalacion_sector}</span>
                    {personal && <span className="texto-suave">{o.tecnico_nombre || 'Sin técnico'}</span>}
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
