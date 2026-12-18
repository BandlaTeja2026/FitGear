import { useCallback, useEffect, useState } from 'react'
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, ChevronDown, Menu, Minus, Plus, Search, ShoppingBag, Star, X } from 'lucide-react'
import { apiFetch } from './api'

const safeNumber = value => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}
const money = value => '₹' + safeNumber(value).toLocaleString('en-IN')
const normalizeDashboard = value => {
  const data = value?.results && !Array.isArray(value.results) ? value.results : value || {}
  return {
    ...data,
    product_count: safeNumber(data.product_count),
    revenue: safeNumber(data.revenue),
    orders: safeNumber(data.orders),
    units_sold: safeNumber(data.units_sold),
    weekly_sales: Array.isArray(data.weekly_sales) ? data.weekly_sales.map((day, index) => ({
      ...day,
      label: day?.label || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index % 7],
      revenue: safeNumber(day?.revenue),
    })) : [],
  }
}

function App({ onNavigate }) {
  const [products, setProducts] = useState([]), [cart, setCart] = useState(() => { try { return JSON.parse(sessionStorage.getItem('fitgear_guest_cart') || '[]') } catch { return [] } }), [user, setUser] = useState(null)
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [category, setCategory] = useState('All gear'), [query, setQuery] = useState(''), [appliedQuery, setAppliedQuery] = useState('')
  const [sportFilter, setSportFilter] = useState(''), [sort, setSort] = useState(''), [page, setPage] = useState(1), [productCount, setProductCount] = useState(0), [searchRevision, setSearchRevision] = useState(0)
  const [proProducts, setProProducts] = useState([]), [proNeedsLogin, setProNeedsLogin] = useState(false), [selectedOrder, setSelectedOrder] = useState(null)
  const [modal, setModal] = useState(''), [selected, setSelected] = useState(null), [toast, setToast] = useState(''), [busy, setBusy] = useState(false)
  const [orders, setOrders] = useState([]), [ordersLoading, setOrdersLoading] = useState(false), [ordersError, setOrdersError] = useState(''), [sellerProducts, setSellerProducts] = useState([]), [dashboard, setDashboard] = useState(null)
  const [mobileMenu, setMobileMenu] = useState(false)

  useEffect(() => {
    apiFetch('/api/users/me/').then(async me => {
      setUser(me)
      if (me.user_type === 'seller') { setCart([]); sessionStorage.removeItem('fitgear_guest_cart'); return }
      setCart(await apiFetch('/api/cart/'))
    }).catch(() => {})
  }, [])
  useEffect(() => { try { sessionStorage.setItem('fitgear_guest_cart', JSON.stringify(cart)) } catch {} }, [cart])
  const loadCatalog = useCallback(() => {
    setCatalogLoading(true)
    const params = new URLSearchParams({ page: String(page) })
    if (category !== 'All gear') params.set('category', category)
    if (sportFilter) params.set('sport', sportFilter)
    if (appliedQuery) params.set('search', appliedQuery)
    if (sort) params.set('ordering', sort)
    return apiFetch(`/api/products/?${params}`).then(data => {
      setProducts(Array.isArray(data) ? data : data.results || [])
      setProductCount(Array.isArray(data) ? data.length : data.count || 0)
    }).finally(() => setCatalogLoading(false))
  }, [category, sportFilter, appliedQuery, sort, page, searchRevision])
  useEffect(() => { loadCatalog().catch(() => {}) }, [loadCatalog])
  useEffect(() => {
    const refreshOnFocus = () => { loadCatalog().catch(() => {}) }
    window.addEventListener('focus', refreshOnFocus)
    return () => window.removeEventListener('focus', refreshOnFocus)
  }, [loadCatalog])
  useEffect(() => {
    apiFetch('/api/products/pro/', { skipRefresh: true }).then(data => { setProProducts(data.results || []); setProNeedsLogin(false) }).catch(error => { setProNeedsLogin(error.status === 401); setProProducts([]) })
  }, [user])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t) }, [toast])
  const filtered = products
  const count = cart.reduce((n, item) => n + Number(item.quantity || 1), 0)

  const refreshOrders = useCallback(async () => {
    const data = await apiFetch('/api/orders/')
    const latest = Array.isArray(data) ? data : data.results || []
    setOrders(latest)
    setSelectedOrder(current => current ? latest.find(order => order.id === current.id) || current : current)
  }, [])
  useEffect(() => {
    if (user?.user_type !== 'customer' || !['cart', 'orders', 'order-detail'].includes(modal)) return
    const timer = setInterval(() => refreshOrders().catch(() => {}), 5000)
    return () => clearInterval(timer)
  }, [modal, user?.user_type, refreshOrders])
  async function loadCart() { if (!user) return; try { setCart(await apiFetch('/api/cart/')) } catch { setCart([]) } }
  async function openCart() {
    setModal('cart')
    if (user?.user_type === 'customer') await Promise.allSettled([loadCart(), refreshOrders()])
  }
  async function addToCart(product) {
    if (user?.user_type === 'seller') { setToast('Seller accounts cannot purchase items.'); return }
    if (user) { try { await apiFetch('/api/cart/add/', { method: 'POST', body: JSON.stringify({ product_id: product.id }) }); await loadCart() } catch (e) { setToast(e.message); return } }
    else setCart(current => { const item = current.find(i => i.product === product.id); return item ? current.map(i => i.product === product.id ? { ...i, quantity: i.quantity + 1 } : i) : [...current, { id: `local-${product.id}`, product: product.id, product_title: product.title, product_price: product.price, product_image: product.image, quantity: 1 }] })
    setToast('Added to your bag'); setModal('cart')
  }
  async function setQuantity(item, quantity) {
    if (user) { try { if (quantity < 1) await apiFetch(`/api/cart/items/${item.id}/`, { method: 'DELETE' }); else await apiFetch(`/api/cart/items/${item.id}/`, { method: 'PATCH', body: JSON.stringify({ quantity }) }); await loadCart() } catch (e) { setToast(e.message) } }
    else setCart(c => c.map(x => x.id === item.id ? { ...x, quantity } : x).filter(x => x.quantity > 0))
  }
  async function logout() { try { await apiFetch('/api/users/logout/', { method: 'POST' }) } catch {} setUser(null); setCart([]); setModal(''); setToast('You are signed out') }
  async function checkout(form) {
    if (user?.user_type === 'seller') { setToast('Only customer accounts can place orders.'); return }
    if (!user) { setToast('Sign in to securely place your order'); onNavigate('/login'); return }
    setBusy(true); try { const order = await apiFetch('/api/orders/checkout/', { method: 'POST', body: JSON.stringify(form) }); setCart([]); setOrders(current => [order, ...current.filter(existing => existing.id !== order.id)]); setSelectedOrder(order); setModal('order-detail'); setToast('Order placed — nice work'); } catch (e) { setToast(e.message) } finally { setBusy(false) }
  }
  async function openOrders() {
    setModal('orders')
    setOrdersLoading(true)
    setOrdersError('')
    try {
      await refreshOrders()
    } catch (e) {
      if (e.status === 401) {
        setUser(null)
        setModal('')
        setToast('Your session expired. Sign in again to view your orders.')
        onNavigate('/login')
      } else {
        setOrdersError(e.message || 'Could not load your orders.')
      }
    } finally {
      setOrdersLoading(false)
    }
  }
  async function openSeller() { try { const [p, d, o] = await Promise.all([apiFetch('/api/seller/products/'), apiFetch('/api/seller/dashboard/'), apiFetch('/api/seller/orders/')]); setSellerProducts(Array.isArray(p) ? p : p.results || []); setDashboard(normalizeDashboard(d)); setOrders(Array.isArray(o) ? o : o.results || []); setModal('seller') } catch (e) { setToast(e.message) } }
  async function updateSellerOrder(itemId, status) { try { await apiFetch(`/api/seller/orders/${itemId}/`, { method: 'PATCH', body: JSON.stringify({ status }) }); await openSeller(); setToast(status === 'Accepted' ? 'Order accepted' : `Order marked ${status.toLowerCase()}`) } catch (e) { setToast(e.message) } }
  async function saveProduct(form, id) {
    setBusy(true); try { await apiFetch(id ? `/api/seller/products/${id}/` : '/api/seller/products/', { method: id ? 'PATCH' : 'POST', body: JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock), rating: 4.5 }) }); await openSeller(); setToast(id ? 'Product updated' : 'Product listed') } catch (e) { setToast(e.message) } finally { setBusy(false) }
  }

  return <>
    <header className="nav"><button className="mobile-trigger icon-btn" onClick={() => setMobileMenu(!mobileMenu)}><Menu size={20}/></button><a className="brand" href="#top" onClick={() => { setModal(''); setCategory('All gear'); setSportFilter(''); setPage(1) }}><span className="brand-mark"><Activity size={19}/></span> fitgear<span className="brand-dot">.</span></a><nav className={mobileMenu ? 'nav-links open' : 'nav-links'}><a href="#shop" onClick={() => setMobileMenu(false)}>Shop all</a><a href="#shop" onClick={() => { setCategory('All gear'); setSportFilter('Strength Training'); setPage(1); setMobileMenu(false) }}>Strength Training</a><a href="#shop" onClick={() => { setCategory('Apparel'); setSportFilter(''); setPage(1); setMobileMenu(false) }}>Apparel</a><a href="#pro" onClick={() => { setMobileMenu(false) }}>Pro range <span className="nav-new">NEW</span></a></nav><div className="nav-actions"><button className="icon-btn search-nav" onClick={() => document.querySelector('#search')?.focus()} aria-label="Search"><Search size={19}/></button>{user ? <button className="account-link" onClick={user.user_type === 'seller' ? openSeller : openOrders}>{user.username}<ChevronDown size={14}/></button> : <button className="account-link" onClick={() => onNavigate('/login')}>Sign in</button>}{user?.user_type !== 'seller' && <button className="bag-btn" onClick={openCart}><ShoppingBag size={18}/><span>Bag</span><b>{count}</b></button>}</div></header>
    <div className="shipping-banner">FREE SHIPPING ON ORDERS OVER &#8377;3,500 <ArrowRight size={13}/></div>
    <main id="top">
      <section className="hero"><img className="hero-image" src="https://f.nooncdn.com/noon-cdn/s/app/com/noon-digest/prod/assets/home_fitness_03.jpg" alt="Strength training equipment arranged in a home gym"/><div className="hero-shade"/><div className="hero-content"><div className="eyebrow"><span className="eyebrow-line"/> GEAR FOR THE EVERYDAY ATHLETE</div><h1>Show up.<br/><em>Go further.</em></h1><p>Good gear won't do the work for you.<br/>But it makes showing up feel different.</p><a className="button button-light" href="#shop">Find your gear <ArrowRight size={16}/></a></div><div className="hero-note"><span>01 / DAILY KIT</span><i/><span>BUILT FOR PROGRESS</span></div></section>
      <div className="value-strip"><div><span className="value-icon"><ArrowUpRight size={17}/></span><p><b>Made to move</b><small>Performance first, always</small></p></div><div><span className="value-icon"><BadgeCheck size={17}/></span><p><b>Tested by athletes</b><small>Gear that earns its place</small></p></div><div><span className="value-icon"><ArrowDownRight size={17}/></span><p><b>Better, every day</b><small>Small steps. Real progress.</small></p></div></div>
      <section className="shop section" id="shop"><div className="section-head"><div><div className="eyebrow dark"><span className="eyebrow-line"/> THE ESSENTIALS</div><h2>Find your <em>next.</em></h2></div><a className="text-link" href="#shop" onClick={() => { setCategory('All gear'); setSportFilter(''); setSort(''); setAppliedQuery(''); setQuery(''); setPage(1) }}>Shop everything <ArrowRight size={16}/></a></div>
        <div className="shop-controls"><div className="category-tabs">{['All gear','Strength','Apparel','Footwear','Accessories'].map(c => <button className={category === c ? 'tab active' : 'tab'} key={c} onClick={() => { setCategory(c); setPage(1) }}>{c}</button>)}</div><form className="searchbox" onSubmit={e => { e.preventDefault(); setAppliedQuery(query.trim()); setPage(1); setSearchRevision(revision => revision + 1) }}><Search size={16}/><input id="search" placeholder="Search gear · press Enter" value={query} onChange={e => setQuery(e.target.value)}/><button className="filter-btn" type="submit" title="Search"><ArrowRight size={16}/></button></form></div>
        <div className="catalog-filter-row"><label>Sport<select value={sportFilter} onChange={e => { setSportFilter(e.target.value); setPage(1) }}><option value="">All sports</option><option>Strength Training</option><option>Team Sports</option><option>Gym</option></select></label><label>Sort by<select value={sort} onChange={e => { setSort(e.target.value); setPage(1) }}><option value="">Featured</option><option value="price">Price: Low to High</option><option value="-price">Price: High to Low</option></select></label></div>
        <div className="product-grid">{filtered.map(p => <article className="product-card" key={p.id}><div className="product-image" role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && (setSelected(p), setModal('detail'))} onClick={() => { setSelected(p); setModal('detail') }}><img src={p.image || '/products/hex-dumbbell.svg'} alt={p.title}/>{p.pro_range && <span className="product-tag">PRO SERIES</span>}<span className="quick-add">Quick view <ArrowUpRight size={15}/></span></div><div className="product-info"><div className="product-brand">{p.brand || 'FITGEAR'} <span><Star size={12} fill="currentColor"/> {p.rating || '4.8'}</span></div><div className="product-name-row"><h3>{p.title}</h3><span className="price">{money(p.price)}</span></div><div className="product-foot"><span className="product-tags"><b>{p.sport}</b><small>{p.weight}</small></span>{user?.user_type !== 'seller' && <button onClick={() => addToCart(p)} className="add-small" aria-label={`Add ${p.title} to bag`}><Plus size={16}/></button>}</div></div></article>)}{filtered.length === 0 && <div className="empty-state">{catalogLoading ? 'Loading products...' : 'No gear matched those filters.'}</div>}</div><div className="catalog-foot"><span>PAGE {page} OF {Math.max(1, Math.ceil(productCount / 5))} · {productCount} PIECES</span><span>FITGEAR / GOODS FOR THE WORK</span></div><div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {Math.max(1, Math.ceil(productCount / 5))}</span><button disabled={page >= Math.ceil(productCount / 5)} onClick={() => setPage(page + 1)}>Next</button></div>
      </section>
      <section className="pro-section" id="pro"><div className="pro-copy"><div className="eyebrow"><span className="eyebrow-line"/> FOR THE NEXT LEVEL</div><h2>Meet your<br/><em>new standard.</em></h2><p>Our Pro Series is the equipment our athletes reach for when the work gets real. Thoughtful details, no shortcuts.</p>{proNeedsLogin ? <div className="pro-login-banner"><b>Pro Athlete Range</b><span>Sign in to see the gear reserved for members.</span><button className="button button-light" onClick={() => onNavigate('/login')}>Log in <ArrowRight size={15}/></button></div> : <div className="pro-featured">{proProducts.slice(0, 3).map(p => <button key={p.id} onClick={() => { setSelected(p); setModal('detail') }}>{p.title} <ArrowRight size={13}/></button>)}</div>}<div className="pro-index">FG / 026 — PERFORMANCE EQUIPMENT</div></div><div className="pro-photo"><img src="/images/training-duo.jpg" alt="Fit man and woman training with battle ropes in a gym"/><div className="photo-caption"><span>01</span><span>STRONGER TOGETHER</span></div></div><span className="pro-watermark">FG.</span></section>
    </main>
    <footer className="footer"><a className="brand footer-brand" href="#top"><span className="brand-mark"><Activity size={18}/></span> fitgear<span className="brand-dot">.</span></a><span>BUILT FOR THE WORK YOU PUT IN · FITGEAR / 2026</span><button onClick={user ? logout : () => onNavigate('/login')}>{user ? 'Sign out' : 'Sign in'}</button></footer>
    {modal && <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) setModal('') }}><div className={['cart','seller','orders'].includes(modal) ? 'drawer' : 'dialog'}><button className="close-btn" onClick={() => setModal('')}><X size={20}/></button>{modal === 'cart' && <CartPanel cart={cart} orders={orders} setQuantity={setQuantity} products={products} onCheckout={() => setModal('checkout')} onContinue={() => setModal('')} onOrders={user?.user_type === 'customer' ? openOrders : null}/ >}{modal === 'checkout' && <CheckoutPanel onSubmit={checkout} busy={busy} cart={cart}/ >}{modal === 'detail' && selected && <DetailPanel product={selected} onAdd={() => addToCart(selected)} canPurchase={user?.user_type !== 'seller'}/ >}{modal === 'orders' && <OrdersPanel orders={orders} loading={ordersLoading} error={ordersError} onRefresh={refreshOrders} onRetry={openOrders} onLogout={logout}/ >}{modal === 'order-detail' && selectedOrder && <OrderDetailPanel order={selectedOrder} onOrders={openOrders}/ >}{modal === 'seller' && <SellerPanel dashboard={dashboard} products={sellerProducts} orders={orders} onSave={saveProduct} busy={busy} onReload={openSeller} onUpdateOrder={updateSellerOrder} onLogout={logout}/ >}</div></div>}
    {toast && <div className="toast"><span className="toast-check">✓</span>{toast}</div>}
  </>
}

