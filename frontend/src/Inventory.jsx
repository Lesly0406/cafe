import { useEffect, useState } from 'react';
import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api' });
api.interceptors.request.use(c => { const t=localStorage.getItem('cafe_token'); if(t)c.headers.Authorization=`Bearer ${t}`; return c; });
const money = n => `Bs ${Number(n||0).toFixed(2)}`;

export default function Inventory() {
  const [products,setProducts]=useState([]), [alerts,setAlerts]=useState({outOfStock:[],lowStock:[]}), [history,setHistory]=useState([]);
  const [form,setForm]=useState({productId:'',quantity:'',notes:''}), [message,setMessage]=useState('');
  const [loading,setLoading]=useState(false);
  async function load(){
    try {
      const [p,a,h]=await Promise.all([api.get('/products'),api.get('/inventory/alerts'),api.get('/inventory/movements')]);
      setProducts(p.data||[]); setAlerts(a.data||{outOfStock:[],lowStock:[]}); setHistory(h.data||[]);
    } catch(e){setMessage(e.response?.data?.message||'No se pudo cargar el inventario.');}
  }
  useEffect(()=>{load();},[]);
  async function entry(e){
    e.preventDefault(); setLoading(true); setMessage('');
    try { await api.post('/inventory/entries',{...form,productId:Number(form.productId),quantity:Number(form.quantity)});
      setMessage('Entrada registrada y stock actualizado.'); setForm({productId:'',quantity:'',notes:''}); await load();
    } catch(e){setMessage(e.response?.data?.message||'No se pudo registrar la entrada.');}
    finally{setLoading(false);}
  }
  const stockStatus=p=>Number(p.stock)<=0?'Agotado':Number(p.stock)<=Number(p.minStock??5)?'Stock mínimo':'Disponible';
  return <div className="inventory-page">
    {message&&<div className="notice" onClick={()=>setMessage('')}>{message} ×</div>}
    <div className="stats-grid">
      <div className="stat-card"><p>Productos agotados</p><strong>{alerts.outOfStock?.length||0}</strong></div>
      <div className="stat-card"><p>En stock mínimo</p><strong>{alerts.lowStock?.length||0}</strong></div>
      <div className="stat-card"><p>Movimientos registrados</p><strong>{history.length}</strong></div>
    </div>
    <section className="panel">
      <h3>Alertas de inventario</h3>
      <p className="muted">Se muestran los productos agotados o que alcanzaron su stock mínimo.</p>
      <div className="table-wrap"><table><thead><tr><th>Producto</th><th>Stock actual</th><th>Stock mínimo</th><th>Estado</th></tr></thead>
      <tbody>{[...(alerts.outOfStock||[]),...(alerts.lowStock||[])].map(p=><tr key={p.id}><td>{p.name}</td><td>{p.stock}</td><td>{p.minStock??5}</td><td><span className={`pill ${Number(p.stock)<=0?'danger':'warning'}`}>{stockStatus(p)}</span></td></tr>)}</tbody></table>
      {!alerts.totalAlerts&&<p className="empty">No hay alertas. El inventario está dentro de los niveles configurados.</p>}</div>
    </section>
    <section className="panel">
      <h3>Registrar entrada de productos</h3><p className="muted">Registra reposiciones para incrementar el stock y guardar el movimiento.</p>
      <form className="product-form" onSubmit={entry}>
        <label>Producto<select required value={form.productId} onChange={e=>setForm({...form,productId:e.target.value})}><option value="">Selecciona un producto</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} (stock: {p.stock})</option>)}</select></label>
        <label>Cantidad recibida<input type="number" min="1" step="1" required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label>
        <label className="wide">Observación<input value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Ej. Reposición del proveedor"/></label>
        <div className="form-actions"><button className="primary" disabled={loading}>{loading?'Guardando...':'Registrar entrada'}</button></div>
      </form>
    </section>
    <section className="panel"><div className="panel-head"><div><h3>Historial de movimientos</h3><p className="muted">Últimas 250 entradas registradas.</p></div><button className="secondary" onClick={load}>Actualizar</button></div>
      <div className="table-wrap"><table><thead><tr><th>Fecha</th><th>Producto</th><th>Movimiento</th><th>Cantidad</th><th>Antes</th><th>Después</th><th>Observación</th></tr></thead><tbody>{history.map(m=><tr key={m.id}><td>{new Date(m.createdAt).toLocaleString('es-BO')}</td><td>{m.productName}</td><td>{m.type}</td><td>{m.quantity}</td><td>{m.previousStock}</td><td>{m.newStock}</td><td>{m.notes||'—'}</td></tr>)}</tbody></table>{!history.length&&<p className="empty">Aún no hay entradas registradas.</p>}</div>
    </section>
  </div>;
}
