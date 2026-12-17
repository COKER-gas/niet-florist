
import React, { useEffect, useMemo, useState } from 'react'
import {
  Flower2, Search, ShoppingBag, Menu, ArrowUpRight,
  MessageCircle, Plus, Minus, X, Heart, LogOut,
  RefreshCw, Package, Upload
} from 'lucide-react'
import {
  account, tablesDB, DATABASE_ID, ADMIN_USER_ID, ID
} from './lib/appwrite'

const WA = '6287821201690'
const TABLE_ID = '6b23e6100025fb240297'

const sampleProducts = [
  {name:'Citrus Bloom',size:'M',price:110000,tag:'Best seller',color:'sun'},
  {name:'Lazy Charm',size:'M',price:135000,tag:'Soft & sweet',color:'pink'},
  {name:'Black Ace',size:'M',price:90000,tag:'Minimalist',color:'dark'},
  {name:'Queen’s Gambit',size:'M',price:100000,tag:'Classic',color:'cream'},
  {name:'Cloud Nine',size:'M',price:350000,tag:'Statement',color:'blue'},
  {name:'Sasha',size:'L',price:250000,tag:'Loved',color:'rose'}
]

const money = n =>
  new Intl.NumberFormat('id-ID',{
    style:'currency',
    currency:'IDR',
    maximumFractionDigits:0
  }).format(Number(n)||0)

// Membaca CSV dengan delimiter koma atau titik koma
function parseCSV(text) {
  const firstLine = text.split(/\r?\n/).find(line => line.trim()) || ''
  const commas = (firstLine.match(/,/g) || []).length
  const semicolons = (firstLine.match(/;/g) || []).length
  const delimiter = semicolons > commas ? ';' : ','

  const rows = []
  let row = []
  let field = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]

    if (char === '"' && quoted && text[i + 1] === '"') {
      field += '"'
      i++
    } else if (char === '"') {
      quoted = !quoted
    } else if (char === delimiter && !quoted) {
      row.push(field)
      field = ''
    } else if (char === '\n' && !quoted) {
      row.push(field)
      if (row.some(value => value.trim())) rows.push(row)
      row = []
      field = ''
    } else if (char !== '\r') {
      field += char
    }
  }

  row.push(field)
  if (row.some(value => value.trim())) rows.push(row)
  if (!rows.length) return []

  const headers = rows.shift().map(header =>
    header.trim().replace(/^\uFEFF/, '').toLowerCase()
  )

  return rows.map(values =>
    Object.fromEntries(
      headers.map((header, index) => [header, (values[index] ?? '').trim()])
    )
  )
}

function parsePrice(value) {
  const cleaned = String(value ?? '').trim().replace(/[^\d-]/g, '')
  return cleaned ? Number(cleaned) : NaN
}

function BouquetArt({tone='pink'}) {
  return (
    <div className={`bouquet-art ${tone}`} aria-label="Ilustrasi rangkaian bunga">
      <div className="wrap-paper"></div>
      <div className="stems"></div>
      {Array.from({length:7},(_,i)=>(
        <span key={i} className={`bloom bloom-${i+1}`}>
          <i/><b/><em/>
        </span>
      ))}
      <span className="ribbon"></span>
    </div>
  )
}

function LoginPanel({onLogin,onClose}) {
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onLogin(email,password)
    } catch(err) {
      setError(err?.message || 'Login gagal. Periksa email dan password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="overlay">
      <div className="admin-modal login-modal">
        <button className="close-modal" onClick={onClose}><X/></button>
        <Flower2 size={30}/>
        <h2>Admin Niet Florist</h2>
        <p>Masuk untuk mengelola katalog toko.</p>
        <form onSubmit={submit} className="login-form">
          <input
            type="email"
            required
            placeholder="Email admin"
            value={email}
            onChange={e=>setEmail(e.target.value)}
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={e=>setPassword(e.target.value)}
          />
          <button className="primary-btn full" disabled={busy}>
            {busy?'Memeriksa...':'Login admin'}
            <ArrowUpRight size={16}/>
          </button>
        </form>
        {error && <p className="error-text">{error}</p>}
      </div>
    </div>
  )
}

