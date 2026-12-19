import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight, ArrowUpRight, BarChart3, Boxes,
  ChevronDown, CircleDollarSign, Clock3, FileSpreadsheet, LayoutDashboard,
  LogOut, Menu, Pencil, Plus, Printer, Search, Settings, ShoppingBag, ShoppingCart,
  TrendingUp, Users, Wallet, X,
} from 'lucide-react'
import { api, downloadFile } from './lib/api'

type User = { id: number; name: string; email: string; role: 'admin' | 'cashier' }
type OneDriveStatus = {
  configured: boolean
  connected: boolean
  account_name: string | null
  account_email: string | null
  workbook: { id: string; name: string } | null
  last_status: 'success' | 'failed' | 'conflict' | null
  last_message: string | null
  last_synced_at: string | null
}
type Product = {
  id: number; code: string; name: string; category: string; pattern: string | null;
  size: string | null; cost_price: string; sale_price: string; stock: number;
  stock_version: number; low_stock_threshold: number; photo_url?: string | null
}
type PaymentMethod = { id: number; name: string }
type PageKey = 'dashboard' | 'pos' | 'products' | 'stock' | 'excel' | 'transactions' | 'sales' | 'finance' | 'settings'
type Paginator<T> = { data: T[]; current_page: number; last_page: number; total: number }
type Sale = {
  id: number; receipt_number: string; total: string; amount_paid: string; change_amount: string; channel: string;
  payment_method_name: string; created_at: string; user?: { id: number; name: string };
  items?: { product_name: string; product_code: string; quantity: number; unit_price: string; line_total: string }[]
}

const STORE_NAME = 'Kenjeran Spezial'
const STORE_ADDRESS = 'Ruko Kencana Residence, Jl. Kalilom Lor Indah No.2, Surabaya'

const menu: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'pos', label: 'Kasir / POS', icon: ShoppingCart },
  { key: 'products', label: 'Produk', icon: ShoppingBag },
  { key: 'stock', label: 'Manajemen Stok', icon: Boxes },
  { key: 'excel', label: 'Integrasi Excel', icon: FileSpreadsheet },
  { key: 'transactions', label: 'Riwayat Transaksi', icon: Clock3 },
  { key: 'sales', label: 'Laporan Penjualan', icon: BarChart3 },
  { key: 'finance', label: 'Laporan Keuangan', icon: Wallet },
  { key: 'settings', label: 'Pengaturan', icon: Settings },
]

const money = (value: number | string) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value) || 0)
const displayDate = new Date().toLocaleDateString('id-ID', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
})

