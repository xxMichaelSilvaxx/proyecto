/**
 * MÓDULO 1 - Administración de usuarios y roles (solo administrador).
 */
import { useState } from 'react';
import { Pencil, Plus, Save, Search } from 'lucide-react';
import { api, consulta } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta, useDiferido, useEnvio } from '../hooks/useApi';
import { Boton, Campo, Cargando, Encabezado, Insignia, MensajeError, Modal, Vacio } from '../components/ui';
import { ROLES, fechaHora, opciones } from '../utils/formato';

const TONO_ROL = { admin: 'rojo', supervisor: 'azul', tecnico: 'ambar', cliente: 'verde' };

function FormularioUsuario({ usuario, alCerrar, alGuardar }) {
  const avisar = useAvisos();
  const clientes = useConsulta('/api/clientes/opciones');
  const { guardando, errores, error, enviar } = useEnvio();
  const [form, setForm] = useState({
    nombre: usuario?.nombre ?? '', email: usuario?.email ?? '', clave: '', rol: usuario?.rol ?? 'supervisor',
    telefono: usuario?.telefono ?? '', cliente_id: usuario?.cliente_id ?? '', activo: String(usuario?.activo ?? 1),
  });
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    const cuerpo = { ...form, cliente_id: form.rol === 'cliente' ? form.cliente_id : null };
    if (usuario && !cuerpo.clave) delete cuerpo.clave;
    enviar(async () => {
      if (usuario) await api.put(`/api/usuarios/${usuario.id}`, cuerpo);
      else await api.post('/api/usuarios', cuerpo);
      avisar(usuario ? 'Usuario actualizado' : 'Usuario creado');
      alGuardar();
    }).catch(() => {});
  };

  return (
    <Modal abierto titulo={usuario ? 'Editar usuario' : 'Nuevo usuario'} alCerrar={alCerrar} pie={<>
      <Boton variante="secundario" onClick={alCerrar}>Cancelar</Boton>
      <Boton form="form-usu" type="submit" icono={Save} cargando={guardando}>Guardar</Boton>
    </>}>
      <form id="form-usu" className="formulario" onSubmit={guardar}>
        <MensajeError error={error && !Object.keys(errores).length ? error : null} />
        <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} required ancho="completo" />
        <Campo etiqueta="Correo" tipo="email" value={form.email} onChange={cambiar('email')} error={errores.email} required />
        <Campo etiqueta={usuario ? 'Nueva contraseña (opcional)' : 'Contraseña'} tipo="password" value={form.clave} onChange={cambiar('clave')} error={errores.clave} required={!usuario} ayuda="Mayúscula, minúscula, número y símbolo" />
        <Campo etiqueta="Rol" tipo="select" opciones={opciones(ROLES)} value={form.rol} onChange={cambiar('rol')} />
        <Campo etiqueta="Teléfono" value={form.telefono ?? ''} onChange={cambiar('telefono')} />
        {form.rol === 'cliente' && (
          <Campo etiqueta="Cliente vinculado" tipo="select" placeholder="Seleccione..." opciones={(clientes.datos || []).map((c) => ({ valor: c.id, texto: c.nombre }))} value={form.cliente_id ?? ''} onChange={cambiar('cliente_id')} error={errores.cliente_id} required ancho="completo" />
        )}
        {usuario && <Campo etiqueta="Estado" tipo="select" opciones={[{ valor: '1', texto: 'Activo' }, { valor: '0', texto: 'Inactivo' }]} value={form.activo} onChange={cambiar('activo')} />}
      </form>
    </Modal>
  );
}

export default function Usuarios() {
  const { usuario: yo } = useAuth();
  const [texto, setTexto] = useState('');
  const [rol, setRol] = useState('');
  const q = useDiferido(texto);
  const { datos, cargando, error, recargar } = useConsulta('/api/usuarios' + consulta({ q, rol }));
  const [modal, setModal] = useState(null);

  return (
    <>
      <Encabezado titulo="Usuarios" descripcion="Cuentas de acceso y permisos por rol">
        <Boton icono={Plus} onClick={() => setModal({})}>Nuevo usuario</Boton>
      </Encabezado>
      <div className="filtros">
        <div className="buscador"><Search size={16} /><input placeholder="Buscar por nombre o correo" value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
        <select value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Todos los roles</option>
          {opciones(ROLES).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
        </select>
      </div>
      <MensajeError error={error} />
      <section className="tarjeta sin-relleno">
        {cargando && !datos ? <Cargando /> : datos.length === 0 ? <Vacio /> : (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead><tr><th>Usuario</th><th>Rol</th><th>Cliente</th><th>Último acceso</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                {datos.map((u) => (
                  <tr key={u.id}>
                    <td><div className="celda-doble"><strong>{u.nombre}{u.id === yo.id && ' (usted)'}</strong><span>{u.email}</span></div></td>
                    <td><Insignia tono={TONO_ROL[u.rol]}>{ROLES[u.rol]}</Insignia></td>
                    <td>{u.cliente_nombre || '—'}</td>
                    <td>{fechaHora(u.ultimo_acceso)}</td>
                    <td>{Number(u.activo) ? <Insignia tono="verde">Activo</Insignia> : <Insignia>Inactivo</Insignia>}</td>
                    <td><button className="icono-boton" onClick={() => setModal(u)} aria-label="Editar"><Pencil size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {modal && <FormularioUsuario usuario={modal.id ? modal : null} alCerrar={() => setModal(null)} alGuardar={() => { setModal(null); recargar(); }} />}
    </>
  );
}