function AdminPanel({user,onLogout,onClose}) {
  const [rows,setRows] = useState([])
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [importing,setImporting] = useState(false)
  const [importMessage,setImportMessage] = useState('')
  const [progress,setProgress] = useState(0)

  async function load() {
    setBusy(true)
    setError('')
    try {
      const result = await tablesDB.listRows({
        databaseId:DATABASE_ID,
        tableId:TABLE_ID
      })
      setRows(result.rows || [])
    } catch(e) {
      setError(e?.message || 'Tidak bisa membaca tabel Produk.')
    } finally {
      setBusy(false)
    }
  }

  async function handleImport(e) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setImportMessage('Pilih file dengan format CSV.')
      e.target.value = ''
      return
    }

    const confirmed = window.confirm(
      'Import produk dari file ini? Pastikan file belum pernah diimport agar tidak terjadi duplikat.'
    )

    if (!confirmed) {
      e.target.value = ''
      return
    }

    setImporting(true)
    setProgress(0)
    setImportMessage('Membaca file CSV...')
    setError('')

    try {
      const text = await file.text()
      const records = parseCSV(text)

      if (!records.length) {
        throw new Error('File CSV kosong atau format tidak terbaca.')
      }

      const headers = Object.keys(records[0])
      if (!headers.includes('nama') || !headers.includes('harga')) {
        throw new Error(
          `Header wajib "nama" dan "harga" tidak ditemukan. Header terbaca: ${headers.join(', ')}`
        )
      }

      let success = 0
      const failed = []
      const skipped = []

      // Cek nama yang sudah ada agar import ulang tidak membuat duplikat.
      const existingResult = await tablesDB.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLE_ID,
        queries: []
      })
      const existingNames = new Set(
        (existingResult.rows || []).map(row =>
          String(row.nama || '').trim().toLowerCase()
        )
      )

      for (let i = 0; i < records.length; i++) {
        const r = records[i]
        const nama = String(r.nama || '').trim()
        const harga = parsePrice(r.harga)

        if (!nama || !Number.isFinite(harga)) {
          failed.push(`Baris ${i + 2}: nama atau harga tidak valid`)
          setProgress(Math.round(((i + 1) / records.length) * 100))
          continue
        }

        if (existingNames.has(nama.toLowerCase())) {
          skipped.push(`Baris ${i + 2}: ${nama} (sudah ada)`)
          setProgress(Math.round(((i + 1) / records.length) * 100))
          continue
        }

        const data = {
          nama,
          harga: Math.round(harga),
          deskripsi: String(r.deskripsi || ''),
          stok: Math.max(0, parseInt(r.stok, 10) || 0),
          kategori: String(r.kategori || 'Artificial Flowers'),
          foto: String(r.foto || ''),
          aktif: ['true', '1', 'yes', 'ya', 'aktif'].includes(
            String(r.aktif || '').trim().toLowerCase()
          ),
          ukuran: String(r.ukuran || '-')
        }

        try {
          await tablesDB.createRow({
            databaseId: DATABASE_ID,
            tableId: TABLE_ID,
            rowId: ID.unique(),
            data
          })
          success++
          existingNames.add(nama.toLowerCase())
        } catch (err) {
          failed.push(
            `Baris ${i + 2} (${nama}): ${err?.message || 'Error tidak diketahui'}`
          )
        }

        setProgress(Math.round(((i + 1) / records.length) * 100))
        setImportMessage(
          `Memproses ${i + 1} dari ${records.length} produk... Berhasil: ${success}, gagal: ${failed.length}`
        )
      }

      await load()

      let message =
        `Selesai! ${success} produk berhasil diimport. ${skipped.length} duplikat dilewati. ${failed.length} baris gagal.`

      if (skipped.length) {
        message += '\n\nDuplikat yang dilewati (maks. 8):\n' + skipped.slice(0, 8).join('\n')
      }

      if (failed.length) {
        message += '\n\nDetail 8 kegagalan pertama:\n' + failed.slice(0, 8).join('\n')
      }

      setImportMessage(message)
    } catch (err) {
      setImportMessage(
        'Import gagal: ' + (err?.message || 'Periksa file CSV.')
      )
    } finally {
      setImporting(false)
      e.target.value = ''
    }
  }

  useEffect(()=>{
    load()
  },[])

  return (
    <div className="overlay">
      <section className="admin-drawer">
        <div className="drawer-head">
          <div>
            <p className="eyebrow">NIET FLORIST · CMS</p>
            <h2>Dashboard Admin</h2>
            <small>Login sebagai {user.name||user.email}</small>
          </div>
          <button className="icon-btn" onClick={onClose}><X/></button>
        </div>

        <div className="admin-toolbar">
          <button className="add-btn" onClick={load} disabled={busy||importing}>
            <RefreshCw size={15}/> Refresh produk
          </button>

          <label
            className="add-btn"
            style={{cursor:importing?'not-allowed':'pointer'}}
          >
            <Upload size={15}/>
            {importing?'Mengimport...':'Import CSV'}
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleImport}
              disabled={importing}
              style={{display:'none'}}
            />
          </label>

          <button className="admin-logout" onClick={onLogout}>
            <LogOut size={15}/> Keluar
          </button>
        </div>

        {importMessage && (
          <div className="admin-hint">
            {importMessage}
            {importing && (
              <div style={{
                height:7,
                background:'#e8ddd7',
                borderRadius:10,
                marginTop:10,
                overflow:'hidden'
              }}>
                <div style={{
                  width:`${progress}%`,
                  height:'100%',
                  background:'#aa8176',
                  transition:'width .2s'
                }}/>
              </div>
            )}
          </div>
        )}

        <div className="admin-stat">
          <Package/>
          <div>
            <b>{rows.length}</b>
            <small>Baris produk ditemukan</small>
          </div>
        </div>

        {busy ? (
          <p className="empty">Memuat produk...</p>
        ) : error ? (
          <p className="error-text">{error}</p>
        ) : rows.length===0 ? (
          <p className="empty">Belum ada produk di tabel Produk.</p>
        ) : (
          <div className="admin-product-list">
            {rows.map(r=>(
              <div className="admin-product-row" key={r.$id}>
                <div>
                  <b>{r.nama}</b>
                  <small>
                    {r.kategori||'Tanpa kategori'} ·
                    Size {r.ukuran||'-'} ·
                    Stok {r.stok??0}
                  </small>
                </div>
                <strong>{money(r.harga)}</strong>
                <span className={r.aktif?'status-on':'status-off'}>
                  {r.aktif?'Aktif':'Nonaktif'}
                </span>
              </div>
            ))}
          </div>
        )}

        <p className="admin-hint">
          Import katalog menggunakan file CSV. Produk akan tersimpan
          langsung ke database Niet Florist. Jangan import file yang sama
          berulang kali karena akan membuat produk duplikat.
        </p>
      </section>
    </div>
  )
}

