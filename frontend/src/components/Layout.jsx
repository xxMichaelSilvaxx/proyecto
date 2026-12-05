/**
 * Estructura general de la aplicación: menú lateral, barra superior
 * y área de contenido. El menú muestra solo las opciones del rol.
 */
import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, CalendarDays, Users, MapPin, Boxes, HardHat,
  Wrench, FileText, UserCog, ScrollText, LogOut, Menu, ShieldCheck, KeyRound, ServerCog, Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/formato';
import EstadoConexion from './EstadoConexion';
import LimiteErrores from './LimiteErrores';

const TODOS = ['admin', 'supervisor', 'tecnico', 'cliente'];

// Opciones del menú: ruta, texto, icono, roles que pueden verla y descripción.
export const MENU = [
  { ruta: '/', texto: 'Dashboard', icono: LayoutDashboard, roles: TODOS, descripcion: 'Indicadores y gráficos' },
  { ruta: '/ordenes', texto: 'Órdenes de trabajo', icono: ClipboardList, roles: ['admin', 'supervisor'], descripcion: 'Instalaciones, mantenimientos y reparaciones' },
  { ruta: '/ordenes', texto: 'Mis órdenes', icono: ClipboardList, roles: ['tecnico'], descripcion: 'Trabajos asignados' },
  { ruta: '/ordenes', texto: 'Mis servicios', icono: ClipboardList, roles: ['cliente'], descripcion: 'Historial de visitas técnicas' },
  { ruta: '/agenda', texto: 'Agenda', icono: CalendarDays, roles: ['admin', 'supervisor', 'tecnico'], descripcion: 'Visitas de la semana' },
  { ruta: '/clientes', texto: 'Clientes', icono: Users, roles: ['admin', 'supervisor'], descripcion: 'Personas y empresas' },
  { ruta: '/instalaciones', texto: 'Instalaciones', icono: MapPin, roles: ['admin', 'supervisor', 'tecnico'], descripcion: 'Sitios protegidos y mapa' },
  { ruta: '/instalaciones', texto: 'Mis instalaciones', icono: MapPin, roles: ['cliente'], descripcion: 'Sus sitios protegidos' },
  { ruta: '/inventario', texto: 'Inventario', icono: Boxes, roles: ['admin', 'supervisor'], descripcion: 'Equipos, stock y kárdex' },
  { ruta: '/tecnicos', texto: 'Técnicos', icono: HardHat, roles: ['admin', 'supervisor'], descripcion: 'Personal de campo' },
  { ruta: '/usuarios', texto: 'Usuarios', icono: UserCog, roles: ['admin'], descripcion: 'Cuentas y roles' },
  { ruta: '/auditoria', texto: 'Auditoría', icono: ScrollText, roles: ['admin'], descripcion: 'Registro de acciones' },
  { ruta: '/sistema', texto: 'Sistema y respaldos', icono: ServerCog, roles: ['admin'], descripcion: 'Estado del servidor y copias de seguridad' },
];

export default function Layout() {
  const { usuario, salir } = useAuth();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();
  const opciones = MENU.filter((o) => o.roles.includes(usuario.rol));
  const iniciales = usuario.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('');

  return (
    <div className={`app ${menuAbierto ? 'menu-abierto' : ''}`}>
      <aside className="lateral">
        <div className="marca">
          <ShieldCheck size={26} />
          <div>
            <strong>Centinela</strong>
            <span>Seguridad electrónica</span>
          </div>
        </div>
        <nav onClick={() => setMenuAbierto(false)}>
          {opciones.map((o) => (
            <NavLink key={o.texto} to={o.ruta} end={o.ruta === '/'} className={({ isActive }) => (isActive ? 'activo' : '')}>
              <o.icono size={18} />
              <span>{o.texto}</span>
            </NavLink>
          ))}
        </nav>
        <div className="lateral-pie">
          <NavLink to="/perfil" onClick={() => setMenuAbierto(false)}><KeyRound size={18} /><span>Mi cuenta</span></NavLink>
          <button onClick={salir}><LogOut size={18} /><span>Cerrar sesión</span></button>
        </div>
      </aside>
      <div className="velo" onClick={() => setMenuAbierto(false)} />

      <div className="principal">
        <EstadoConexion />
        <header className="barra">
          <button className="icono-boton solo-movil" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú"><Menu size={20} /></button>
          <div className="barra-titulo solo-movil"><ShieldCheck size={20} /> Centinela</div>
          <div className="barra-usuario">
            <div className="avatar">{iniciales}</div>
            <div>
              <strong>{usuario.nombre}</strong>
              <span>{ROLES[usuario.rol]}</span>
            </div>
          </div>
        </header>
        <main className="contenido" key={pathname}>
          <LimiteErrores clave={pathname}>
            <Outlet />
          </LimiteErrores>
        </main>
      </div>
    </div>
  );
}
