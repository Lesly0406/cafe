
import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

import {
  Coffee,
  LayoutDashboard,
  Package,
  ClipboardList,
  Users,
  FileText,
  LogOut,
  Menu,
  Plus,
  Search,
  Trash2,
  Edit3,
  ShieldCheck,
  Sparkles,
  RefreshCw
} from 'lucide-react';

import Orders from './Orders';
import Inventory from './Inventory';
import Personnel from './Personnel';
import SalesReports from './SalesReports';
import './Orders.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const client = axios.create({ baseURL: API });

client.interceptors.request.use(config => {
  const token = localStorage.getItem('cafe_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

const money = n => `Bs ${Number(n || 0).toFixed(2)}`;

// ===============================
// LOGIN Y REGISTRO
// ===============================

function Login({ onLogin }) {
  const [mode, setMode] = useState('login');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'CAJERO'
  });

  const [captcha, setCaptcha] = useState(null);
  const [answer, setAnswer] = useState('');
  const [msg, setMsg] = useState('');
  const [strength, setStrength] = useState('Débil');

  const loadCaptcha = () => {
    client.get('/auth/captcha')
      .then(r => setCaptcha(r.data))
      .catch(() => setMsg('No se pudo conectar con el servidor.'));
  };

  useEffect(() => {
    loadCaptcha();
  }, []);

  const change = e => {
    const f = {
      ...form,
      [e.target.name]: e.target.value
    };

    setForm(f);

    if (e.target.name === 'password') {
      let s = 0;

      if (f.password.length >= 8) s++;
      if (/[A-Z]/.test(f.password)) s++;
      if (/[a-z]/.test(f.password)) s++;
      if (/\d/.test(f.password)) s++;
      if (/[^A-Za-z0-9]/.test(f.password)) s++;

      setStrength(
        s <= 2 ? 'Débil' :
          s <= 4 ? 'Intermedia' : 'Fuerte'
      );
    }
  };

  async function submit(e) {
    e.preventDefault();
    setMsg('');

    try {
      if (mode === 'register') {
        await client.post('/auth/register', form);

        setMsg('Usuario registrado. Ahora inicia sesión.');
        setMode('login');

      } else {
        const r = await client.post('/auth/login', {
          email: form.email,
          password: form.password,
          captchaId: captcha?.captchaId,
          captchaAnswer: answer
        });

        localStorage.setItem('cafe_token', r.data.access_token);
        onLogin(r.data.user);
      }

    } catch (err) {
      setMsg(err.response?.data?.message || 'Ocurrió un error');
      loadCaptcha();
      setAnswer('');
    }
  }

  async function forgot() {
    const email = prompt('Escribe tu correo registrado:');

    if (!email) return;

    try {
      const r = await client.post('/auth/forgot-password', { email });

      alert(
        r.data.message +
        ' Revisa la terminal del backend para obtener el token de demostración.'
      );

    } catch (e) {
      alert('No se pudo solicitar la recuperación');
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">

        <div className="brand-mark">
          <Coffee size={30} />
        </div>

        <p className="eyebrow">GESTIÓN INTELIGENTE</p>

        <h1>CaféControl</h1>

        <p className="muted">
          Organiza tu cafetería en un solo lugar.
        </p>

        <form onSubmit={submit}>

          {mode === 'register' && (
            <label>
              Nombre completo
              <input
                name="name"
                value={form.name}
                onChange={change}
                required
                minLength="2"
                placeholder="Tu nombre"
              />
            </label>
          )}

          <label>
            Correo electrónico
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={change}
              required
              placeholder="correo@ejemplo.com"
            />
          </label>

          <label>
            Contraseña
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={change}
              required
              minLength="8"
              placeholder="Mínimo 8 caracteres"
            />
          </label>

          {mode === 'register' && (
            <>
              <div className="strength">
                Fortaleza: <b>{strength}</b>
                <small>
                  Usa mayúscula, minúscula, número y símbolo.
                </small>
              </div>

              <p className="muted">En una instalación nueva, la primera cuenta será administradora. Después, el registro público solo crea cuentas de cajero.</p>
            </>
          )}

          {mode === 'login' && (
            <label className="captcha">
              {captcha?.question || 'Cargando CAPTCHA'}

              <input
                value={answer}
                onChange={e => setAnswer(e.target.value)}
                required
                placeholder="Respuesta"
              />
            </label>
          )}

          <button className="primary full">
            {mode === 'login' ? 'Ingresar al sistema' : 'Crear cuenta'}
          </button>

        </form>

        {msg && (
          <p className="notice">{String(msg)}</p>
        )}

        {mode === 'login' && (
          <button className="link" onClick={forgot}>
            ¿Olvidaste tu contraseña?
          </button>
        )}

        <p className="switch">
          {mode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}

          <button
            className="link"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setMsg('');
            }}
          >
            {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
          </button>
        </p>

      </div>
    </div>
  );
}

// ===============================
// APLICACIÓN PRINCIPAL
// ===============================

export default function App() {

  const [user, setUser] = useState(null);
  const [section, setSection] = useState('Dashboard');

  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({});
  const [logs, setLogs] = useState([]);

  const [query, setQuery] = useState('');

  const [form, setForm] = useState({
    name: '',
    category: 'Bebidas',
    price: '',
    stock: ''
  });

  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);

  // Cargar información del sistema

  const load = async () => {
    try {
      const [p, s, l] = await Promise.all([
        client.get('/products'),
        client.get('/stats'),
        client.get('/logs')
      ]);

      setProducts(p.data);
      setStats(s.data);
      setLogs(l.data);

    } catch (e) {
      setNotice(
        'No se pudieron cargar los datos. Comprueba que el backend esté activo.'
      );
    }
  };

  // Recuperar sesión

  useEffect(() => {
    if (localStorage.getItem('cafe_token')) {
      client.get('/products')
        .then(() => {
          setUser(
            JSON.parse(localStorage.getItem('cafe_user') || 'null')
          );
        })
        .catch(() => {
          localStorage.removeItem('cafe_token');
        });
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user]);

  // Buscar productos

  const filtered = useMemo(
    () => products.filter(p =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
    ),
    [products, query]
  );

  // Cerrar sesión

  async function logout() {
    try {
      await client.post('/auth/logout');
    } catch { }

    localStorage.removeItem('cafe_token');
    localStorage.removeItem('cafe_user');

    setUser(null);
  }

  // Iniciar sesión

  function login(u) {
    localStorage.setItem('cafe_user', JSON.stringify(u));
    setUser(u);
  }

  // Guardar producto

  async function save(e) {
    e.preventDefault();

    try {
      if (editing) {
        await client.patch(`/products/${editing}`, form);
      } else {
        await client.post('/products', form);
      }

      setForm({
        name: '',
        category: 'Bebidas',
        price: '',
        stock: '',
        minStock: 5
      });

      setEditing(null);
      setShowForm(false);

      setNotice('Producto guardado correctamente');

      load();

    } catch (err) {
      setNotice(err.response?.data?.message || 'Error al guardar');
    }
  }

  // Desactivar producto

  async function remove(id) {
    if (!confirm('¿Desactivar este producto? No se eliminará físicamente.')) {
      return;
    }

    try {
      await client.delete(`/products/${id}`);

      setNotice('Producto desactivado');
      load();

    } catch (e) {
      setNotice('No se pudo desactivar');
    }
  }

  // Editar producto

  function edit(p) {
    setForm({
      name: p.name,
      category: p.category,
      price: p.price,
      stock: p.stock,
      minStock: p.minStock ?? 5
    });

    setEditing(p.id);
    setShowForm(true);
  }

  // Generar reporte PDF

  async function pdf() {
    try {
      const r = await client.get('/reports/products.pdf', {
        responseType: 'blob'
      });

      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');

      a.href = url;
      a.download = 'reporte-productos.pdf';
      a.click();

      URL.revokeObjectURL(url);

    } catch (e) {
      setNotice('No se pudo generar el PDF');
    }
  }

  if (!user) {
    return <Login onLogin={login} />;
  }

  // Menú principal

  const nav = [
    ['Dashboard', LayoutDashboard],

    ['Pedidos', ClipboardList],
    ['Productos', Package],
    ['Inventario', Package],
    ...(user.role === 'ADMIN' ? [['Personal', Users], ['Usuarios', ShieldCheck], ['Auditoría', ShieldCheck]] : []),
    ['Estadísticas', BarChart],
    ['Reportes', FileText]
  ];

  return (
    <div className="app-shell">

      {/* BARRA LATERAL */}

      <aside className={`sidebar ${mobileMenu ? 'open' : ''}`}>

        <div className="side-brand">
          <span className="brand-mark small">
            <Coffee />
          </span>

          <div>
            <b>CaféControl</b>
            <small>ADMINISTRACIÓN</small>
          </div>
        </div>

        <div className="side-label">
          MENÚ PRINCIPAL
        </div>

        {nav.map(([n, I]) => (
          <button
            key={n}
            onClick={() => {
              setSection(n);
              setMobileMenu(false);
            }}
            className={`nav-item ${section === n ? 'active' : ''}`}
          >
            <I size={18} />
            {n}
          </button>
        ))}

        <div className="side-bottom">

          <div className="user-mini">
            <div className="avatar">
              {user.name?.[0] || 'U'}
            </div>

            <div>
              <b>{user.name}</b>
              <small>{user.role}</small>
            </div>
          </div>

          <button className="nav-item" onClick={logout}>
            <LogOut size={18} />
            Cerrar sesión
          </button>

        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}

      <main className="main">

        <header className="topbar">

          <button
            className="menu-toggle"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Menu />
          </button>

          <div>
            <span className="muted">Cafetería / </span>
            <b>{section}</b>
          </div>

          <div className="top-right">
            <span className="status-dot"></span>
            Sistema activo

            <div className="avatar">
              {user.name?.[0] || 'U'}
            </div>
          </div>

        </header>

        <div className="content">

          {/* ENCABEZADO */}

          <div className="welcome">

            <div>
              <p className="eyebrow">PANEL DE CONTROL</p>

              <h2>
                {section === 'Dashboard'
                  ? '¡Hola, ' + user.name + '!'
                  : section}
              </h2>

              <p className="muted">
                {section === 'Dashboard'
                  ? 'Aquí tienes el resumen de tu cafetería.'
                  : 'Administra la información de tu negocio.'}
              </p>
            </div>

            <div className="date-chip">
              {new Date().toLocaleDateString('es-BO', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}
            </div>

          </div>

          {notice && (
            <div
              className="notice"
              onClick={() => setNotice('')}
            >
              {notice} <span>×</span>
            </div>
          )}

          {/* DASHBOARD */}

          {section === 'Dashboard' && (
            <>
              <div className="stats-grid">

                <Stat
                  title="Productos activos"
                  value={stats.totalProducts || 0}
                  icon={<Package />}
                  color="brown"
                />

                <Stat
                  title="Stock bajo"
                  value={stats.lowStock || 0}
                  icon={<ClipboardList />}
                  color="orange"
                />

                <Stat
                  title="Categorías"
                  value={stats.byCategory?.length || 0}
                  icon={<Coffee />}
                  color="green"
                />

                <Stat
                  title="Agotados"
                  value={stats.outOfStock || 0}
                  icon={<Package />}
                  color="blue"
                />
                <Stat
                  title="Ingresos acumulados"
                  value={money(stats.totalRevenue)}
                  icon={<BarChart />}
                  color="green"
                />
                <Stat
                  title="Pedidos registrados"
                  value={stats.totalOrders || 0}
                  icon={<ClipboardList />}
                  color="blue"
                />

              </div>

              <div className="panel chart-panel">

                <div className="panel-head">
                  <div>
                    <h3>Productos por categoría</h3>
                    <p className="muted">
                      Distribución del inventario activo
                    </p>
                  </div>

                  <span className="tag">ESTADÍSTICAS</span>
                </div>

                <div className="chart">

                  {stats.byCategory?.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.byCategory}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                        />

                        <XAxis dataKey="category" />

                        <YAxis allowDecimals={false} />

                        <Tooltip />

                        <Bar
                          dataKey="total"
                          fill="#9a6544"
                          radius={[7, 7, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="muted">
                      Registra productos para visualizar el gráfico.
                    </p>
                  )}

                </div>

              </div>

              <div className="panel assistant">
                <Sparkles />

                <div>
                  <b>Asistente CaféControl</b>

                  <p>
                    Consejo: revisa los productos con stock bajo
                    y actualiza el inventario antes de iniciar la jornada.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* PRODUCTOS */}

          {section === 'Productos' && (
            <div className="panel">

              <div className="panel-head">

                <div>
                  <h3>Inventario de productos</h3>
                  <p className="muted">
                    Registra, modifica y desactiva productos.
                  </p>
                </div>

                {user.role === 'ADMIN' && <button
                  className="primary"
                  onClick={() => {
                    setForm({
                      name: '',
                      category: 'Bebidas',
                      price: '',
                      stock: '',
                      minStock: 5
                    });

                    setEditing(null);
                    setShowForm(!showForm);
                  }}
                >
                  <Plus size={17} />
                  Nuevo producto
                </button>}

              </div>

              {showForm && (
                <form className="product-form" onSubmit={save}>

                  <label>
                    Nombre
                    <input
                      required
                      minLength="2"
                      maxLength="100"
                      value={form.name}
                      onChange={e =>
                        setForm({ ...form, name: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Categoría
                    <select
                      value={form.category}
                      onChange={e =>
                        setForm({ ...form, category: e.target.value })
                      }
                    >
                      <option>Bebidas</option>
                      <option>Cafés</option>
                      <option>Postres</option>
                      <option>Snacks</option>
                      <option>Desayunos</option>
                    </select>
                  </label>

                  <label>
                    Precio (Bs)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={form.price}
                      onChange={e =>
                        setForm({ ...form, price: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Stock
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={form.stock}
                      onChange={e =>
                        setForm({ ...form, stock: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Stock mínimo para alertas
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.minStock ?? 5}
                      onChange={e => setForm({ ...form, minStock: e.target.value })}
                    />
                  </label>

                  <div className="form-actions">
                    <button className="primary">
                      Guardar
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setShowForm(false)}
                    >
                      Cancelar
                    </button>
                  </div>

                </form>
              )}

              <div className="toolbar">

                <div className="search">
                  <Search size={17} />

                  <input
                    placeholder="Buscar producto o categoría..."
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>

                <button className="secondary" onClick={load}>
                  <RefreshCw size={16} />
                  Actualizar
                </button>

              </div>

              <div className="table-wrap">

                <table>
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filtered.map(p => (
                      <tr key={p.id}>

                        <td>
                          <b>{p.name}</b>
                        </td>

                        <td>{p.category}</td>

                        <td>{money(p.price)}</td>

                        <td>{p.stock}</td>

                        <td>
                          <span className={`pill ${p.stock < 5 ? 'warning' : 'success'}`}>
                            {p.stock < 5 ? 'Stock bajo' : 'Disponible'}
                          </span>
                        </td>

                        <td>
                          {user.role === 'ADMIN' && <><button
                            className="icon-btn"
                            onClick={() => edit(p)}
                            title="Editar"
                          >
                            <Edit3 size={16} />
                          </button>

                            <button
                              className="icon-btn danger"
                              onClick={() => remove(p.id)}
                              title="Desactivar"
                            >
                              <Trash2 size={16} />
                            </button></>}
                        </td>

                      </tr>
                    ))}
                  </tbody>
                </table>

                {filtered.length === 0 && (
                  <p className="empty">
                    No hay productos para mostrar.
                  </p>
                )}

              </div>

            </div>
          )}

          {/* PEDIDOS: NUEVO MÓDULO */}

          {section === 'Pedidos' && (
            <Orders />
          )}

          {section === 'Inventario' && <Inventory />}

          {section === 'Personal' && user.role === 'ADMIN' && <Personnel />}

          {section === 'Estadísticas' && <SalesReports />}

          {/* USUARIOS */}

          {section === 'Usuarios' && user.role === 'ADMIN' && (
            <div className="panel">

              <div className="panel-head">
                <div>
                  <h3>Usuarios y permisos</h3>
                  <p className="muted">
                    Los usuarios se registran desde la pantalla de acceso.
                  </p>
                </div>
              </div>

              <div className="permission">
                <ShieldCheck />

                <div>
                  <b>Administrador</b>
                  <p>
                    Acceso a módulos, inventario, reportes y auditoría.
                  </p>
                </div>
              </div>

              <div className="permission">
                <Users />

                <div>
                  <b>Cajero</b>
                  <p>
                    Rol operativo de acceso al sistema. La ampliación
                    de permisos por endpoint puede añadirse según
                    las reglas del negocio.
                  </p>
                </div>
              </div>

              <p className="muted">
                Usuario actual: {user.email} · {user.role}
              </p>

            </div>
          )}

          {/* REPORTES */}

          {section === 'Reportes' && (
            <div className="panel">

              <div className="panel-head">
                <div>
                  <h3>Reportes del negocio</h3>
                  <p className="muted">
                    Descarga reportes de inventario y ventas.
                  </p>
                </div>
              </div>

              <div className="report-card">
                <FileText size={32} />

                <div>
                  <b>Reporte de productos</b>
                  <p className="muted">
                    Nombre, categoría, precio y stock.
                  </p>
                </div>

                <button className="primary" onClick={pdf}>
                  Generar PDF
                </button>
              </div>

              <div className="report-card">
                <FileText size={32} />
                <div>
                  <b>Reporte de ventas</b>
                  <p className="muted">Ingresos, productos más vendidos y pedidos.</p>
                </div>
                <button className="primary" onClick={() => setSection('Estadísticas')}>
                  Ver estadísticas y PDF
                </button>
              </div>

              <div className="report-card">
                <BarChart size={32} />

                <div>
                  <b>Estadística de inventario</b>
                  <p className="muted">
                    Visualiza los productos agrupados por categoría en Dashboard.
                  </p>
                </div>

                <button
                  className="secondary"
                  onClick={() => setSection('Dashboard')}
                >
                  Ver gráfico
                </button>
              </div>

            </div>
          )}

          {/* AUDITORÍA */}

          {section === 'Auditoría' && user.role === 'ADMIN' && (
            <div className="panel">

              <div className="panel-head">
                <div>
                  <h3>Registro de accesos</h3>
                  <p className="muted">
                    Últimos 100 eventos de ingreso y salida.
                  </p>
                </div>

                <button className="secondary" onClick={load}>
                  Actualizar
                </button>
              </div>

              <div className="table-wrap">

                <table>
                  <thead>
                    <tr>
                      <th>Usuario</th>
                      <th>IP</th>
                      <th>Evento</th>
                      <th>Navegador</th>
                      <th>Fecha y hora</th>
                    </tr>
                  </thead>

                  <tbody>
                    {logs.map(l => (
                      <tr key={l.id}>
                        <td>{l.username}</td>
                        <td>{l.ip}</td>

                        <td>
                          <span className="pill success">
                            {l.event}
                          </span>
                        </td>

                        <td className="browser">
                          {l.browser}
                        </td>

                        <td>
                          {new Date(l.createdAt).toLocaleString('es-BO')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {!logs.length && (
                  <p className="empty">
                    Todavía no hay eventos.
                  </p>
                )}

              </div>
            </div>
          )}

          <footer>
            © 2026 CaféControl · Sistema de gestión de cafetería
          </footer>

        </div>
      </main>
    </div>
  );
}

// ===============================
// TARJETAS DE ESTADÍSTICAS
// ===============================

function Stat({ title, value, icon, color }) {
  return (
    <div className="stat-card">

      <div className={`stat-icon ${color}`}>
        {icon}
      </div>

      <p>{title}</p>

      <strong>{value}</strong>

      <small>Información actual</small>

    </div>
  );
}
