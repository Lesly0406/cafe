import { useEffect, useState } from 'react';
import axios from 'axios';
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:3000/api'});
api.interceptors.request.use(c=>{const t=localStorage.getItem('cafe_token');if(t)c.headers.Authorization=`Bearer ${t}`;return c;});
export default function Personnel(){
 const [rows,setRows]=useState([]),[form,setForm]=useState({name:'',email:'',password:''}),[message,setMessage]=useState(''),[created,setCreated]=useState(null),[busy,setBusy]=useState(false);
 async function load(){try{const r=await api.get('/personnel');setRows(r.data||[]);}catch(e){setMessage(e.response?.data?.message||'No se pudo cargar el personal.');}}
 useEffect(()=>{load();},[]);
 async function create(e){e.preventDefault();setBusy(true);setMessage('');setCreated(null);try{const r=await api.post('/personnel',form);setCreated(r.data);setForm({name:'',email:'',password:''});setMessage('Cajero registrado correctamente. Guarda la contraseña temporal y entrégala al trabajador.');await load();}catch(e){setMessage(e.response?.data?.message||'No se pudo registrar al cajero.');}finally{setBusy(false);}}
 async function toggle(u){try{await api.patch(`/personnel/${u.id}/status`,{active:!u.active});await load();}catch(e){setMessage(e.response?.data?.message||'No se pudo cambiar el estado.');}}
 return <div className="panel">
  <div className="panel-head"><div><h3>Gestión de personal</h3><p className="muted">Registra cuentas de acceso para nuevos cajeros.</p></div></div>
  {message&&<div className="notice">{message}</div>}
  {created&&<div className="notice"><b>Datos de acceso:</b> {created.name} · {created.email} · Contraseña temporal: <b>{created.temporaryPassword}</b><br/>Cópiala y entrégala al trabajador de forma privada.</div>}
  <form className="product-form" onSubmit={create}>
   <label>Nombre completo<input required minLength="2" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
   <label>Correo electrónico<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
   <label>Contraseña temporal (opcional)<input type="password" minLength="8" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Si se deja vacío, se genera una"/></label>
   <div className="form-actions"><button className="primary" disabled={busy}>{busy?'Registrando...':'Registrar cajero'}</button></div>
  </form>
  <div className="panel-head"><div><h3>Personal registrado</h3><p className="muted">Las cuentas desactivadas ya no podrán iniciar sesión.</p></div><button className="secondary" onClick={load}>Actualizar</button></div>
  <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Fecha de registro</th><th>Estado</th><th>Acción</th></tr></thead><tbody>{rows.map(u=><tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{new Date(u.createdAt).toLocaleDateString('es-BO')}</td><td>{u.active?'Activo':'Inactivo'}</td><td>{u.role==='CAJERO'&&<button className="secondary" onClick={()=>toggle(u)}>{u.active?'Desactivar':'Habilitar'}</button>}</td></tr>)}</tbody></table></div>
 </div>;
}
