import { useEffect,useState } from 'react';
import axios from 'axios';
import {BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer,CartesianGrid} from 'recharts';
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:3000/api'});
api.interceptors.request.use(c=>{const t=localStorage.getItem('cafe_token');if(t)c.headers.Authorization=`Bearer ${t}`;return c;});
const money=n=>`Bs ${Number(n||0).toFixed(2)}`;
export default function SalesReports(){
 const [stats,setStats]=useState(null),[message,setMessage]=useState('');
 async function load(){try{const r=await api.get('/stats');setStats(r.data);}catch(e){setMessage(e.response?.data?.message||'No se pudieron cargar las estadísticas.');}}
 useEffect(()=>{load();},[]);
 async function pdf(path,name){try{const r=await api.get(path,{responseType:'blob'});const url=URL.createObjectURL(r.data);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}catch(e){setMessage(e.response?.data?.message||'No se pudo generar el PDF.');}}
 if(!stats)return <div className="panel">{message||'Cargando estadísticas...'}</div>;
 return <div>
  {message&&<div className="notice">{message}</div>}
  <div className="stats-grid">
   <div className="stat-card"><p>Ingresos acumulados</p><strong>{money(stats.totalRevenue)}</strong></div>
   <div className="stat-card"><p>Pedidos registrados</p><strong>{stats.totalOrders||0}</strong></div>
   <div className="stat-card"><p>Ticket promedio</p><strong>{money(stats.averageTicket)}</strong></div>
   <div className="stat-card"><p>Producto más vendido</p><strong className="stat-small">{stats.bestProduct?.name||'Sin ventas'}</strong><small>{stats.bestProduct?`${stats.bestProduct.quantity} unidades`:''}</small></div>
  </div>
  <div className="panel"><h3>Día con mayores ingresos</h3><p className="muted">{stats.bestDay?`${stats.bestDay.date}: ${money(stats.bestDay.total)} en ${stats.bestDay.orders} pedidos`:'Aún no hay ventas registradas.'}</p></div>
  <div className="panel"><h3>Ventas por día</h3><div className="chart">{stats.byDay?.length?<ResponsiveContainer width="100%" height="100%"><BarChart data={stats.byDay}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="date"/><YAxis/><Tooltip formatter={v=>money(v)}/><Bar dataKey="total" name="Ingresos" fill="#9a6544" radius={[7,7,0,0]}/></BarChart></ResponsiveContainer>:<p className="empty">Todavía no hay ventas.</p>}</div></div>
  <div className="panel"><h3>Productos más vendidos</h3><div className="table-wrap"><table><thead><tr><th>Producto</th><th>Unidades vendidas</th><th>Ingresos</th></tr></thead><tbody>{(stats.topProducts||[]).map(p=><tr key={p.name}><td>{p.name}</td><td>{p.quantity}</td><td>{money(p.revenue)}</td></tr>)}</tbody></table></div></div>
  <div className="panel"><h3>Descargar reportes PDF</h3><div className="report-card"><div><b>Reporte de ventas</b><p>Ingresos, ticket promedio, mejor día, productos y pedidos.</p></div><button className="primary" onClick={()=>pdf('/reports/sales.pdf','reporte-ventas.pdf')}>Generar PDF de ventas</button></div><div className="report-card"><div><b>Reporte de inventario</b><p>Productos, precios, stock y alertas.</p></div><button className="secondary" onClick={()=>pdf('/reports/products.pdf','reporte-inventario.pdf')}>Generar PDF de inventario</button></div></div>
 </div>;
}
