import React, { useMemo, useState } from 'react'
import { Flower2, Search, ShoppingBag, Menu, ArrowUpRight, Instagram, MessageCircle, Plus, Minus, X, Heart } from 'lucide-react'

const WA = '6287821201690'
const products = [
  {name:'Citrus Bloom', size:'M', price:110000, tag:'Best seller', color:'sun'},
  {name:'Lazy Charm', size:'M', price:135000, tag:'Soft & sweet', color:'pink'},
  {name:'Black Ace', size:'M', price:90000, tag:'Minimalist', color:'dark'},
  {name:'Queen’s Gambit', size:'M', price:100000, tag:'Classic', color:'cream'},
  {name:'Cloud Nine', size:'M', price:350000, tag:'Statement', color:'blue'},
  {name:'Sasha', size:'L', price:250000, tag:'Loved', color:'rose'},
]
const money = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n)
function BouquetArt({tone='pink'}) {
  return <div className={`bouquet-art ${tone}`} aria-label="Ilustrasi rangkaian bunga">
    <div className="wrap-paper"></div><div className="stems"></div>
    {Array.from({length:7},(_,i)=><span key={i} className={`bloom bloom-${i+1}`}><i/><b/><em/></span>)}
    <span className="ribbon"></span>
  </div>
}
function App(){
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('Semua')
  const [cart,setCart]=useState([])
  const [showCart,setShowCart]=useState(false)
  const [menu,setMenu]=useState(false)
  const [admin,setAdmin]=useState(false)
  const [adminOpen,setAdminOpen]=useState(false)
  const filtered=useMemo(()=>products.filter(p=>(category==='Semua'||p.size===category)&&p.name.toLowerCase().includes(query.toLowerCase())),[query,category])
  const count=cart.reduce((a,b)=>a+b.qty,0)
  const total=cart.reduce((a,b)=>a+b.price*b.qty,0)
  const add=p=>setCart(old=>{const found=old.find(x=>x.name===p.name);return found?old.map(x=>x.name===p.name?{...x,qty:x.qty+1}:x):[...old,{...p,qty:1}]})
  const waOrder=()=>{const lines=cart.map(x=>`${x.name} (${x.size}) x${x.qty} — ${money(x.price*x.qty)}`).join('%0A');window.open(`https://wa.me/${WA}?text=${encodeURIComponent('Halo Niet Florist, saya ingin memesan:%0A'+decodeURIComponent(lines)+'%0ATotal: '+money(total))}`,'_blank')}
  return <div className="site">
    <div className="announcement">A little flower, a lot of meaning <span>✿</span> Made with love since 2023</div>
    <header className="header">
      <button className="icon-btn mobile-menu" onClick={()=>setMenu(!menu)} aria-label="Menu"><Menu/></button>
      <a className="brand" href="#"><span className="brand-mark"><Flower2 size={23}/></span><span>niet florist<small>FLOWERS WITH A STORY</small></span></a>
      <nav className={menu?'nav open':'nav'}><a href="#home" onClick={()=>setMenu(false)}>Beranda</a><a href="#shop" onClick={()=>setMenu(false)}>Katalog</a><a href="#story" onClick={()=>setMenu(false)}>Cerita Kami</a><a href="#contact" onClick={()=>setMenu(false)}>Kontak</a></nav>
      <div className="header-actions"><button className="icon-btn" onClick={()=>setShowCart(true)} aria-label="Keranjang"><ShoppingBag/><span className="count">{count}</span></button><button className="admin-link" onClick={()=>setAdminOpen(true)}>Admin ↗</button></div>
    </header>
    <main>
      <section className="hero" id="home">
        <div className="hero-copy"><p className="eyebrow">THE ART OF GIVING FLOWERS</p><h1>Flowers that<br/><i>say it all.</i></h1><p className="hero-text">Setiap rangkaian punya cerita. Temukan bunga yang tepat untuk menyampaikan rasa yang sulit diucapkan.</p><a className="primary-btn" href="#shop">Jelajahi koleksi <ArrowUpRight size={17}/></a><div className="hero-note"><span>✳</span> Thoughtfully arranged, just for you.</div></div>
        <div className="hero-visual"><div className="hero-orbit"></div><div className="hero-card"><BouquetArt tone="rose"/><span className="vertical-note">HANDMADE WITH LOVE · NIET FLORIST ·</span></div><div className="floating-stamp">BLOOM<br/>YOUR<br/>DAY ✿</div><div className="hero-index">01 <span>/</span> 03</div></div>
      </section>
      <section className="intro-strip"><span>✿ FRESH & ARTIFICIAL FLOWERS</span><span>✿ CUSTOM BOUQUET</span><span>✿ MADE WITH HEART</span></section>
      <section className="shop section" id="shop"><div className="section-head"><div><p className="eyebrow">FIND YOUR FLOWER</p><h2>A bouquet for<br/><i>every feeling.</i></h2></div><p className="section-desc">Dari kejutan kecil sampai momen yang tak terlupakan, pilih rangkaian yang paling mewakili ceritamu.</p></div>
        <div className="shop-tools"><div className="filters">{['Semua','S','M','L','XL'].map(c=><button key={c} className={category===c?'filter active':'filter'} onClick={()=>setCategory(c)}>{c==='Semua'?'Semua ukuran':c}</button>)}</div><label className="search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari rangkaian..." /></label></div>
        <div className="product-grid">{filtered.map((p,i)=><article className="product" key={p.name}><div className="product-image"><BouquetArt tone={p.color}/><button className="heart" aria-label="Favorit"><Heart size={17}/></button>{p.tag&&<span className="product-tag">{p.tag}</span>}</div><div className="product-meta"><div><h3>{p.name}</h3><p>Artificial bouquet · Size {p.size}</p></div><strong>{money(p.price)}</strong></div><button className="add-btn" onClick={()=>add(p)}><Plus size={16}/> Tambah ke keranjang</button></article>)}</div>
        <p className="catalog-note">Menampilkan contoh koleksi. Seluruh katalog dan foto asli akan dimasukkan setelah koneksi CMS selesai.</p>
      </section>
      <section className="story" id="story"><div className="story-art"><BouquetArt tone="cream"/><span className="story-seal">SINCE<br/>2023</span></div><div className="story-copy"><p className="eyebrow">A LITTLE STORY ABOUT US</p><h2>More than flowers,<br/><i>it's a feeling.</i></h2><p>Berawal dari kecintaan pada seni merangkai bunga, Niet Florist hadir untuk membantu setiap orang menyampaikan perasaan melalui rangkaian yang dibuat dengan sepenuh hati.</p><p>Setiap detail dipilih dengan cermat, karena kami percaya hadiah sederhana bisa menjadi kenangan yang istimewa.</p><a href="#contact" className="text-link">Kenali Niet Florist <ArrowUpRight size={16}/></a></div></section>
      <section className="custom"><p className="eyebrow">MADE JUST FOR YOU</p><h2>Have something<br/><i>special in mind?</i></h2><p>Ceritakan bunga impianmu. Kami bantu wujudkan rangkaian yang personal dan berkesan.</p><a className="light-btn" href={`https://wa.me/${WA}?text=${encodeURIComponent('Halo Niet Florist, saya ingin konsultasi custom bouquet.')}`} target="_blank" rel="noreferrer"><MessageCircle size={17}/> Konsultasi via WhatsApp</a><span className="custom-flower">✿</span></section>
    </main>
    <footer id="contact"><a className="brand footer-brand" href="#"><span className="brand-mark"><Flower2/></span><span>niet florist<small>FLOWERS WITH A STORY</small></span></a><p>Small things, beautiful meanings.</p><a href={`https://wa.me/${WA}`} target="_blank" rel="noreferrer"><MessageCircle size={16}/> +62 878-2120-1690</a><span className="copyright">© 2026 Niet Florist</span></footer>
    {showCart&&<div className="overlay" onClick={()=>setShowCart(false)}><aside className="drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><h2>Keranjang</h2><button className="icon-btn" onClick={()=>setShowCart(false)}><X/></button></div>{cart.length===0?<p className="empty">Keranjangmu masih kosong.</p>:<>{cart.map(p=><div className="cart-row" key={p.name}><div><b>{p.name}</b><small>Size {p.size} · {money(p.price)}</small></div><div className="qty"><button onClick={()=>setCart(old=>old.map(x=>x.name===p.name?{...x,qty:Math.max(0,x.qty-1)}:x).filter(x=>x.qty>0))}><Minus size={14}/></button>{p.qty}<button onClick={()=>add(p)}><Plus size={14}/></button></div></div>)}<div className="cart-total"><span>Total</span><b>{money(total)}</b></div><button className="primary-btn full" onClick={waOrder}>Pesan melalui WhatsApp <ArrowUpRight size={17}/></button></>}</aside></div>}
    {adminOpen&&<div className="overlay" onClick={()=>setAdminOpen(false)}><div className="admin-modal" onClick={e=>e.stopPropagation()}><button className="close-modal" onClick={()=>setAdminOpen(false)}><X/></button><Flower2 size={30}/><h2>Admin Niet Florist</h2><p>Area pengelolaan toko akan diaktifkan setelah autentikasi Appwrite disambungkan.</p><span className="coming">CMS SETUP IN PROGRESS</span></div></div>}
  </div>
}
export default App
