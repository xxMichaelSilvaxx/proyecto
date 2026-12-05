/**
 * Pantalla de inicio de sesión.
 * Incluye accesos rápidos de demostración para probar cada rol.
 */
import { useState } from 'react';
import { ShieldCheck, LogIn, MapPin, ClipboardCheck, BarChart3, Users, Boxes, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Boton, Campo, MensajeError } from '../components/ui';
import { useEnvio } from '../hooks/useApi';

// Cuentas de los datos de prueba (contraseña: Centinela2026*).
const DEMO = [
  { rol: 'Administrador', email: 'admin@centinela.ec' },
  { rol: 'Supervisor', email: 'supervisor@centinela.ec' },
  { rol: 'Técnico', email: 'jquinonez@centinela.ec' },
  { rol: 'Cliente', email: 'mora.andrade@correo.ec' },
];

export default function Login() {
  const { entrar } = useAuth();
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const { guardando, errores, error, enviar } = useEnvio();

  const ingresar = (e) => {
    e.preventDefault();
    enviar(() => entrar(email, clave)).catch(() => {});
  };

  return (
    <div className="login">
      <section className="login-marca">
        <div className="marca marca-grande">
          <ShieldCheck size={40} />
          <div>
            <strong>Centinela</strong>
            <span>Gestión de servicios de seguridad electrónica</span>
          </div>
        </div>
        <h2>Cada instalación, cada visita y cada equipo, bajo control.</h2>
        <ul>
          <li><MapPin size={18} /> Instalaciones de tus clientes en el mapa de la ciudad</li>
          <li><ClipboardCheck size={18} /> Órdenes de trabajo y agenda de técnicos</li>
          <li><Lock size={18} /> Acceso seguro por roles con bitácora de auditoría</li>
        </ul>
      </section>

      <section className="login-formulario">
        <form onSubmit={ingresar}>
          <h1>Iniciar sesión</h1>
          <p className="texto-suave">Ingrese con su correo y contraseña.</p>
          <MensajeError error={error && !Object.keys(errores).length ? error : null} />
          <Campo etiqueta="Correo electrónico" tipo="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errores.email} autoComplete="username" required />
          <Campo etiqueta="Contraseña" tipo="password" value={clave} onChange={(e) => setClave(e.target.value)} error={errores.clave} autoComplete="current-password" required />
          <Boton type="submit" icono={LogIn} cargando={guardando} style={{ width: '100%' }}>Ingresar</Boton>

          <div className="demo">
            <span>Cuentas de demostración</span>
            <div>
              {DEMO.map((d) => (
                <button type="button" key={d.email} onClick={() => { setEmail(d.email); setClave('Centinela2026*'); }}>
                  {d.rol}
                </button>
              ))}
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