function CartPanel({cart,orders,setQuantity,products,onCheckout,onContinue,onOrders}) {
  const total=cart.reduce((n,i)=>n+Number(i.product_price)*i.quantity,0)
  return <div className="cart-panel">
    <div className="eyebrow dark"><span className="eyebrow-line"/> YOUR BAG</div><h2>The good stuff.</h2>
    {!cart.length?<div className="cart-empty"><ShoppingBag size={34}/><p>Your bag is taking a rest.</p><button className="button button-dark" onClick={onContinue}>Find some gear <ArrowRight size={16}/></button></div>:<>
      <div className="cart-list">{cart.map(item=><div className="cart-line" key={item.id}><img src={item.product_image || products.find(p=>p.id===item.product)?.image} /><div className="cart-item-info"><b>{item.product_title}</b><span>{money(item.product_price)}</span><div className="quantity"><button onClick={()=>setQuantity(item,item.quantity-1)}><Minus size={13}/></button><span>{item.quantity}</span><button onClick={()=>setQuantity(item,item.quantity+1)}><Plus size={13}/></button></div></div><b>{money(Number(item.product_price)*item.quantity)}</b></div>)}</div>
      <div className="cart-total"><span>Subtotal</span><b>{money(total)}</b></div><p className="shipping-note">Shipping and taxes calculated at checkout.</p><button className="button button-dark full" onClick={onCheckout}>Continue to checkout <ArrowRight size={16}/></button>
    </>}
    {onOrders&&<section className="bag-order-history"><div className="seller-section-head"><h3>Order history</h3></div>{orders.length? <div className="order-list">{orders.map(order=><div className="order-card" key={order.id}><div><b>Order #{order.id}</b><span>{new Date(order.created_at).toLocaleDateString()}</span></div><div><b>{money(order.total)}</b><span className="status-pill">{order.status}</span></div>{order.items?.map(item=><p key={item.id}>{item.quantity} × {item.title}<span>{item.status}</span></p>)}</div>)}</div>:<p className="empty-text">Your placed orders and their status updates will appear here.</p>}<button className="button button-outline full" onClick={onOrders}>Refresh order history <ArrowRight size={16}/></button></section>}
  </div>
}
function CheckoutPanel({onSubmit,busy,cart}) {const total=cart.reduce((n,i)=>n+Number(i.product_price)*i.quantity,0);return <div className="auth-panel"><div className="eyebrow dark"><span className="eyebrow-line"/> CHECKOUT</div><h2>Almost yours.</h2><p>Where should we send your gear?</p><form onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);onSubmit({address:fd.get('address'),payment_method:fd.get('payment'),delivery_window:fd.get('delivery_window')})}}><label>Delivery address<input name="address" placeholder="Street, city, postal code" required/></label><label>Payment method<select name="payment"><option>Cash on delivery</option><option>UPI on delivery</option></select></label><label>Delivery window<select name="delivery_window"><option>Morning · 9 AM–12 PM</option><option>Afternoon · 12 PM–4 PM</option><option>Evening · 4 PM–8 PM</option></select></label><div className="checkout-total"><span>Order total</span><b>{money(total)}</b></div><button className="button button-dark full" disabled={busy}>{busy?'Placing order…':'Place order'} <ArrowRight size={16}/></button></form></div>}
function DetailPanel({product:p,onAdd,canPurchase=true}) {return <div className="detail-panel"><img src={p.image} alt={p.title}/><div className="detail-content"><div className="product-brand">{p.brand || 'FITGEAR'} <span><Star size={12} fill="currentColor"/> {p.rating || '4.8'}</span></div><h2>{p.title}</h2><b className="detail-price">{money(p.price)}</b><p>{p.description || 'Purpose-built gear for your daily training. Tested for comfort, fit, and performance.'}</p><div className="detail-specs"><span>SPORT <b>{p.sport || 'Training'}</b></span><span>WEIGHT <b>{p.weight || '—'}</b></span><span>AVAILABILITY <b>{p.stock > 0 ? 'In stock' : 'Sold out'}</b></span></div>{canPurchase ? <button className="button button-dark full" onClick={onAdd} disabled={!p.stock}>Add to bag <ShoppingBag size={16}/></button> : <p className="seller-purchase-note">Seller accounts can manage listings but cannot buy products.</p>}</div></div>}
function OrderDetailPanel({order,onOrders}) {return <div className="seller-panel"><div className="eyebrow dark"><span className="eyebrow-line"/> ORDER CONFIRMED</div><h2>Order placed.<br/><em>We’ll keep you posted.</em></h2><p className="empty-text">Your bag is clear. Follow acceptance and shipping updates in your order history.</p><div className="order-card"><div><b>Order #{order.id}</b><span className="status-pill">{order.status}</span></div><div><span>Delivery window</span><b>{order.delivery_window}</b></div><div><span>Delivery address</span><b>{order.address}</b></div>{order.items?.map(i=><p key={i.id}>{i.quantity} × {i.title}<span>{i.status} · {money(Number(i.price)*i.quantity)}</span></p>)}<div className="checkout-total"><b>Total</b><b>{money(order.total)}</b></div></div><button className="button button-dark full" onClick={onOrders}>Track order status <ArrowRight size={16}/></button></div>}
function OrdersPanel({orders,loading,error,onLogout,onRetry}) {return <div className="seller-panel"><div className="account-panel-top"><div className="eyebrow dark"><span className="eyebrow-line"/> YOUR ACCOUNT</div><button className="account-logout" onClick={onLogout}>Sign out</button></div><h2>Your order history.</h2>{loading?<p className="empty-text">Loading your orders…</p>:error?<div className="empty-text"><p>{error}</p><button className="button button-outline" onClick={onRetry}>Try again <ArrowRight size={16}/></button></div>:!orders.length?<p className="empty-text">No orders just yet. Your next training day is waiting.</p>:<div className="order-list">{orders.map(o=><div className="order-card" key={o.id}><div><b>Order #{o.id}</b><span>{new Date(o.created_at).toLocaleDateString()}</span></div><div><b>{money(o.total)}</b><span className="status-pill">{o.status}</span></div><div><span>Delivery window</span><b>{o.delivery_window}</b></div>{o.items?.map(i=><p key={i.id}>{i.quantity} × {i.title} <span>{i.status}</span></p>)}</div>)}</div>}</div>}
function SellerPanel({dashboard,products,orders,onSave,busy,onReload,onUpdateOrder,onLogout}) {
  const [showForm,setShowForm]=useState(false), [edit,setEdit]=useState(null)
  return <div className="seller-panel">
    <div className="account-panel-top"><div className="eyebrow dark"><span className="eyebrow-line"/> SELLER STUDIO</div><button className="account-logout" onClick={onLogout}>Sign out</button></div>
    <h2>Your business,<br/><em>in motion.</em></h2>
    <div className="stats-grid">{[['Revenue',money(dashboard?.revenue)],['Orders',dashboard?.orders || 0],['Units sold',dashboard?.units_sold || 0]].map(([label,value])=><div className="stat-card" key={label}><span>{label}</span><b>{value}</b></div>)}</div>
    <WeeklySalesChart data={dashboard?.weekly_sales || []}/>
    <div className="seller-section-head"><h3>Your products</h3><button className="button button-dark" onClick={()=>{setEdit(null);setShowForm(true)}}><Plus size={15}/> Add product</button></div>
    {showForm&&<ProductForm initial={edit} onCancel={()=>setShowForm(false)} onSave={async f=>{await onSave(f,edit?.id);setShowForm(false)}} busy={busy}/>}
    <div className="seller-list">{products.map(p=><div className="seller-product" key={p.id}><img src={p.image} /><div><b>{p.title}</b><span>{money(p.price)} ? {p.stock} in stock</span></div><button className="icon-btn" onClick={()=>{setEdit(p);setShowForm(true)}}>Edit</button></div>)}</div>
    <div className="seller-section-head"><h3>Recent orders</h3><button className="icon-btn" onClick={onReload}>Refresh</button></div>
    {!orders.length && <p className="empty-text">New customer orders will appear here.</p>}
    {orders.map(o=><div className="seller-order" key={o.id}>
      <span className="seller-order-name">{o.title} ? {o.quantity}<small>Order #{o.order}</small></span>
      <div className="seller-order-actions">
        {o.status === 'Processing' && <button className="accept-order-btn" onClick={()=>onUpdateOrder(o.id,'Accepted')}>Accept order</button>}
        <select aria-label={`Update ${o.title} status`} value={o.status} onChange={e=>onUpdateOrder(o.id,e.target.value)}>
          <option>Processing</option><option>Accepted</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option>
        </select>
      </div>
    </div>)}
  </div>
}
function WeeklySalesChart({data}) {const values=Array.from({length:7},(_,i)=>data[i]||{label:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],revenue:0});const max=Math.max(1,...values.map(x=>Number(x.revenue)||0));return <div className="sales-chart"><div className="sales-chart-head"><h3>Last 7 days</h3><span>DAILY SALES</span></div><svg viewBox="0 0 700 190" role="img" aria-label="Seven day sales chart">{[35,80,125].map(y=><line key={y} x1="25" x2="685" y1={y} y2={y} stroke="#e3e4dc" strokeDasharray="4 6"/>)}{values.map((item,i)=>{const height=Math.max(5,(Number(item.revenue)||0)/max*125);const x=51+i*95;return <g key={`${item.label}-${i}`}><rect x={x} y={145-height} width="42" height={height} rx="4" fill={i===6?'#a7bd50':'#cbd6a0'}/><text x={x+21} y="170" textAnchor="middle" fontSize="11" fill="#77796f">{item.label}</text></g>})}</svg></div>}
function ProductForm({initial,onCancel,onSave,busy}) {return <form className="product-form" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);onSave(Object.fromEntries(fd))}}><div className="form-grid">{[['title','Product name'],['brand','Brand'],['category','Category'],['sport','Sport'],['price','Price (₹)'],['stock','Stock'],['image','Image URL'],['weight','Weight']].map(([name,label])=><label key={name}>{label}<input name={name} defaultValue={initial?.[name] || ''} required={['title','price','stock'].includes(name)} /></label>)}</div><label>Description<textarea name="description" defaultValue={initial?.description || ''}/></label><label className="check-label"><input name="pro_range" type="checkbox" value="true" defaultChecked={initial?.pro_range}/> Pro Series</label><div className="form-actions"><button type="button" className="button button-outline" onClick={onCancel}>Cancel</button><button className="button button-dark" disabled={busy}>{busy?'Saving…':'Save product'}</button></div></form>}

export default App
