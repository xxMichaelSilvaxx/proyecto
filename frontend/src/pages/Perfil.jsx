/**
 * Mi cuenta: datos del usuario y cambio de contraseña.
 */
import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { api } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import { useAvisos } from '../context/AvisosContext';
import { useEnvio } from '../hooks/useApi';
import { Boton, Campo, Encabezado, MensajeError } from '../components/ui';
import { ROLES, fechaHora } from '../utils/formato';

export default function Perfil() {
  const { usuario } = useAuth();
  const avisar = useAvisos();
  const { guardando, errores, error, enviar } = useEnvio();
  const [form, setForm] = useState({ clave_actual: '', clave_nueva: '', confirmar: '' });
  const [errorConfirmar, setErrorConfirmar] = useState('');
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    if (form.clave_nueva !== form.confirmar) {
      setErrorConfirmar('Las contraseñas no coinciden');
      return;
    }
    setErrorConfirmar('');
    enviar(async () => {
      await api.put('/api/auth/clave', { clave_actual: form.clave_actual, clave_nueva: form.clave_nueva });
      avisar('Contraseña actualizada');
      setForm({ clave_actual: '', clave_nueva: '', confirmar: '' });
    }).catch(() => {});
  };

  return (
    <>
      <Encabezado titulo="Mi cuenta" />
      <div className="rejilla-2">
        <section className="tarjeta">
          <h3>Datos del usuario</h3>
          <dl className="datos datos-una-columna">
            <div><dt>Nombre</dt><dd>{usuario.nombre}</dd></div>
            <div><dt>Correo</dt><dd>{usuario.email}</dd></div>
            <div><dt>Rol</dt><dd>{ROLES[usuario.rol]}</dd></div>
            {usuario.cliente_nombre && <div><dt>Cliente</dt><dd>{usuario.cliente_nombre}</dd></div>}
            <div><dt>Último acceso</dt><dd>{fechaHora(usuario.ultimo_acceso)}</dd></div>
          </dl>
        </section>
        <section className="tarjeta">
          <h3>Cambiar contraseña</h3>
          <form className="formulario formulario-una-columna" onSubmit={guardar}>
            <MensajeError error={error && !Object.keys(errores).length ? error : null} />
            <Campo etiqueta="Contraseña actual" tipo="password" value={form.clave_actual} onChange={cambiar('clave_actual')} error={errores.clave_actual} required />
            <Campo etiqueta="Nueva contraseña" tipo="password" value={form.clave_nueva} onChange={cambiar('clave_nueva')} error={errores.clave_nueva} required ayuda="Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo" />
            <Campo etiqueta="Confirmar nueva contraseña" tipo="password" value={form.confirmar} onChange={cambiar('confirmar')} error={errorConfirmar} required />
            <Boton type="submit" icono={KeyRound} cargando={guardando}>Actualizar contraseña</Boton>
          </form>
        </section>
      </div>
    </>
  );
}