function App() {
  const [query,setQuery] = useState('')
  const [category,setCategory] = useState('Semua')
  const [cart,setCart] = useState([])
  const [showCart,setShowCart] = useState(false)
  const [menu,setMenu] = useState(false)
  const [adminMode,setAdminMode] = useState('closed')
  const [adminUser,setAdminUser] = useState(null)
  const [products,setProducts] = useState(sampleProducts)

  const count = cart.reduce((a,b)=>a+b.qty,0)
  const total = cart.reduce((a,b)=>a+b.price*b.qty,0)

  useEffect(()=>{
    (async()=>{
      try {
        const result = await tablesDB.listRows({
          databaseId:DATABASE_ID,
          tableId:TABLE_ID,
          queries:[]
        })
        const active = (result.rows||[])
          .filter(r=>r.aktif)
          .map(r=>({
            name:r.nama,
            size:r.ukuran||'-',
            price:r.harga,
            tag:'Niet Florist',
            color:'pink'
          }))
        if (active.length) setProducts(active)
      } catch(e) {
        console.info('Catalog uses preview products until table read permissions are configured.',e.message)
      }
    })()
  },[])

  const filtered = useMemo(
    ()=>products.filter(p=>
      (category==='Semua'||String(p.size || '-').toUpperCase()===category) &&
      String(p.nama || p.name || '').toLowerCase().includes(query.toLowerCase())
    ),
    [query,category,products]
  )

  const add = p => setCart(old=>{
    const found = old.find(x=>x.name===p.name)
    return found
      ? old.map(x=>x.name===p.name?{...x,qty:x.qty+1}:x)
      : [...old,{...p,qty:1}]
  })

  async function login(email,password) {
    await account.createEmailPasswordSession({email,password})
    const user = await account.get()

    if (user.$id!==ADMIN_USER_ID) {
      await account.deleteSession({sessionId:'current'})
      throw new Error('Akun ini bukan admin Niet Florist.')
    }

    setAdminUser(user)
    setAdminMode('dashboard')
  }

  async function logout() {
    try {
      await account.deleteSession({sessionId:'current'})
    } finally {
      setAdminUser(null)
      setAdminMode('closed')
    }
  }

  const waOrder = ()=>{
    const lines = cart.map(x=>
      `${x.name} (${x.size}) x${x.qty} — ${money(x.price*x.qty)}`
    ).join('\n')

    window.open(
      `https://wa.me/${WA}?text=${encodeURIComponent(
        'Halo Niet Florist, saya ingin memesan:\n'+
        lines+'\nTotal: '+money(total)
      )}`,
      '_blank'
    )
  }

  return (
    <div className="site">
      <div className="announcement">
        A little flower, a lot of meaning <span>✿</span>
        Made with love since 2023
      </div>

      <header className="header">
        <button
          className="icon-btn mobile-menu"
          onClick={()=>setMenu(!menu)}
          aria-label="Menu"
        >
          <Menu/>
        </button>

        <a className="brand" href="#">
          <span className="brand-mark"><Flower2 size={23}/></span>
          <span>niet florist<small>FLOWERS WITH A STORY</small></span>
        </a>

        <nav className={menu?'nav open':'nav'}>
          <a href="#home" onClick={()=>setMenu(false)}>Beranda</a>
          <a href="#shop" onClick={()=>setMenu(false)}>Katalog</a>
          <a href="#story" onClick={()=>setMenu(false)}>Cerita Kami</a>
          <a href="#contact" onClick={()=>setMenu(false)}>Kontak</a>
        </nav>

        <div className="header-actions">
          <button
            className="icon-btn"
            onClick={()=>setShowCart(true)}
            aria-label="Keranjang"
          >
            <ShoppingBag/>
            <span className="count">{count}</span>
          </button>
          <button
            className="admin-link"
            onClick={()=>setAdminMode(adminUser?'dashboard':'login')}
          >
            Admin ↗
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <p className="eyebrow">THE ART OF GIVING FLOWERS</p>
            <h1>Flowers that<br/><i>say it all.</i></h1>
            <p className="hero-text">
              Setiap rangkaian punya cerita. Temukan bunga yang tepat
              untuk menyampaikan rasa yang sulit diucapkan.
            </p>
            <a className="primary-btn" href="#shop">
              Jelajahi koleksi <ArrowUpRight size={17}/>
            </a>
            <div className="hero-note">
              <span>✳</span> Thoughtfully arranged, just for you.
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-orbit"></div>
            <div className="hero-card">
              <BouquetArt tone="rose"/>
              <span className="vertical-note">
                HANDMADE WITH LOVE · NIET FLORIST ·
              </span>
            </div>
            <div className="floating-stamp">BLOOM<br/>YOUR<br/>DAY ✿</div>
            <div className="hero-index">01 <span>/</span> 03</div>
          </div>
        </section>

        <section className="intro-strip">
          <span>✿ FRESH & ARTIFICIAL FLOWERS</span>
          <span>✿ CUSTOM BOUQUET</span>
          <span>✿ MADE WITH HEART</span>
        </section>

        <section className="shop section" id="shop">
          <div className="section-head">
            <div>
              <p className="eyebrow">FIND YOUR FLOWER</p>
              <h2>A bouquet for<br/><i>every feeling.</i></h2>
            </div>
            <p className="section-desc">
              Dari kejutan kecil sampai momen yang tak terlupakan,
              pilih rangkaian yang paling mewakili ceritamu.
            </p>
          </div>

          <div className="shop-tools">
            <div className="filters">
              {['Semua','S','M','L','XL'].map(c=>(
                <button
                  key={c}
                  className={category===c?'filter active':'filter'}
                  onClick={()=>setCategory(c)}
                >
                  {c==='Semua'?'Semua ukuran':c}
                </button>
              ))}
            </div>

            <label className="search">
              <Search size={17}/>
              <input
                value={query}
                onChange={e=>setQuery(e.target.value)}
                placeholder="Cari rangkaian..."
              />
            </label>
          </div>

          <div className="product-grid">
            {filtered.map(p=>(
              <article className="product" key={p.name}>
                <div className="product-image">
                  <BouquetArt tone={p.color}/>
                  <button className="heart" aria-label="Favorit">
                    <Heart size={17}/>
                  </button>
                  {p.tag&&<span className="product-tag">{p.tag}</span>}
                </div>
                <div className="product-meta">
                  <div>
                    <h3>{p.name}</h3>
                    <p>Artificial bouquet · Size {p.size}</p>
                  </div>
                  <strong>{money(p.price)}</strong>
                </div>
                <button className="add-btn" onClick={()=>add(p)}>
                  <Plus size={16}/> Tambah ke keranjang
                </button>
              </article>
            ))}
          </div>

          <p className="catalog-note">
            Katalog terhubung ke database Niet Florist.
            Produk aktif akan tampil otomatis.
          </p>
        </section>

        <section className="story" id="story">
          <div className="story-art">
            <BouquetArt tone="cream"/>
            <span className="story-seal">SINCE<br/>2023</span>
          </div>
          <div className="story-copy">
            <p className="eyebrow">A LITTLE STORY ABOUT US</p>
            <h2>More than flowers,<br/><i>it's a feeling.</i></h2>
            <p>
              Berawal dari kecintaan pada seni merangkai bunga,
              Niet Florist hadir untuk membantu setiap orang
              menyampaikan perasaan melalui rangkaian yang dibuat
              dengan sepenuh hati.
            </p>
            <p>
              Setiap detail dipilih dengan cermat, karena kami percaya
              hadiah sederhana bisa menjadi kenangan yang istimewa.
            </p>
            <a href="#contact" className="text-link">
              Kenali Niet Florist <ArrowUpRight size={16}/>
            </a>
          </div>
        </section>

        <section className="custom" id="contact">
          <p className="eyebrow">MADE JUST FOR YOU</p>
          <h2>Have something<br/><i>special in mind?</i></h2>
          <p>
            Ceritakan bunga impianmu. Kami bantu wujudkan
            rangkaian yang personal dan berkesan.
          </p>
          <a
            className="light-btn"
            href={`https://wa.me/${WA}?text=${encodeURIComponent('Halo Niet Florist, saya ingin konsultasi custom bouquet.')}`}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={17}/> Konsultasi via WhatsApp
          </a>
          <span className="custom-flower">✿</span>
        </section>
      </main>

      <footer>
        <a className="brand footer-brand" href="#">
          <span className="brand-mark"><Flower2/></span>
          <span>niet florist<small>FLOWERS WITH A STORY</small></span>
        </a>
        <p>Small things, beautiful meanings.</p>
        <a href={`https://wa.me/${WA}`} target="_blank" rel="noreferrer">
          <MessageCircle size={16}/> +62 878-2120-1690
        </a>
        <span className="copyright">© 2026 Niet Florist</span>
      </footer>

      {showCart&&(
        <div className="overlay" onClick={()=>setShowCart(false)}>
          <aside className="drawer" onClick={e=>e.stopPropagation()}>
            <div className="drawer-head">
              <h2>Keranjang</h2>
              <button className="icon-btn" onClick={()=>setShowCart(false)}>
                <X/>
              </button>
            </div>

            {cart.length===0 ? (
              <p className="empty">Keranjangmu masih kosong.</p>
            ) : (
              <>
                {cart.map(p=>(
                  <div className="cart-row" key={p.name}>
                    <div>
                      <b>{p.name}</b>
                      <small>Size {p.size} · {money(p.price)}</small>
                    </div>
                    <div className="qty">
                      <button onClick={()=>setCart(old=>
                        old.map(x=>x.name===p.name
                          ?{...x,qty:Math.max(0,x.qty-1)}
                          :x
                        ).filter(x=>x.qty>0)
                      )}>
                        <Minus size={14}/>
                      </button>
                      {p.qty}
                      <button onClick={()=>add(p)}><Plus size={14}/></button>
                    </div>
                  </div>
                ))}
                <div className="cart-total">
                  <span>Total</span>
                  <b>{money(total)}</b>
                </div>
                <button className="primary-btn full" onClick={waOrder}>
                  Pesan melalui WhatsApp <ArrowUpRight size={17}/>
                </button>
              </>
            )}
          </aside>
        </div>
      )}

      {adminMode==='login'&&(
        <LoginPanel
          onLogin={login}
          onClose={()=>setAdminMode('closed')}
        />
      )}

      {adminMode==='dashboard'&&adminUser&&(
        <AdminPanel
          user={adminUser}
          onLogout={logout}
          onClose={()=>setAdminMode('closed')}
        />
      )}
    </div>
  )
}

export default App
