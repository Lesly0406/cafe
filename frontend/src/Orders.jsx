
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const client = axios.create({ baseURL: API });

client.interceptors.request.use(config => {
    const token = localStorage.getItem('cafe_token');

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

const money = value => `Bs ${Number(value || 0).toFixed(2)}`;

export default function Orders() {
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [customer, setCustomer] = useState('');
    const [payment, setPayment] = useState('EFECTIVO');
    const [cart, setCart] = useState([]);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    async function loadData() {
        try {
            const [productsResponse, ordersResponse] = await Promise.all([
                client.get('/products'),
                client.get('/orders'),
            ]);

            setProducts(Array.isArray(productsResponse.data)
                ? productsResponse.data
                : []);

            setOrders(Array.isArray(ordersResponse.data)
                ? ordersResponse.data
                : []);
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                'No se pudieron cargar los productos o pedidos.'
            );
        }
    }

    useEffect(() => {
        loadData();
    }, []);

    function addProduct(product) {
        setCart(current => {
            const existing = current.find(
                item => item.productId === product.id
            );

            if (existing) {
                if (existing.quantity >= Number(product.stock)) {
                    return current;
                }

                return current.map(item =>
                    item.productId === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }

            if (Number(product.stock) <= 0) return current;

            return [
                ...current,
                {
                    productId: product.id,
                    name: product.name,
                    price: Number(product.price),
                    quantity: 1,
                    stock: Number(product.stock),
                },
            ];
        });
    }

    function changeQuantity(id, value) {
        const quantity = Number(value);

        setCart(current =>
            current.map(item =>
                item.productId === id
                    ? {
                        ...item,
                        quantity: Math.max(
                            1,
                            Math.min(quantity || 1, item.stock)
                        ),
                    }
                    : item
            )
        );
    }

    function removeProduct(id) {
        setCart(current =>
            current.filter(item => item.productId !== id)
        );
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    async function createOrder(event) {
        event.preventDefault();

        if (!customer.trim()) {
            setMessage('Escribe el nombre del cliente.');
            return;
        }

        if (cart.length === 0) {
            setMessage('Agrega al menos un producto.');
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            await client.post('/orders', {
                customerName: customer,
                discount: 0,
                paymentMethod: payment,
                items: cart.map(item => ({
                    productId: item.productId,
                    quantity: item.quantity,
                })),
            });

            setMessage('Pedido registrado correctamente.');
            setCustomer('');
            setPayment('EFECTIVO');
            setCart([]);

            await loadData();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                'No se pudo registrar el pedido.'
            );
        } finally {
            setLoading(false);
        }
    }

    async function updateStatus(id, status) {
        try {
            await client.patch(`/orders/${id}/status`, { status });

            setMessage('Estado del pedido actualizado.');
            await loadData();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                'No se pudo actualizar el estado.'
            );
        }
    }

    return (
        <div className="orders-page">
            <h2>Gestión de pedidos</h2>
            <p>Registra ventas y controla los pedidos de tu cafetería.</p>

            {message && (
                <div className="notice">
                    {message}
                    <button onClick={() => setMessage('')}>×</button>
                </div>
            )}

            <section className="order-panel">
                <h3>Registrar nuevo pedido</h3>

                <form onSubmit={createOrder}>
                    <label>Nombre del cliente</label>
                    <input
                        value={customer}
                        onChange={event => setCustomer(event.target.value)}
                        placeholder="Ej. María López"
                        required
                    />

                    <h3>Productos disponibles</h3>

                    <div className="order-products">
                        {products.map(product => (
                            <article className="order-product" key={product.id}>
                                <strong>{product.name}</strong>
                                <p>{product.category}</p>
                                <p>{money(product.price)}</p>
                                <small>Stock: {product.stock}</small>

                                <button
                                    type="button"
                                    disabled={Number(product.stock) <= 0}
                                    onClick={() => addProduct(product)}
                                >
                                    Agregar
                                </button>
                            </article>
                        ))}
                    </div>

                    <h3>Detalle de la venta</h3>

                    {cart.length === 0 && (
                        <p className="muted">
                            Todavía no agregaste productos.
                        </p>
                    )}

                    {cart.map(item => (
                        <div className="cart-item" key={item.productId}>
                            <span>{item.name}</span>

                            <input
                                type="number"
                                min="1"
                                max={item.stock}
                                value={item.quantity}
                                onChange={event =>
                                    changeQuantity(item.productId, event.target.value)
                                }
                            />

                            <strong>
                                {money(item.price * item.quantity)}
                            </strong>

                            <button
                                type="button"
                                className="secondary"
                                onClick={() => removeProduct(item.productId)}
                            >
                                Quitar
                            </button>
                        </div>
                    ))}

                    <div className="order-total">
                        Total: {money(total)}
                    </div>

                    <label>Método de pago</label>
                    <select
                        value={payment}
                        onChange={event => setPayment(event.target.value)}
                    >
                        <option value="EFECTIVO">Efectivo</option>
                        <option value="QR">QR</option>
                        <option value="TARJETA">Tarjeta</option>
                        <option value="TRANSFERENCIA">Transferencia</option>
                    </select>

                    <button
                        type="submit"
                        className="primary"
                        disabled={loading}
                    >
                        {loading ? 'Registrando...' : 'Registrar pedido'}
                    </button>
                </form>
            </section>

            <section className="order-panel">
                <div className="panel-head">
                    <h3>Pedidos registrados</h3>
                    <button
                        type="button"
                        className="secondary"
                        onClick={loadData}
                    >
                        Actualizar
                    </button>
                </div>

                <div className="orders-table">
                    <table>
                        <thead>
                            <tr>
                                <th>Número</th>
                                <th>Cliente</th>
                                <th>Total</th>
                                <th>Pago</th>
                                <th>Estado</th>
                                <th>Actualizar estado</th>
                            </tr>
                        </thead>

                        <tbody>
                            {orders.map(order => (
                                <tr key={order.id}>
                                    <td>#{String(order.id).padStart(3, '0')}</td>
                                    <td>{order.customerName}</td>
                                    <td>{money(order.total)}</td>
                                    <td>{order.paymentMethod}</td>
                                    <td>{order.status}</td>
                                    <td>
                                        <select
                                            value={order.status}
                                            onChange={event =>
                                                updateStatus(order.id, event.target.value)
                                            }
                                        >
                                            <option value="PENDIENTE">Pendiente</option>
                                            <option value="EN_PREPARACION">En preparación</option>
                                            <option value="LISTO">Listo</option>
                                            <option value="ENTREGADO">Entregado</option>
                                            <option value="CANCELADO">Cancelado</option>
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {orders.length === 0 && (
                        <p className="empty">
                            Todavía no hay pedidos registrados.
                        </p>
                    )}
                </div>
            </section>
        </div>
    );
}
