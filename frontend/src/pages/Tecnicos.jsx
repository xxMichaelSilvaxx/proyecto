/**
 * MÓDULO 6 - Técnicos: personal de campo, carga de trabajo y calificación.
 */
import { useState } from 'react';
import { Mail, Pencil, Phone, Plus, Save, Star } from 'lucide-react';
import { api } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta, useEnvio } from '../hooks/useApi';
import { Boton, Campo, Cargando, Encabezado, Insignia, MensajeError, Modal, Vacio } from '../components/ui';
import { ESPECIALIDADES, opciones } from '../utils/formato';

function FormularioTecnico({ tecnico, alCerrar, alGuardar }) {
  const avisar = useAvisos();
  const { guardando, errores, error, enviar } = useEnvio();
  const [form, setForm] = useState({
    nombre: tecnico?.nombre ?? '', email: tecnico?.email ?? '', clave: '', telefono: tecnico?.telefono ?? '',
    especialidad: tecnico?.especialidad ?? 'general', zona: tecnico?.zona ?? '', disponible: tecnico ? String(Number(tecnico.disponible)) : '1',
  });
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    enviar(async () => {
      if (tecnico) {
        const { nombre, telefono, especialidad, zona, disponible } = form;
        await api.put(`/api/tecnicos/${tecnico.id}`, { nombre, telefono, especialidad, zona, disponible });
      } else {
        await api.post('/api/tecnicos', form);
      }
      avisar(tecnico ? 'Técnico actualizado' : 'Técnico registrado');
      alGuardar();
    }).catch(() => {});
  };

  return (
    <Modal abierto titulo={tecnico ? 'Editar técnico' : 'Nuevo técnico'} alCerrar={alCerrar} pie={<>
      <Boton variante="secundario" onClick={alCerrar}>Cancelar</Boton>
      <Boton form="form-tec" type="submit" icono={Save} cargando={guardando}>Guardar</Boton>
    </>}>
      <form id="form-tec" className="formulario" onSubmit={guardar}>
        <MensajeError error={error && !Object.keys(errores).length ? error : null} />
        <Campo etiqueta="Nombre completo" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} required ancho="completo" />
        {!tecnico && <Campo etiqueta="Correo (usuario de acceso)" tipo="email" value={form.email} onChange={cambiar('email')} error={errores.email} required />}
        {!tecnico && <Campo etiqueta="Contraseña inicial" tipo="password" value={form.clave} onChange={cambiar('clave')} error={errores.clave} required ayuda="Mínimo 8 caracteres con mayúscula, número y símbolo" />}
        <Campo etiqueta="Teléfono" value={form.telefono} onChange={cambiar('telefono')} />
        <Campo etiqueta="Especialidad" tipo="select" opciones={opciones(ESPECIALIDADES)} value={form.especialidad} onChange={cambiar('especialidad')} />
        <Campo etiqueta="Zona que cubre" value={form.zona} onChange={cambiar('zona')} placeholder="Ej.: Norte" />
        {tecnico && <Campo etiqueta="Disponibilidad" tipo="select" opciones={[{ valor: '1', texto: 'Disponible' }, { valor: '0', texto: 'No disponible (vacaciones, permiso)' }]} value={form.disponible} onChange={cambiar('disponible')} />}
      </form>
    </Modal>
  );
}

export default function Tecnicos() {
  const { tieneRol } = useAuth();
  const { datos, cargando, error, recargar } = useConsulta('/api/tecnicos');
  const [modal, setModal] = useState(null);

  return (
    <>
      <Encabezado titulo="Técnicos" descripcion="Personal de campo, su carga de trabajo y la calificación de sus clientes">
        {tieneRol('admin') && <Boton icono={Plus} onClick={() => setModal({})}>Nuevo técnico</Boton>}
      </Encabezado>
      <MensajeError error={error} />
      {cargando && !datos ? <Cargando /> : datos.length === 0 ? <Vacio /> : (
        <div className="rejilla-tarjetas">
          {datos.map((t) => (
            <section key={t.id} className="tarjeta tarjeta-persona">
              <div className="persona-cabecera">
                <div className="avatar avatar-grande">{t.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('')}</div>
                <div>
                  <strong>{t.nombre}</strong>
                  <span>{ESPECIALIDADES[t.especialidad]} · Zona {t.zona || '—'}</span>
                </div>
                <button className="icono-boton" onClick={() => setModal(t)} aria-label="Editar"><Pencil size={16} /></button>
              </div>
              <div className="lista-insignias">
                {Number(t.disponible) ? <Insignia tono="verde">Disponible</Insignia> : <Insignia tono="ambar">No disponible</Insignia>}
                {!Number(t.activo) && <Insignia tono="rojo">Cuenta inactiva</Insignia>}
              </div>
              <div className="persona-cifras">
                <div><strong>{t.ordenes_activas}</strong><span>En curso</span></div>
                <div><strong>{t.ordenes_completadas}</strong><span>Completadas</span></div>
                <div><strong><Star size={14} fill="#f59e0b" color="#f59e0b" /> {t.calificacion_promedio ?? '—'}</strong><span>Calificación</span></div>
              </div>
              <div className="persona-contacto">
                {t.telefono && <a href={`tel:${t.telefono}`}><Phone size={14} /> {t.telefono}</a>}
                <a href={`mailto:${t.email}`}><Mail size={14} /> {t.email}</a>
              </div>
            </section>
          ))}
        </div>
      )}
      {modal && <FormularioTecnico tecnico={modal.id ? modal : null} alCerrar={() => setModal(null)} alGuardar={() => { setModal(null); recargar(); }} />}
    </>
  );
}
