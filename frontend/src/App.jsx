/**
 * Definición de rutas de la aplicación.
 * <Protegida> impide entrar a una pantalla sin sesión o sin el rol adecuado.
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Cargando } from './components/ui';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Ordenes from './pages/Ordenes';
import OrdenDetalle from './pages/OrdenDetalle';
import Agenda from './pages/Agenda';
import Clientes from './pages/Clientes';
import ClienteDetalle from './pages/ClienteDetalle';
import Instalaciones from './pages/Instalaciones';
import InstalacionDetalle from './pages/InstalacionDetalle';
import Inventario from './pages/Inventario';
import Tecnicos from './pages/Tecnicos';
import Usuarios from './pages/Usuarios';
import Auditoria from './pages/Auditoria';
import Sistema from './pages/Sistema';
import Perfil from './pages/Perfil';

const PERSONAL = ['admin', 'supervisor'];
const OPERATIVO = ['admin', 'supervisor', 'tecnico'];

function Protegida({ roles, children }) {
  const { usuario } = useAuth();
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { usuario, cargando } = useAuth();

  if (cargando) return <div className="pantalla-completa"><Cargando texto="Iniciando Centinela..." /></div>;
  if (!usuario) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="ordenes" element={<Ordenes />} />
        <Route path="ordenes/:id" element={<OrdenDetalle />} />
        <Route path="agenda" element={<Protegida roles={OPERATIVO}><Agenda /></Protegida>} />
        <Route path="clientes" element={<Protegida roles={PERSONAL}><Clientes /></Protegida>} />
        <Route path="clientes/:id" element={<Protegida roles={PERSONAL}><ClienteDetalle /></Protegida>} />
        <Route path="instalaciones" element={<Instalaciones />} />
        <Route path="instalaciones/:id" element={<InstalacionDetalle />} />
        <Route path="inventario" element={<Protegida roles={PERSONAL}><Inventario /></Protegida>} />
        <Route path="tecnicos" element={<Protegida roles={PERSONAL}><Tecnicos /></Protegida>} />
        <Route path="usuarios" element={<Protegida roles={['admin']}><Usuarios /></Protegida>} />
        <Route path="auditoria" element={<Protegida roles={['admin']}><Auditoria /></Protegida>} />
        <Route path="sistema" element={<Protegida roles={['admin']}><Sistema /></Protegida>} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