const today = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [active, setActive] = useState<PageKey>(() => (
    new URLSearchParams(window.location.search).has('onedrive') ? 'excel' : 'dashboard'
  ))
  const [checking, setChecking] = useState(true)
  const [mobileNav, setMobileNav] = useState(false)

  useEffect(() => {
    api<{ user: User | null }>('/auth/session')
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => setUser(null))
      .finally(() => setChecking(false))
  }, [])

  if (checking) return <div className="screen-center"><span className="spinner" />Memuat sesi...</div>
  if (!user) return <Login onLogin={setUser} />

  const currentPage = menu.find((item) => item.key === active)
  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' })
      setUser(null)
    } catch (reason) {
      window.alert(reason instanceof Error ? reason.message : 'Tidak dapat keluar dari akun.')
    }
  }

  return (
    <div className="app-shell">
      {mobileNav && <button className="nav-scrim" aria-label="Tutup menu" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><ShoppingBag size={20} /></div>
          <div><strong>{STORE_NAME}</strong><span>Fashion retail</span></div>
          <button className="icon-button mobile-close" onClick={() => setMobileNav(false)} aria-label="Tutup menu"><X size={19} /></button>
        </div>
        <div className="store-label">WORKSPACE</div>
        <div className="store-switch"><span className="store-avatar">K</span><span><b>{STORE_NAME}</b><small>Surabaya</small></span><ChevronDown size={15} /></div>
        <div className="store-label nav-label">MENU</div>
        <nav className="side-nav">
          {menu.map(({ key, label, icon: Icon }) => (
            <button key={key} className={`nav-item ${active === key ? 'nav-active' : ''}`} onClick={() => { setActive(key); setMobileNav(false) }}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {key === 'pos' && <span className="nav-shortcut">F2</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="connection"><span className="status-dot" />Database tersambung</div>
          <button className="profile" onClick={logout}>
            <span className="profile-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
            <span className="profile-copy"><b>{user.name}</b><small>{user.role === 'admin' ? 'Administrator' : 'Kasir'}</small></span>
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Buka menu"><Menu size={21} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><b>{currentPage?.label}</b></div>
          <div className="topbar-right">
            <span className="live-status"><span className="status-dot" />Sistem aktif</span>
            <span className="today-label">{displayDate}</span>
          </div>
        </header>
        <div className="page-content">
          {active === 'dashboard' && <Dashboard />}
          {active === 'pos' && <PosPage />}
          {active === 'products' && <ProductsPage isAdmin={user.role === 'admin'} />}
          {active === 'stock' && <StockPage isAdmin={user.role === 'admin'} />}
          {active === 'excel' && <ExcelPage isAdmin={user.role === 'admin'} />}
          {active === 'transactions' && <TransactionsPage />}
          {active === 'sales' && <ReportsPage mode="sales" />}
          {active === 'finance' && <ReportsPage mode="finance" />}
          {active === 'settings' && <SettingsPage isAdmin={user.role === 'admin'} />}
        </div>
      </main>
    </div>
  )
}

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api<{ user: User }>('/auth/login', {
        method: 'POST', body: JSON.stringify({ email, password }),
      })
      onLogin(result.user)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Login gagal.') }
    finally { setBusy(false) }
  }
  return (
    <div className="login-screen">
      <div className="login-art">
        <div className="login-art-brand"><span className="brand-mark"><ShoppingBag size={20} /></span><b>{STORE_NAME} POS</b></div>
        <div className="login-art-copy"><span className="eyebrow">RETAIL, MADE SIMPLE</span><h1>Kelola toko.<br /><em>Lebih leluasa.</em></h1><p>Satu ruang untuk transaksi, stok, dan insight bisnis fashion Anda.</p></div>
        <span className="login-art-note">POS & INVENTORY · FASHION RETAIL</span>
      </div>
      <form className="login-form" onSubmit={submit}>
        <div className="login-heading"><span className="eyebrow">SELAMAT DATANG KEMBALI</span><h2>Masuk ke akun Anda</h2><p>Gunakan email dan password yang terdaftar.</p></div>
        {error && <div className="alert alert-error">{error}</div>}
        <label>Email<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@tokomu.com" /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan password" /></label>
        <button className="button button-primary button-wide" disabled={busy}>{busy ? 'Memeriksa...' : 'Masuk'}</button>
        <p className="login-foot">Akses akun diberikan oleh administrator toko.</p>
      </form>
    </div>
  )
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function Dashboard() {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<any>('/dashboard').then(setData).catch((e) => setError(e.message)) }, [])
  if (error) return <PageError message={error} />
  if (!data) return <Loading />
  const max = Math.max(...(data.weekly_sales || []).map((day: any) => Number(day.total)), 1)
  return (
    <>
      <PageHeading eyebrow="RINGKASAN TOKO" title="Selamat pagi 👋" description="Berikut ringkasan aktivitas toko Anda hari ini." action={<button className="button button-outline" onClick={() => window.location.reload()}><ArrowLeftRight size={16} />Muat ulang</button>} />
      <div className="stats-grid">
        <StatCard label="Penjualan hari ini" value={money(data.today.sales_total)} icon={<CircleDollarSign />} detail="Total transaksi tercatat" color="lavender" />
        <StatCard label="Transaksi hari ini" value={data.today.transaction_count} icon={<ShoppingCart />} detail="Pesanan berhasil dibayar" color="peach" />
        <StatCard label="Produk tersedia" value={data.product_count} icon={<ShoppingBag />} detail="SKU aktif dalam katalog" color="mint" />
        <StatCard label="Stok menipis" value={data.low_stock_count} icon={<Boxes />} detail="Perlu segera diperiksa" color="rose" />
      </div>
      <div className="dashboard-grid">
        <section className="panel sales-panel">
          <div className="panel-heading"><div><h2>Tren penjualan</h2><p>Performa 7 hari terakhir</p></div><span className="badge badge-neutral">Minggu ini</span></div>
          <div className="chart-area">
            {(data.weekly_sales || []).map((day: any) => (
              <div className="chart-column" key={day.date}>
                <span className="chart-value">{Number(day.total) ? money(day.total).replace('Rp', '') : ''}</span>
                <div className="chart-track"><div className="chart-bar" style={{ height: `${Math.max(Number(day.total) / max * 100, 4)}%` }} /></div>
                <span className="chart-label">{new Date(`${day.date}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'short' })}</span>
              </div>
            ))}
            {!data.weekly_sales?.length && <div className="empty-chart">Belum ada data penjualan minggu ini.</div>}
          </div>
        </section>
        <section className="panel payment-panel">
          <div className="panel-heading"><div><h2>Ringkasan pemasukan</h2><p>Berdasarkan metode pembayaran hari ini</p></div></div>
          <div className="payment-list">
            {Object.entries(data.payment_totals || {}).map(([method, total]) => <div className="payment-row" key={method}><span><i className={`payment-dot dot-${method.toLowerCase().replace(/\s/g, '-')}`} />{method}</span><b>{money(total as number)}</b></div>)}
            {!Object.keys(data.payment_totals || {}).length && <Empty message="Belum ada pemasukan hari ini." />}
          </div>
          <div className="channel-summary">
            <div><span>Offline</span><b>{money(data.channel_totals?.offline || 0)}</b></div>
            <div><span>Online</span><b>{money(data.channel_totals?.online || 0)}</b></div>
          </div>
        </section>
      </div>
      <div className="notice-strip"><span className="notice-icon"><TrendingUp size={18} /></span><div><b>Stok adalah aset yang bergerak.</b><span>Gunakan menu Manajemen Stok untuk mencatat setiap barang masuk dan penyesuaian.</span></div><ArrowUpRight size={17} /></div>
    </>
  )
}

function StatCard({ label, value, icon, detail, color }: { label: string; value: React.ReactNode; icon: React.ReactNode; detail: string; color: string }) {
  return <div className="stat-card"><div className={`stat-icon ${color}`}>{icon}</div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><span className="stat-detail">{detail}</span></div>
}

function ProductsPage({ isAdmin }: { isAdmin: boolean }) {
  const [items, setItems] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    setLoading(true)
    api<Paginator<Product>>(`/products?per_page=20&page=${page}&search=${encodeURIComponent(search)}`)
      .then((response) => { setItems(response.data); setLastPage(response.last_page); setTotal(response.total) })
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false))
  }, [search, page])
  useEffect(() => { const timer = setTimeout(load, 250); return () => clearTimeout(timer) }, [load])
  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    if (editing) form.set('_method', 'PUT')
    try {
      await api(editing ? `/products/${editing.id}` : '/products', {
        method: 'POST',
        body: form,
      })
      setShowForm(false); setEditing(null); load()
    }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Produk gagal disimpan.') }
    finally { setBusy(false) }
  }
  const openCreate = () => { setEditing(null); setError(''); setShowForm(true) }
  const openEdit = (product: Product) => { setEditing(product); setError(''); setShowForm(true) }
  const remove = async (product: Product) => {
    if (!window.confirm(`Arsipkan produk ${product.name}?`)) return
    try { await api(`/products/${product.id}`, { method: 'DELETE' }); load() }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Produk gagal diarsipkan.') }
  }
  return <>
    <PageHeading eyebrow="KATALOG" title="Produk" description="Kelola katalog, motif, harga, dan ketersediaan produk." action={isAdmin ? <button className="button button-primary" onClick={openCreate}><Plus size={17} />Tambah produk</button> : undefined} />
    <section className="panel table-panel">
      <div className="table-toolbar"><div className="searchbox"><Search size={17} /><input placeholder="Cari nama atau kode barang..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></div><span className="result-count">{total} produk</span></div>
      {error && <InlineError message={error} />}
      <div className="table-scroll"><table><thead><tr><th>PRODUK</th><th>KODE</th><th>KATEGORI / MOTIF</th><th>HARGA JUAL</th><th>STOK</th>{isAdmin && <th />}</tr></thead>
        <tbody>{items.map((item) => <tr key={item.id}><td><div className="product-cell">{item.photo_url ? <img className="product-thumb-image" src={item.photo_url} alt={item.name} /> : <span className="product-thumb">{item.name.slice(0, 1).toUpperCase()}</span>}<span><b>{item.name}</b><small>{item.size || 'Ukuran bebas'}</small></span></div></td><td><span className="code-chip">{item.code}</span></td><td><b className="cell-main">{item.category}</b><small className="cell-sub">{item.pattern || '—'}</small></td><td className="price-cell">{money(item.sale_price)}</td><td><span className={`stock-pill ${item.stock <= item.low_stock_threshold ? 'stock-low' : 'stock-ok'}`}>{item.stock} unit</span></td>{isAdmin && <td><button className="text-button" onClick={() => openEdit(item)}><Pencil size={12} /> Edit</button><button className="text-button danger-text" onClick={() => remove(item)} disabled={item.stock > 0}>Arsipkan</button></td>}</tr>)}
        {!loading && items.length === 0 && <tr><td colSpan={isAdmin ? 6 : 5}><Empty message="Produk belum ditemukan." /></td></tr>}
        {loading && <tr><td colSpan={isAdmin ? 6 : 5}><Loading /></td></tr>}</tbody></table></div>
    </section>
    {!loading && <Pagination page={page} lastPage={lastPage} total={total} onChange={setPage} />}
    {showForm && <Modal key={editing?.id || 'new-product'} title={editing ? 'Edit produk' : 'Tambah produk'} onClose={() => { setShowForm(false); setEditing(null) }}><form className="form-grid" onSubmit={save}>
      <label>Kode barang<input name="code" inputMode="numeric" pattern="[0-9]+" required defaultValue={editing?.code || ''} placeholder="Contoh: 10001" /></label><label>Nama produk<input name="name" required defaultValue={editing?.name || ''} /></label>
      <label>Kategori<input name="category" required defaultValue={editing?.category || ''} placeholder="Contoh: Atasan" /></label><label>Motif<input name="pattern" defaultValue={editing?.pattern || ''} placeholder="Opsional" /></label>
      <label>Ukuran<input name="size" defaultValue={editing?.size || ''} placeholder="Opsional" /></label>{editing ? <div className="form-hint">Stok saat ini: {editing.stock} unit. Ubah melalui Manajemen Stok.</div> : <label>Stok awal<input name="stock" type="number" min="0" required defaultValue="0" /></label>}
      <label>Harga modal<input name="cost_price" type="number" min="0" required defaultValue={editing?.cost_price || ''} /></label><label>Harga jual<input name="sale_price" type="number" min="0" required defaultValue={editing?.sale_price || ''} /></label>
      <label>Batas stok menipis<input name="low_stock_threshold" type="number" min="0" defaultValue={editing?.low_stock_threshold ?? 2} /></label>
      <label className="form-full">Foto produk<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
      {editing?.photo_url && <div className="form-full product-photo-preview"><img src={editing.photo_url} alt={editing.name} /><span>Foto saat ini</span><label><input name="remove_photo" type="checkbox" value="1" /> Hapus foto saat disimpan</label></div>}
      {error && <div className="form-full"><InlineError message={error} /></div>}
      <div className="modal-actions form-full"><button type="button" className="button button-outline" onClick={() => { setShowForm(false); setEditing(null) }}>Batal</button><button className="button button-primary" disabled={busy}>{busy ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Simpan produk'}</button></div>
    </form></Modal>}
  </>
}

function PosPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [productCache, setProductCache] = useState<Record<number, Product>>({})
  const [payments, setPayments] = useState<PaymentMethod[]>([])
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<Record<number, number>>({})
  const [payment, setPayment] = useState('')
  const [amountPaid, setAmountPaid] = useState('')
  const [channel, setChannel] = useState<'offline' | 'online'>('offline')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<Sale | null>(null)
  const checkoutAttempt = useRef({ signature: '', key: '' })
  const load = useCallback(() => api<Paginator<Product>>(`/products?per_page=100&search=${encodeURIComponent(query)}`).then((data) => {
    setProducts(data.data)
    setProductCache((current) => ({ ...current, ...Object.fromEntries(data.data.map((product) => [product.id, product])) }))
  }), [query])
  useEffect(() => { load().catch((e) => setError(e.message)); api<{ data: PaymentMethod[] }>('/payment-methods').then((r) => { setPayments(r.data); if (r.data[0]) setPayment(String(r.data[0].id)) }).catch((e) => setError(e.message)) }, [load])
  const selected = useMemo(() => Object.keys(cart).map(Number).map((id) => productCache[id]).filter((product): product is Product => Boolean(product)), [productCache, cart])
  const total = selected.reduce((sum, product) => sum + Number(product.sale_price) * cart[product.id], 0)
  const isCash = ['cash', 'tunai'].includes(payments.find((method) => String(method.id) === payment)?.name.trim().toLowerCase() || '')
  useEffect(() => { setAmountPaid(total ? String(Math.ceil(total)) : '') }, [total])
  const updateQuantity = (product: Product, quantity: number) => {
    if (quantity > product.stock) { setError(`Stok ${product.name} hanya ${product.stock} unit.`); return }
    setError('')
    setCart((current) => { const next = { ...current }; if (quantity <= 0) delete next[product.id]; else next[product.id] = quantity; return next })
  }
  const checkout = async () => {
    const paid = isCash ? Number(amountPaid) : total
    if (paid < total) {
      setError('Nominal bayar kurang dari total transaksi.')
      return
    }

    setBusy(true); setError('')
    const signature = JSON.stringify({
      payment,
      channel,
      paid,
      items: selected.map((product) => [product.id, cart[product.id]]).sort((a, b) => Number(a[0]) - Number(b[0])),
    })
    if (checkoutAttempt.current.signature !== signature) {
      checkoutAttempt.current = { signature, key: crypto.randomUUID() }
    }
    try {
      const response = await api<{ data: Sale }>('/sales', {
        method: 'POST',
        body: JSON.stringify({
          idempotency_key: checkoutAttempt.current.key, payment_method_id: Number(payment), channel,
          amount_paid: paid,
          items: selected.map((product) => ({ product_id: product.id, quantity: cart[product.id] })),
        }),
      })
      setReceipt(response.data); setCart({}); checkoutAttempt.current = { signature: '', key: '' }; await load()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Transaksi gagal diproses.') }
    finally { setBusy(false) }
  }
  return <>
    <PageHeading eyebrow="TRANSAKSI BARU" title="Kasir / POS" description="Cari produk, masukkan ke keranjang, lalu selesaikan pembayaran." />
    <div className="pos-layout">
      <section className="panel pos-catalog">
        <div className="searchbox pos-search"><Search size={18} /><input autoFocus placeholder="Cari nama atau kode produk..." value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <div className="catalog-meta"><b>Katalog produk</b><span>{products.length} item</span></div>
        {error && <InlineError message={error} />}
        <div className="catalog-grid">{products.map((product) => <button key={product.id} className={`catalog-card ${product.stock === 0 || busy ? 'catalog-disabled' : ''}`} disabled={product.stock === 0 || busy} onClick={() => updateQuantity(product, (cart[product.id] || 0) + 1)}>
          {product.photo_url ? <img className="catalog-product-image" src={product.photo_url} alt={product.name} /> : <span className="catalog-image">{product.name.slice(0, 1).toUpperCase()}</span>}<span className="catalog-info"><b>{product.name}</b><small>{product.code} · {product.pattern || product.category}</small><strong>{money(product.sale_price)}</strong><em>{product.stock} tersedia</em></span>{cart[product.id] > 0 && <span className="cart-count">{cart[product.id]}</span>}
        </button>)}</div>
      </section>
      <section className="panel cart-panel">
        <div className="panel-heading"><div><h2>Keranjang</h2><p>{selected.length} jenis produk</p></div><span className="cart-heading-icon"><ShoppingCart size={18} /></span></div>
        <div className="cart-items">{selected.map((product) => <div className="cart-item" key={product.id}><div className="cart-product"><b>{product.name}</b><small>{money(product.sale_price)} / unit</small></div><div className="quantity-control"><button disabled={busy} onClick={() => updateQuantity(product, cart[product.id] - 1)} aria-label="Kurangi">−</button><span>{cart[product.id]}</span><button disabled={busy} onClick={() => updateQuantity(product, cart[product.id] + 1)} aria-label="Tambah">+</button></div><b className="cart-line-total">{money(Number(product.sale_price) * cart[product.id])}</b></div>)}
          {!selected.length && <div className="cart-empty"><span><ShoppingCart size={22} /></span><b>Keranjang masih kosong</b><small>Pilih produk dari katalog untuk memulai.</small></div>}
        </div>
        <div className="checkout-options"><div className="field-label">Saluran penjualan</div>        <div className="segmented"><button disabled={busy} className={channel === 'offline' ? 'segment-active' : ''} onClick={() => setChannel('offline')}>Offline</button><button disabled={busy} className={channel === 'online' ? 'segment-active' : ''} onClick={() => setChannel('online')}>Online</button></div>
          <label className="field-label payment-label">Metode pembayaran<select disabled={busy} value={payment} onChange={(event) => setPayment(event.target.value)}>{payments.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}</select></label>
          {isCash && <label className="field-label cash-amount-label">Nominal bayar<input type="number" min={Math.ceil(total)} step="1" value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} disabled={busy} /></label>}
        </div>
        <div className="cart-total"><span>Total pembayaran</span><b>{money(total)}</b></div>
        {isCash && <div className="cash-change"><span>Kembalian</span><b>{money(Math.max(Number(amountPaid) - total, 0))}</b></div>}
        {error && <InlineError message={error} />}
        <button className="button button-primary button-wide checkout-button" disabled={!selected.length || busy || !payment} onClick={checkout}>{busy ? 'Memproses transaksi...' : <>Bayar sekarang <span>{money(total)}</span></>}</button>
        <p className="secure-note"><span className="status-dot" />Stok divalidasi saat transaksi disimpan</p>
      </section>
    </div>
    {receipt && <Modal title="Transaksi berhasil" onClose={() => setReceipt(null)}><ReceiptContent sale={receipt} /><p className="receipt-print-tip">Gunakan ukuran kertas 58 mm dan margin tanpa batas saat mencetak atau menyimpan PDF.</p><div className="modal-actions"><button className="button button-outline" onClick={() => setReceipt(null)}>Tutup</button><button className="button button-primary" onClick={() => window.print()}><Printer size={16} />Cetak struk</button></div></Modal>}
  </>
}

function ReceiptContent({ sale }: { sale: Sale }) {
  return <div className="receipt" id="receipt">
    <header className="receipt-brand"><strong>{STORE_NAME}</strong><span>{STORE_ADDRESS}</span></header>
    <div className="receipt-meta">
      <div><span>No. transaksi</span><b>{sale.receipt_number}</b></div>
      <div><span>Tanggal</span><b>{new Date(sale.created_at).toLocaleString('id-ID')}</b></div>
      <div><span>Kasir</span><b>{sale.user?.name || 'Kasir'}</b></div>
    </div>
    <div className="receipt-items">{sale.items?.map((item, index) => <div className="receipt-line" key={`${item.product_code}-${index}`}>
      <strong>{item.product_name}</strong>
      <div><span>{item.quantity} x {money(item.unit_price)}</span><b>{money(item.line_total)}</b></div>
    </div>)}</div>
    <div className="receipt-summary">
      <div><span>Subtotal</span><b>{money(sale.total)}</b></div>
      <div className="receipt-grand-total"><span>Total</span><strong>{money(sale.total)}</strong></div>
      <div><span>Pembayaran ({sale.payment_method_name})</span><b>{sale.channel === 'offline' ? 'Offline' : 'Online'}</b></div>
      <div><span>Nominal bayar</span><b>{money(sale.amount_paid || sale.total)}</b></div>
      <div><span>Kembalian</span><b>{money(sale.change_amount || 0)}</b></div>
    </div>
    <footer className="receipt-thanks">Terima kasih telah berbelanja.</footer>
  </div>
}

function StockPage({ isAdmin }: { isAdmin: boolean }) {
  const [products, setProducts] = useState<Product[]>([])
  const [movements, setMovements] = useState<any[]>([])
  const [selected, setSelected] = useState<Product | null>(null)
  const [search, setSearch] = useState('')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const loadProducts = useCallback(() => {
    setLoading(true)
    return api<Paginator<Product>>(`/products?per_page=20&page=${page}&search=${encodeURIComponent(search)}&sort_by=stock&sort_direction=${sortDirection}`)
      .then((response) => {
        setProducts(response.data)
        setLastPage(response.last_page)
        setTotal(response.total)
      })
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false))
  }, [page, search, sortDirection])
  const loadMovements = useCallback(() => api<Paginator<any>>('/stock/movements?per_page=50')
    .then((response) => setMovements(response.data))
    .catch((reason) => setError(reason.message)), [])
  useEffect(() => {
    const timer = window.setTimeout(() => { void loadProducts() }, 250)
    return () => window.clearTimeout(timer)
  }, [loadProducts])
  useEffect(() => { void loadMovements() }, [loadMovements])
  const adjust = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selected) return
    const form = new FormData(event.currentTarget)
    const quantity = Number(form.get('quantity'))
    try {
      await api(`/products/${selected.id}/stock`, { method: 'POST', body: JSON.stringify({ quantity_delta: quantity, reason: form.get('reason'), expected_stock_version: selected.stock_version }) })
      setSelected(null); await Promise.all([loadProducts(), loadMovements()])
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Perubahan stok gagal.') }
  }
  return <>
    <PageHeading eyebrow="PERSEDIAAN" title="Manajemen stok" description="Pantau ketersediaan dan telusuri setiap perubahan stok." action={<button className="button button-outline" onClick={() => downloadFile('/reports/stock/export', 'laporan-stok.xlsx').catch((reason) => setError(reason.message))}><FileSpreadsheet size={16} />Ekspor XLSX</button>} />
    {error && <InlineError message={error} />}
    <section className="panel table-panel">
      <div className="panel-heading inset-heading"><div><h2>Posisi stok</h2><p>{total} produk aktif</p></div></div>
      <div className="table-toolbar stock-toolbar">
        <div className="searchbox"><Search size={17} /><input placeholder="Cari nama atau kode barang..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></div>
        <label className="stock-sort-control"><span>Urutkan stok</span><select value={sortDirection} onChange={(event) => { setSortDirection(event.target.value === 'asc' ? 'asc' : 'desc'); setPage(1) }}><option value="desc">Terbanyak ke tersedikit</option><option value="asc">Tersedikit ke terbanyak</option></select></label>
      </div>
      <div className="table-scroll"><table><thead><tr><th>PRODUK</th><th>KODE</th><th>STOK SAAT INI</th><th>BATAS MINIMUM</th>{isAdmin && <th>AKSI</th>}</tr></thead><tbody>
        {loading ? (
          <tr><td colSpan={isAdmin ? 5 : 4}><Loading /></td></tr>
        ) : products.map((product) => (
          <tr key={product.id}>
            <td><b className="cell-main">{product.name}</b><small className="cell-sub">{product.category} · {product.pattern || 'Tanpa motif'}</small></td>
            <td><span className="code-chip">{product.code}</span></td>
            <td><span className={`stock-pill ${product.stock <= product.low_stock_threshold ? 'stock-low' : 'stock-ok'}`}>{product.stock} unit</span></td>
            <td>{product.low_stock_threshold} unit</td>
            {isAdmin && <td><button className="button button-outline stock-action-button" onClick={() => setSelected(product)}><ArrowLeftRight size={14} />Atur stok</button></td>}
          </tr>
        ))}
        {!loading && products.length === 0 ? <tr><td colSpan={isAdmin ? 5 : 4}><Empty message={search ? 'Produk tidak ditemukan.' : 'Belum ada produk.'} /></td></tr> : null}
      </tbody></table></div>
    </section>
    {!loading && <Pagination page={page} lastPage={lastPage} total={total} onChange={setPage} />}
    <section className="panel table-panel movement-panel"><div className="panel-heading inset-heading"><div><h2>Riwayat pergerakan</h2><p>Jejak audit barang masuk dan keluar</p></div></div><div className="table-scroll"><table><thead><tr><th>WAKTU</th><th>PRODUK</th><th>JENIS</th><th>PERUBAHAN</th><th>ALASAN</th><th>SUMBER</th></tr></thead><tbody>
      {movements.map((movement) => <tr key={movement.id}><td>{new Date(movement.created_at).toLocaleString('id-ID')}</td><td><b className="cell-main">{movement.product?.name || 'Produk'}</b><small className="cell-sub">{movement.product?.code}</small></td><td>{movement.type}</td><td className={movement.quantity_delta > 0 ? 'positive' : 'negative'}>{movement.quantity_delta > 0 ? '+' : ''}{movement.quantity_delta}</td><td>{movement.reason}</td><td>{movement.source}</td></tr>)}
      {!movements.length && <tr><td colSpan={6}><Empty message="Belum ada riwayat stok." /></td></tr>}
    </tbody></table></div></section>
    {selected && <Modal title={`Perubahan stok · ${selected.name}`} onClose={() => setSelected(null)}><form className="form-grid" onSubmit={adjust}><div className="form-full stock-current">Stok saat ini <b>{selected.stock} unit</b></div><label>Jumlah perubahan<input name="quantity" type="number" required step="1" placeholder="Gunakan nilai minus untuk stok keluar" /></label><div className="form-hint">Positif untuk stok masuk, negatif untuk stok keluar.</div><label className="form-full">Alasan perubahan<input name="reason" required maxLength={255} placeholder="Contoh: restock supplier / barang rusak" /></label><div className="modal-actions form-full"><button type="button" className="button button-outline" onClick={() => setSelected(null)}>Batal</button><button className="button button-primary">Simpan perubahan</button></div></form></Modal>}
  </>
}

function ExcelPage({ isAdmin }: { isAdmin: boolean }) {
  const [status, setStatus] = useState<OneDriveStatus | null>(null)
  const [files, setFiles] = useState<{ id: string; name: string }[]>([])
  const [fileId, setFileId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const refresh = useCallback(async () => {
    try { setStatus(await api<OneDriveStatus>('/onedrive/status')) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Status OneDrive tidak dapat dimuat.') }
  }, [])
  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get('onedrive')
    if (result) {
      setMessage(result === 'connected' ? 'Akun Microsoft berhasil dihubungkan.' : 'Koneksi Microsoft belum selesai. Periksa konfigurasi dan coba lagi.')
      const url = new URL(window.location.href)
      url.searchParams.delete('onedrive')
      window.history.replaceState({}, '', url.toString())
    }
    void refresh()
    const timer = window.setInterval(refresh, 30000)
    return () => window.clearInterval(timer)
  }, [refresh])
  const connect = async () => {
    setBusy(true); setError(''); setMessage('')
    try {
      const result = await api<{ authorization_url: string }>('/onedrive/connect', { method: 'POST' })
      window.location.assign(result.authorization_url)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Koneksi OneDrive gagal dimulai.')
      setBusy(false)
    }
  }
  const loadFiles = async () => {
    setBusy(true); setError(''); setMessage('')
    try {
      const result = await api<{ data: { id: string; name: string }[] }>('/onedrive/files')
      setFiles(result.data)
      setFileId(status?.workbook?.id || result.data[0]?.id || '')
      if (!result.data.length) setMessage('Tidak ada file .xlsx di folder utama OneDrive. Unggah workbook terlebih dahulu.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Daftar workbook tidak dapat dimuat.')
    }
    finally { setBusy(false) }
  }
  const selectFile = async () => {
    if (!fileId) return
    setBusy(true); setError(''); setMessage('')
    try {
      await api('/onedrive/file', { method: 'POST', body: JSON.stringify({ drive_item_id: fileId }) })
      setMessage('Workbook utama berhasil dipilih.')
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Workbook tidak dapat dipilih.')
    }
    finally { setBusy(false) }
  }
  const syncNow = async () => {
    setBusy(true); setError(''); setMessage('')
    try {
      const result = await api<{ message: string }>('/onedrive/sync', { method: 'POST' })
      setMessage(result.message)
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sinkronisasi OneDrive gagal.')
      await refresh()
    }
    finally { setBusy(false) }
  }
  const disconnect = async () => {
    if (!window.confirm('Lepas koneksi OneDrive? File workbook tidak akan dihapus.')) return
    setBusy(true); setError(''); setMessage('')
    try {
      await api('/onedrive/disconnect', { method: 'POST' })
      setFiles([])
      setMessage('Koneksi OneDrive dilepas. Workbook di OneDrive tidak dihapus.')
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Koneksi OneDrive tidak dapat dilepas.')
    }
    finally { setBusy(false) }
  }
  const connected = Boolean(status?.connected)
  const hasWorkbook = Boolean(status?.workbook)
  const connectionLabel = !status
    ? 'Memeriksa koneksi'
    : !status.configured
      ? 'Konfigurasi server belum lengkap'
      : !connected
        ? 'OneDrive belum terhubung'
        : !hasWorkbook
          ? 'Pilih workbook'
          : 'OneDrive terhubung'
  const lastStatusLabel = status?.last_status === 'success' ? 'Berhasil'
    : status?.last_status === 'conflict' ? 'Konflik'
      : status?.last_status === 'failed' ? 'Gagal'
        : 'Belum ada'
  return <>
    <PageHeading eyebrow="KONEKSI STOK" title="Integrasi Excel" description="Sinkronkan stok POS langsung ke workbook Excel di OneDrive; komputer toko tidak perlu menyala." action={isAdmin && connected && hasWorkbook && <button className="button button-primary" onClick={syncNow} disabled={busy}><ArrowLeftRight size={16} />{busy ? 'Menyinkronkan...' : 'Sinkronkan sekarang'}</button>} />
    {error && <InlineError message={error} />}{message && <div className="alert alert-success">{message}</div>}
    <section className="excel-hero panel"><div className="excel-file-icon"><FileSpreadsheet size={27} /></div><div className="excel-file-copy"><span className="eyebrow">WORKBOOK UTAMA</span><h2>{status?.workbook?.name || 'Belum dipilih'}</h2><p>{status?.account_email ? `OneDrive · ${status.account_email}` : 'Akun pribadi Microsoft OneDrive'}</p></div><span className={`badge ${connected && hasWorkbook ? 'badge-success' : 'badge-warning'}`}><i className="status-dot" />{connectionLabel}</span></section>
    <div className="stats-grid sync-stats"><StatCard label="Koneksi OneDrive" value={connected ? 'Terhubung' : 'Belum terhubung'} icon={<FileSpreadsheet />} detail={status?.account_name || (status?.configured ? 'Akun Microsoft pribadi' : 'Isi variabel Microsoft Graph di Railway')} color={connected ? 'mint' : 'lavender'} /><StatCard label="Workbook terpilih" value={status?.workbook?.name || '—'} icon={<Boxes />} detail="File .xlsx pada OneDrive" color="peach" /><StatCard label="Status terakhir" value={lastStatusLabel} icon={<ArrowLeftRight />} detail={status?.last_message || 'Belum ada sinkronisasi'} color={status?.last_status === 'success' ? 'mint' : status?.last_status === 'conflict' ? 'peach' : 'lavender'} /><StatCard label="Sinkron berhasil" value={status?.last_synced_at ? new Date(status.last_synced_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—'} icon={<Clock3 />} detail={status?.last_synced_at ? new Date(status.last_synced_at).toLocaleString('id-ID') : 'Belum pernah tersinkron'} color="rose" /></div>
    <div className="dashboard-grid">
      <section className="panel sync-panel setup-panel"><div className="panel-heading"><div><h2>Koneksi Microsoft</h2><p>Kredensial dan token disimpan di backend Railway, bukan di tablet.</p></div></div><div className="sync-rules"><p>Status konfigurasi: <b>{status?.configured ? 'siap' : 'belum lengkap'}</b></p>{!connected && <button className="button button-primary" onClick={connect} disabled={busy || !isAdmin || !status?.configured}><ArrowUpRight size={16} />Hubungkan akun Microsoft</button>}{connected && <div className="excel-actions"><button className="button button-outline" onClick={loadFiles} disabled={busy || !isAdmin}><FileSpreadsheet size={15} />Pilih / ganti workbook</button><button className="button button-outline" onClick={disconnect} disabled={busy || !isAdmin}>Lepas koneksi</button></div>}{files.length > 0 && <div className="excel-actions"><label className="stock-sort-control"><span>File .xlsx di OneDrive</span><select value={fileId} onChange={(event) => setFileId(event.target.value)}>{files.map((file) => <option key={file.id} value={file.id}>{file.name}</option>)}</select></label><button className="button button-primary" onClick={selectFile} disabled={busy || !fileId}>Gunakan workbook</button></div>}{!status?.configured && <p>Atur <code>MICROSOFT_GRAPH_CLIENT_ID</code>, <code>MICROSOFT_GRAPH_CLIENT_SECRET</code>, <code>MICROSOFT_GRAPH_REDIRECT_URI</code>, dan <code>FRONTEND_URL</code> di environment Railway.</p>}{!isAdmin && <p>Aksi koneksi hanya tersedia untuk admin.</p>}</div></section>
      <section className="panel sync-panel"><div className="panel-heading"><div><h2>Kolom workbook</h2><p>Data stok, bukan transaksi keuangan</p></div></div><div className="column-tags">{['Kode Barang', 'Nama Produk', 'Kategori', 'Motif', 'Ukuran', 'Harga Modal', 'Harga Jual', 'Stok Awal', 'Barang Masuk', 'Barang Keluar', 'Stok Akhir', 'Tanggal Update'].map((col) => <span key={col}>{col}</span>)}</div></section>
      <section className="panel sync-panel"><div className="panel-heading"><div><h2>Aturan sinkronisasi</h2><p>Otomatis tiap 5 menit dan dapat dijalankan manual</p></div></div><ul className="sync-rules"><li>Unggah workbook .xlsx ke folder utama OneDrive, lalu pilih sebagai workbook utama di sini.</li><li>Naikkan kolom Barang Masuk/Keluar untuk mencatat pergerakan baru; jangan mengubah Stok Akhir secara langsung.</li><li>Kode barang harus cocok dengan POS. Perubahan data produk di Excel dan konflik eTag ditahan agar tidak menimpa perubahan.</li><li>Database POS tetap sumber utama; transaksi dan laporan keuangan tidak disimpan di workbook.</li><li>Jika terjadi konflik, status dan alasannya tampil di atas. Periksa workbook/riwayat POS lalu jalankan sinkronisasi lagi.</li></ul></section>
    </div>
  </>
}

function TransactionsPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  useEffect(() => { api<Paginator<Sale>>(`/sales?per_page=20&page=${page}`).then((data) => { setSales(data.data); setLastPage(data.last_page); setTotal(data.total) }).catch((e) => setError(e.message)) }, [page])
  return <><PageHeading eyebrow="AKTIVITAS" title="Riwayat transaksi" description="Pilih transaksi untuk melihat barang terjual dan mencetak ulang struk." />{error && <InlineError message={error} />}<section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>NOMOR TRANSAKSI</th><th>TANGGAL</th><th>SALURAN</th><th>PEMBAYARAN</th><th>TOTAL</th></tr></thead><tbody>{sales.map((sale) => <tr key={sale.id} className="clickable-row" onClick={() => setSelectedSale(sale)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedSale(sale) } }} tabIndex={0} role="button" aria-label={`Lihat transaksi ${sale.receipt_number}`}><td><span className="code-chip">{sale.receipt_number}</span></td><td>{new Date(sale.created_at).toLocaleString('id-ID')}</td><td><span className="badge badge-neutral">{sale.channel}</span></td><td>{sale.payment_method_name}</td><td className="price-cell">{money(sale.total)}</td></tr>)}{!sales.length && <tr><td colSpan={5}><Empty message="Belum ada transaksi." /></td></tr>}</tbody></table></div></section><Pagination page={page} lastPage={lastPage} total={total} onChange={setPage} />{selectedSale && <Modal title={`Detail transaksi · ${selectedSale.receipt_number}`} onClose={() => setSelectedSale(null)}><ReceiptContent sale={selectedSale} /><p className="receipt-print-tip">Gunakan ukuran kertas 58 mm dan margin tanpa batas saat mencetak atau menyimpan PDF.</p><div className="modal-actions"><button className="button button-outline" onClick={() => setSelectedSale(null)}>Tutup</button><button className="button button-primary" onClick={() => window.print()}><Printer size={16} />Cetak ulang struk</button></div></Modal>}</>
}

function ReportsPage({ mode }: { mode: 'sales' | 'finance' }) {
  const [from, setFrom] = useState(today())
  const [to, setTo] = useState(today())
  const [report, setReport] = useState<any>(null)
  const [error, setError] = useState('')
  const reportEndpoint = mode === 'finance' ? '/reports/financial' : '/reports/sales'
  const exportEndpoint = mode === 'finance' ? '/reports/financial/export' : '/reports/sales/export'
  const load = useCallback(() => api<any>(`${reportEndpoint}?from=${from}&to=${to}`).then(setReport).catch((e) => setError(e.message)), [from, to, reportEndpoint])
  useEffect(() => { load() }, [load])
  const applyPreset = (period: string) => {
    const end = new Date()
    const start = new Date(end)
    if (period === 'week') start.setDate(start.getDate() - 6)
    if (period === 'month') start.setDate(1)
    const asInputDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    setFrom(asInputDate(start))
    setTo(asInputDate(end))
  }
  const downloadXlsx = () => downloadFile(`${exportEndpoint}?from=${from}&to=${to}`, `laporan-${mode}-${from}-${to}.xlsx`).catch((reason) => setError(reason.message))
  return <>
    <PageHeading eyebrow="ANALITIK" title={mode === 'finance' ? 'Laporan keuangan' : 'Laporan penjualan'} description="Laporan dihitung dari transaksi database POS, terpisah dari workbook stok." action={<button className="button button-outline" onClick={() => window.print()}><Printer size={16} />Cetak / PDF</button>} />
    <section className="panel report-filter"><label>Dari tanggal<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label>Sampai tanggal<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label><label>Periode cepat<select defaultValue="" onChange={(event) => applyPreset(event.target.value)}><option value="" disabled>Pilih periode</option><option value="day">Harian</option><option value="week">Mingguan</option><option value="month">Bulanan</option></select></label><button className="button button-primary" onClick={load}>Terapkan filter</button><button className="button button-outline" onClick={downloadXlsx}><FileSpreadsheet size={16} />Ekspor XLSX</button></section>
    {error && <InlineError message={error} />}{report && (mode === 'sales' ? <>
      <div className="stats-grid report-stats"><StatCard label="Total penjualan" value={money(report.total_sales)} icon={<CircleDollarSign />} detail={`${from} — ${to}`} color="lavender" /><StatCard label="Jumlah transaksi" value={report.transaction_count} icon={<ShoppingCart />} detail="Pesanan berhasil dibayar" color="peach" /><StatCard label="Unit terjual" value={report.units_sold} icon={<ShoppingBag />} detail="Jumlah seluruh barang" color="mint" /><StatCard label="Rata-rata transaksi" value={money(report.average_transaction)} icon={<TrendingUp />} detail="Penjualan per transaksi" color="rose" /></div>
      <div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><h2>Penjualan per saluran</h2><p>Offline dan online</p></div></div><div className="payment-list">{report.by_channel.map((row: any) => <div className="payment-row" key={row.channel}><span>{row.channel === 'offline' ? 'Offline' : 'Online'}</span><b>{money(row.total)}</b></div>)}{!report.by_channel.length && <Empty message="Belum ada penjualan pada periode ini." />}</div></section><section className="panel"><div className="panel-heading"><div><h2>Produk terlaris</h2><p>Diurutkan berdasarkan jumlah barang terjual</p></div></div><div className="compact-list">{report.products_sold.slice(0, 10).map((row: any) => <div className="compact-row" key={row.product_code}><span><b>{row.product_name}</b><small>{row.product_code} · {row.quantity} unit</small></span><b>{money(row.revenue)}</b></div>)}{!report.products_sold.length && <Empty message="Belum ada produk terjual." />}</div></section></div>
    </> : <>
      <div className="stats-grid report-stats"><StatCard label="Total pemasukan" value={money(report.total_income)} icon={<CircleDollarSign />} detail={`${from} — ${to}`} color="lavender" /><StatCard label="Total modal terjual" value={money(report.total_cost)} icon={<Boxes />} detail="Modal dari snapshot transaksi" color="peach" /><StatCard label="Laba kotor" value={money(report.gross_profit)} icon={<TrendingUp />} detail="Sama dengan total pemasukan" color="mint" /><StatCard label="Laba bersih" value={money(report.net_profit)} icon={<Wallet />} detail="Pemasukan − modal barang" color="rose" /></div>
      <div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><h2>Pemasukan per metode</h2><p>Rekap keuangan berdasarkan pembayaran</p></div></div><div className="payment-list">{report.by_payment_method.map((row: any) => <div className="payment-row" key={row.payment_method_name}><span>{row.payment_method_name}</span><b>{money(row.total)}</b></div>)}{!report.by_payment_method.length && <Empty message="Belum ada pemasukan." />}</div><div className="channel-summary"><div><span>Offline</span><b>{money(report.by_channel.find((row: any) => row.channel === 'offline')?.total || 0)}</b></div><div><span>Online</span><b>{money(report.by_channel.find((row: any) => row.channel === 'online')?.total || 0)}</b></div></div></section><section className="panel"><div className="panel-heading"><div><h2>Rincian laba produk</h2><p>Laba bersih = pemasukan produk dikurangi modal barang</p></div></div><div className="compact-list">{report.products_sold.slice(0, 10).map((row: any) => <div className="compact-row" key={row.product_code}><span><b>{row.product_name} · {row.quantity} unit</b><small>Modal {money(row.cost)} · Kotor {money(row.gross_profit)}</small></span><b>Bersih {money(row.net_profit)}</b></div>)}{!report.products_sold.length && <Empty message="Belum ada produk terjual." />}</div></section></div>
      <section className="panel finance-note"><b>Catatan perhitungan</b><span>Laba kotor = total pemasukan. Laba bersih = laba kotor − modal barang. Biaya operasional lain belum dicatat dalam sistem.</span></section>
    </>)}
  </>
}

function SettingsPage({ isAdmin }: { isAdmin: boolean }) {
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [users, setUsers] = useState<{ id: number; name: string; email: string; role: string }[]>([])
  const [name, setName] = useState('')
  const [userError, setUserError] = useState('')
  const [error, setError] = useState('')
  const loadUsers = () => api<{ data: { id: number; name: string; email: string; role: string }[] }>('/users').then((response) => setUsers(response.data)).catch((e) => setUserError(e.message))
  const load = () => api<{ data: PaymentMethod[] }>('/payment-methods').then((response) => setMethods(response.data)).catch((e) => setError(e.message))
  useEffect(() => { load(); if (isAdmin) loadUsers() }, [isAdmin])
  const add = async (event: React.FormEvent) => { event.preventDefault(); try { await api('/payment-methods', { method: 'POST', body: JSON.stringify({ name }) }); setName(''); load() } catch (e) { setError(e instanceof Error ? e.message : 'Metode gagal ditambah.') } }
  const addUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setUserError('')
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries())
    try { await api('/users', { method: 'POST', body: JSON.stringify(payload) }); event.currentTarget.reset(); loadUsers() }
    catch (e) { setUserError(e instanceof Error ? e.message : 'Pengguna gagal ditambahkan.') }
  }
  return <>
    <PageHeading eyebrow="PREFERENSI TOKO" title="Pengaturan" description="Konfigurasi metode pembayaran dan akses pengguna." />
    {error && <InlineError message={error} />}
    <div className="settings-grid">
      <section className="panel settings-panel">
        <div className="panel-heading"><div><h2>Metode pembayaran</h2><p>Metode pembayaran berbeda dari channel penjualan.</p></div></div>
        <div className="settings-methods">{methods.map((method) => <div className="method-chip" key={method.id}><Wallet size={17} /><span>{method.name}</span><span className="badge badge-success">Aktif</span></div>)}</div>
        {isAdmin && <form className="add-method" onSubmit={add}><input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Tambah metode pembayaran" /><button className="button button-primary"><Plus size={16} />Tambah</button></form>}
      </section>
      <section className="panel settings-panel">
        <div className="panel-heading"><div><h2>Pengguna</h2><p>Kelola akun admin dan kasir.</p></div></div>
        {isAdmin ? <>
          {userError && <InlineError message={userError} />}
          <div className="users-list">{users.map((item) => <div className="user-list-row" key={item.id}><span className="profile-avatar">{item.name.slice(0, 1).toUpperCase()}</span><span><b>{item.name}</b><small>{item.email}</small></span><span className="badge badge-neutral">{item.role}</span></div>)}</div>
          <form className="settings-user-form" onSubmit={addUser}>
            <label>Nama<input name="name" required maxLength={255} /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Password<input name="password" type="password" required minLength={12} autoComplete="new-password" /></label>
            <label>Role<select name="role" defaultValue="cashier"><option value="cashier">Kasir</option><option value="admin">Admin</option></select></label>
            <button className="button button-primary"><Plus size={16} />Buat akun</button>
          </form>
        </> : <>
          <div className="role-row"><span className="role-mark">A</span><span><b>Admin</b><small>Kelola produk, stok, laporan, dan pengaturan.</small></span></div>
          <div className="role-row"><span className="role-mark role-cashier">K</span><span><b>Kasir</b><small>Akses POS, riwayat transaksi, dan katalog.</small></span></div>
        </>}
      </section>
    </div>
  </>
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  useEffect(() => { const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [onClose])
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal"><div className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Tutup"><X size={19} /></button></div><div className="modal-body">{children}</div></section></div>
}

function Loading() { return <div className="loading"><span className="spinner" />Memuat data...</div> }
function Pagination({ page, lastPage, total, onChange }: { page: number; lastPage: number; total: number; onChange: (page: number) => void }) {
  if (lastPage <= 1) return null
  return <div className="pagination"><span>{total} data · Halaman {page} dari {lastPage}</span><div><button className="button button-outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Sebelumnya</button><button className="button button-outline" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>Berikutnya</button></div></div>
}
function Empty({ message }: { message: string }) { return <div className="empty-state"><span>{message}</span></div> }
function InlineError({ message }: { message: string }) { return <div className="alert alert-error inline-error">{message}</div> }
function PageError({ message }: { message: string }) { return <div className="page-error"><PageHeading eyebrow="TERJADI KENDALA" title="Data belum dapat dimuat" description="Pastikan backend dan database aktif, lalu coba muat ulang." /><InlineError message={message} /></div> }

export default App
