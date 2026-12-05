/**
 * MÓDULO 2 - Clientes: lista, búsqueda y registro.
 * La cédula o el RUC se validan con el dígito verificador ecuatoriano.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Save } from 'lucide-react';
import { api, consulta } from '../api/cliente';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta, useDiferido, useEnvio } from '../hooks/useApi';
import { Boton, Campo, Cargando, Encabezado, Insignia, MensajeError, Modal, Paginacion, Vacio } from '../components/ui';

const VACIO = { tipo: 'persona', nombre: '', identificacion: '', email: '', telefono: '', direccion: '', ciudad: 'Guayaquil' };

/** Formulario de cliente reutilizado en la lista y en la ficha. */
export function FormularioCliente({ cliente, alCerrar, alGuardar }) {
  const avisar = useAvisos();
  const { guardando, errores, error, enviar } = useEnvio();
  const [form, setForm] = useState(cliente ? { ...VACIO, ...cliente } : VACIO);
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    const cuerpo = Object.fromEntries(Object.keys(VACIO).map((k) => [k, form[k] ?? '']));
    enviar(async () => {
      const { datos } = cliente ? await api.put(`/api/clientes/${cliente.id}`, cuerpo) : await api.post('/api/clientes', cuerpo);
      avisar(cliente ? 'Cliente actualizado' : 'Cliente registrado');
      alGuardar(datos);
    }).catch(() => {});
  };

  return (
    <Modal
      abierto
      titulo={cliente ? 'Editar cliente' : 'Nuevo cliente'}
      alCerrar={alCerrar}
      pie={<>
        <Boton variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton form="form-cliente" type="submit" icono={Save} cargando={guardando}>Guardar</Boton>
      </>}
    >
      <form id="form-cliente" className="formulario" onSubmit={guardar}>
        <MensajeError error={error && !Object.keys(errores).length ? error : null} />
        <Campo etiqueta="Tipo" tipo="select" opciones={[{ valor: 'persona', texto: 'Persona natural' }, { valor: 'empresa', texto: 'Empresa' }]} value={form.tipo} onChange={cambiar('tipo')} required />
        <Campo etiqueta={form.tipo === 'empresa' ? 'RUC' : 'Cédula o RUC'} value={form.identificacion} onChange={cambiar('identificacion')} error={errores.identificacion} inputMode="numeric" maxLength={13} required ayuda="Se valida el dígito verificador" />
        <Campo etiqueta={form.tipo === 'empresa' ? 'Razón social' : 'Nombres y apellidos'} value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} required ancho="completo" />
        <Campo etiqueta="Correo electrónico" tipo="email" value={form.email ?? ''} onChange={cambiar('email')} error={errores.email} />
        <Campo etiqueta="Teléfono" value={form.telefono ?? ''} onChange={cambiar('telefono')} error={errores.telefono} />
        <Campo etiqueta="Dirección" value={form.direccion ?? ''} onChange={cambiar('direccion')} error={errores.direccion} ancho="completo" />
        <Campo etiqueta="Ciudad" value={form.ciudad ?? ''} onChange={cambiar('ciudad')} error={errores.ciudad} />
      </form>
    </Modal>
  );
}

export default function Clientes() {
  const navegar = useNavigate();
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState('');
  const [pagina, setPagina] = useState(1);
  const q = useDiferido(texto);
  const [nuevo, setNuevo] = useState(false);
  const { datos, meta, cargando, error, recargar } = useConsulta('/api/clientes' + consulta({ q, tipo, pagina }));

  return (
    <>
      <Encabezado titulo="Clientes" descripcion="Personas y empresas que contratan los servicios">
        <Boton icono={Plus} onClick={() => setNuevo(true)}>Nuevo cliente</Boton>
      </Encabezado>

      <div className="filtros">
        <div className="buscador">
          <Search size={16} />
          <input placeholder="Buscar por nombre, cédula, RUC o correo" value={texto} onChange={(e) => { setTexto(e.target.value); setPagina(1); }} />
        </div>
        <select value={tipo} onChange={(e) => { setTipo(e.target.value); setPagina(1); }}>
          <option value="">Personas y empresas</option>
          <option value="persona">Personas</option>
          <option value="empresa">Empresas</option>
        </select>
      </div>

      <MensajeError error={error} />
      <section className="tarjeta sin-relleno">
        {cargando && !datos ? <Cargando /> : datos?.length === 0 ? <Vacio /> : (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr><th>Cliente</th><th>Identificación</th><th>Contacto</th><th>Instalaciones</th><th>Órdenes abiertas</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {datos?.map((c) => (
                  <tr key={c.id} className="fila-enlace" onClick={() => navegar(`/clientes/${c.id}`)}>
                    <td>
                      <div className="celda-doble">
                        <strong>{c.nombre}</strong>
                        <span>{c.tipo === 'empresa' ? 'Empresa' : 'Persona natural'} · {c.ciudad}</span>
                      </div>
                    </td>
                    <td>{c.identificacion}</td>
                    <td><div className="celda-doble"><span>{c.telefono}</span><span className="texto-suave">{c.email}</span></div></td>
                    <td>{c.total_instalaciones}</td>
                    <td>{Number(c.ordenes_abiertas) > 0 ? <Insignia tono="ambar">{c.ordenes_abiertas}</Insignia> : '0'}</td>
                    <td>{Number(c.activo) ? <Insignia tono="verde">Activo</Insignia> : <Insignia>Inactivo</Insignia>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Paginacion meta={meta} alCambiar={setPagina} />
      </section>

      {nuevo && <FormularioCliente alCerrar={() => setNuevo(false)} alGuardar={(d) => { setNuevo(false); recargar(); navegar(`/clientes/${d.id}`); }} />}
    </>
  );
}
