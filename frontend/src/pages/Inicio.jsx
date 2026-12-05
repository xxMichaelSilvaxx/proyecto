/**
 * Pantalla de inicio de esta versión del sistema.
 * Da la bienvenida y muestra accesos directos a los módulos disponibles.
 */
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Encabezado } from '../components/ui';
import { ROLES } from '../utils/formato';
import { MENU } from '../components/Layout';

export default function Inicio() {
  const { usuario } = useAuth();
  const accesos = MENU.filter((o) => o.ruta !== '/' && o.roles.includes(usuario.rol));

  return (
    <>
      <Encabezado titulo={`Hola, ${usuario.nombre.split(' ')[0]}`} descripcion={`Ingresó como ${ROLES[usuario.rol]}`} />
      <section className="tarjeta bienvenida">
        <ShieldCheck size={36} />
        <div>
          <h2>Bienvenido a Centinela</h2>
          <p>Sistema de gestión de servicios de seguridad electrónica. Elija un módulo para comenzar.</p>
        </div>
      </section>
      <div className="rejilla-tarjetas">
        {accesos.map((o) => (
          <Link key={o.texto} to={o.ruta} className="tarjeta acceso">
            <div className="indicador-icono tono-azul"><o.icono size={20} /></div>
            <div>
              <strong>{o.texto}</strong>
              <span>{o.descripcion}</span>
            </div>
            <ArrowRight size={18} />
          </Link>
        ))}
      </div>
    </>
  );
}
