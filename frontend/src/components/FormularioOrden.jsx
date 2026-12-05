/**
 * Formulario para crear o editar una orden de trabajo (personal interno)
 * y para que el cliente solicite un servicio desde su portal.
 */
import { useState } from 'react';
import { Save, Send } from 'lucide-react';
import { api } from '../api/cliente';
import { useConsulta, useEnvio } from '../hooks/useApi';
import { useAvisos } from '../context/AvisosContext';
import { Boton, Campo, MensajeError, Modal } from './ui';
import { PRIORIDADES, TIPOS_ORDEN, ESPECIALIDADES, aInputFechaHora, opciones } from '../utils/formato';

export default function FormularioOrden({ abierto, alCerrar, alGuardar, orden, modoCliente = false, instalacionId }) {
  const avisar = useAvisos();
  const { guardando, errores, error, enviar } = useEnvio();
  const instalaciones = useConsulta(abierto ? '/api/instalaciones?estado=activa' : null);
  const tecnicos = useConsulta(abierto && !modoCliente ? '/api/tecnicos' : null);

  const [form, setForm] = useState(() => ({
    instalacion_id: orden?.instalacion_id ?? instalacionId ?? '',
    tipo: orden?.tipo ?? 'correctivo',
    prioridad: orden?.prioridad ?? 'media',
    descripcion: orden?.descripcion ?? '',
    tecnico_id: orden?.tecnico_id ?? '',
    fecha_programada: aInputFechaHora(orden?.fecha_programada),
  }));
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    enviar(async () => {
      if (modoCliente) {
        const { datos } = await api.post('/api/ordenes/solicitud', {
          instalacion_id: form.instalacion_id, descripcion: form.descripcion, prioridad: form.prioridad,
        });
        avisar(`Solicitud ${datos.codigo} enviada. Pronto le contactaremos.`);
        return alGuardar(datos);
      }
      const cuerpo = { ...form, tecnico_id: form.tecnico_id || null, fecha_programada: form.fecha_programada || null };
      const { datos } = orden ? await api.put(`/api/ordenes/${orden.id}`, cuerpo) : await api.post('/api/ordenes', cuerpo);
      avisar(orden ? 'Orden actualizada' : `Orden ${datos.codigo} creada`);
      if (datos.advertencia) avisar(datos.advertencia, 'advertencia');
      return alGuardar(datos);
    }).catch(() => {});
  };

  const listaInstalaciones = (instalaciones.datos || []).map((i) => ({ valor: i.id, texto: `${i.nombre} — ${i.cliente_nombre ?? ''}` }));
  const listaTecnicos = (tecnicos.datos || [])
    .filter((t) => Number(t.activo))
    .map((t) => ({ valor: t.id, texto: `${t.nombre} (${ESPECIALIDADES[t.especialidad]}, ${t.ordenes_activas} activas)` }));

  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={modoCliente ? 'Solicitar servicio técnico' : orden ? `Editar ${orden.codigo}` : 'Nueva orden de trabajo'}
      pie={<>
        <Boton variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton form="form-orden" type="submit" icono={modoCliente ? Send : Save} cargando={guardando}>{modoCliente ? 'Enviar solicitud' : 'Guardar'}</Boton>
      </>}
    >
      <form id="form-orden" className="formulario" onSubmit={guardar}>
        <MensajeError error={error && !Object.keys(errores).length ? error : null} />
        <Campo etiqueta="Instalación" tipo="select" placeholder="Seleccione..." opciones={listaInstalaciones} value={form.instalacion_id} onChange={cambiar('instalacion_id')} error={errores.instalacion_id} required ancho="completo" />
        {!modoCliente && <Campo etiqueta="Tipo de trabajo" tipo="select" opciones={opciones(TIPOS_ORDEN)} value={form.tipo} onChange={cambiar('tipo')} error={errores.tipo} required />}
        <Campo etiqueta="Prioridad" tipo="select" opciones={opciones(PRIORIDADES)} value={form.prioridad} onChange={cambiar('prioridad')} error={errores.prioridad} />
        <Campo
          etiqueta={modoCliente ? '¿Qué problema presenta su sistema?' : 'Descripción del trabajo'}
          tipo="textarea" value={form.descripcion} onChange={cambiar('descripcion')} error={errores.descripcion} required ancho="completo"
          placeholder={modoCliente ? 'Ejemplo: el teclado muestra "FALLA ZONA 3" desde ayer' : ''}
        />
        {!modoCliente && (
          <>
            <Campo etiqueta="Técnico asignado" tipo="select" placeholder="Sin asignar" opciones={listaTecnicos} value={form.tecnico_id ?? ''} onChange={cambiar('tecnico_id')} error={errores.tecnico_id} />
            <Campo etiqueta="Fecha y hora programada" tipo="datetime-local" value={form.fecha_programada} onChange={cambiar('fecha_programada')} error={errores.fecha_programada} />
          </>
        )}
      </form>
    </Modal>
  );
}
