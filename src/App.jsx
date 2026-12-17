
import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Query } from 'appwrite'
import {
  Flower2, Search, ShoppingBag, Menu, ArrowUpRight,
  MessageCircle, Plus, Minus, X, Heart, LogOut,
  RefreshCw, Package, Upload
} from 'lucide-react'
import {
  account, tablesDB, storage, DATABASE_ID, ADMIN_USER_ID, ID
} from './lib/appwrite'

const WA = '6287821201690'
const TABLE_ID = '6b23e6100025fb240297'
const CONTENT_TABLE_ID = 'konten_website'
const BUCKET_ID = 'produk-foto'

const DEFAULT_CONTENT = {
  announcement: 'A LITTLE FLOWER, A LOT OF MEANING  ✿  MADE WITH LOVE SINCE 2023',
  navHome: 'Beranda',
  navCatalog: 'Katalog',
  navStory: 'Cerita Kami',
  navContact: 'Kontak',
  homeEyebrow: 'THE ART OF GIVING FLOWERS',
  homeTitle: 'Flowers that\\nsay it all.',
  homeText: 'Setiap rangkaian punya cerita. Temukan bunga yang tepat untuk menyampaikan rasa yang sulit diucapkan.',
  homeButton: 'Jelajahi koleksi',
  catalogEyebrow: 'FIND YOUR FLOWER',
  catalogTitle: 'A bouquet for\\nevery feeling.',
  catalogText: 'Dari kejutan kecil sampai momen yang tak terlupakan, pilih rangkaian yang paling mewakili ceritamu.',
  storyEyebrow: 'A LITTLE STORY ABOUT US',
  storyTitle: "More than flowers,\\nit's a feeling.",
  storyBody: 'Berawal dari kecintaan pada seni merangkai bunga, Niet Florist hadir untuk membantu setiap orang menyampaikan perasaan melalui rangkaian yang dibuat dengan sepenuh hati.\\n\\nSetiap detail dipilih dengan cermat, karena kami percaya hadiah sederhana bisa menjadi kenangan yang istimewa.',
  contactEyebrow: 'MADE JUST FOR YOU',
  contactTitle: 'Have something\\nspecial in mind?',
  contactText: 'Ceritakan bunga impianmu. Kami bantu wujudkan rangkaian yang personal dan berkesan.',
  whatsapp: '6287821201690'
}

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

function normalizeText(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function normalizeSize(value) {
  const raw = String(value ?? '').trim().toUpperCase()
  const compact = raw.replace(/[^A-Z]/g, '')
  if (['S','SMALL'].includes(compact)) return 'S'
  if (['M','MEDIUM'].includes(compact)) return 'M'
  if (['L','LARGE'].includes(compact)) return 'L'
  if (['XL','EXTRALARGE','XTRALARGE'].includes(compact)) return 'XL'
  if (['G','GIANT'].includes(compact)) return 'G'
  if (['MINI'].includes(compact)) return 'MINI'
  return raw || '-'
}

function slugifyProductName(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
}

function getProductPhotoUrl(fileId) {
  if (!fileId) return ''
  try {
    return storage.getFileView({bucketId:BUCKET_ID,fileId}).toString()
  } catch (e) {
    return ''
  }
}

function productIdentity(product) {
  return JSON.stringify([
    normalizeText(product.nama ?? product.Nama ?? product.name),
    normalizeText(product.ukuran ?? product.Ukuran ?? product.size),
    Number(product.harga ?? product.Harga ?? product.price) || 0,
    normalizeText((product.kategori ?? product.Kategori ?? product.category) || 'Artificial Flowers')
  ])
}

async function listAllProductRows() {
  const allRows = []
  const pageSize = 100
  let offset = 0

  while (true) {
    const result = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLE_ID,
      queries: [Query.limit(pageSize), Query.offset(offset)]
    })

    const page = result.rows || []
    allRows.push(...page)

    if (page.length < pageSize) break
    offset += pageSize
  }

  return allRows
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

const CONTENT_SECTIONS = {
  beranda: {
    title: 'Beranda',
    description: 'Atur teks utama dan pengumuman di bagian paling atas website.',
    fields: [
      ['announcement','Teks pengumuman atas','input'],
      ['homeEyebrow','Label kecil','input'],
      ['homeTitle','Judul utama (gunakan baris baru untuk pindah baris)','textarea'],
      ['homeText','Deskripsi beranda','textarea'],
      ['homeButton','Teks tombol katalog','input']
    ]
  },
  katalog: {
    title: 'Katalog',
    description: 'Atur judul dan deskripsi halaman katalog.',
    fields: [
      ['catalogEyebrow','Label kecil','input'],
      ['catalogTitle','Judul katalog (gunakan baris baru untuk pindah baris)','textarea'],
      ['catalogText','Deskripsi katalog','textarea']
    ]
  },
  cerita: {
    title: 'Cerita Kami',
    description: 'Atur cerita dan profil Niet Florist.',
    fields: [
      ['storyEyebrow','Label kecil','input'],
      ['storyTitle','Judul cerita (gunakan baris baru untuk pindah baris)','textarea'],
      ['storyBody','Isi cerita','textarea']
    ]
  },
  kontak: {
    title: 'Kontak',
    description: 'Atur ajakan konsultasi dan nomor WhatsApp toko.',
    fields: [
      ['contactEyebrow','Label kecil','input'],
      ['contactTitle','Judul kontak (gunakan baris baru untuk pindah baris)','textarea'],
      ['contactText','Deskripsi kontak','textarea'],
      ['whatsapp','Nomor WhatsApp (format 62...)','input']
    ]
  },
  navigasi: {
    title: 'Menu Header',
    description: 'Ubah label menu yang tampil di header website.',
    fields: [
      ['navHome','Label menu Beranda','input'],
      ['navCatalog','Label menu Katalog','input'],
      ['navStory','Label menu Cerita Kami','input'],
      ['navContact','Label menu Kontak','input']
    ]
  }
}

function AdminPanel({user,onLogout,onClose}) {
  const [rows,setRows] = useState([])
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [importing,setImporting] = useState(false)
  const [importMessage,setImportMessage] = useState('')
  const [progress,setProgress] = useState(0)
  const [statusFilter,setStatusFilter] = useState('semua')
  const [adminTab,setAdminTab] = useState('produk')
  const [contentForm,setContentForm] = useState(DEFAULT_CONTENT)
  const [contentRows,setContentRows] = useState([])
  const [contentBusy,setContentBusy] = useState(false)
  const [contentMessage,setContentMessage] = useState('')
  const [photoBusy,setPhotoBusy] = useState(false)
  const [photoMessage,setPhotoMessage] = useState('')
  const [photoProgress,setPhotoProgress] = useState(0)

  async function load() {
    setBusy(true)
    setError('')
    try {
      const result = await listAllProductRows()
      setRows(result)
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

      // Cek seluruh data yang sudah ada. Duplikat hanya jika
      // nama + ukuran + harga + kategori sama persis.
      const existingRows = await listAllProductRows()
      const existingProducts = new Set(existingRows.map(productIdentity))

      for (let i = 0; i < records.length; i++) {
        const r = records[i]
        const nama = String(r.nama || '').trim()
        const harga = parsePrice(r.harga)

        if (!nama || !Number.isFinite(harga)) {
          failed.push(`Baris ${i + 2}: nama atau harga tidak valid`)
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
          // Produk hasil import baru otomatis aktif.
          aktif: true,
          ukuran: String(r.ukuran || '-')
        }

        const identity = productIdentity(data)
        if (existingProducts.has(identity)) {
          skipped.push(`Baris ${i + 2}: ${nama} · ${data.ukuran} · ${money(data.harga)} (data sama)`)
          setProgress(Math.round(((i + 1) / records.length) * 100))
          continue
        }

        try {
          await tablesDB.createRow({
            databaseId: DATABASE_ID,
            tableId: TABLE_ID,
            rowId: ID.unique(),
            data
          })
          success++
          existingProducts.add(identity)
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

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

  function isRateLimitError(err) {
    const message = String(err?.message || '').toLowerCase()
    return err?.code === 429 || err?.status === 429 ||
      message.includes('rate limit') || message.includes('too many requests') ||
      message.includes('429')
  }

  async function withRateLimitRetry(action, label) {
    const delays = [2500, 5000, 10000, 16000, 22000]
    for (let attempt = 0; ; attempt++) {
      try {
        return await action()
      } catch (err) {
        if (!isRateLimitError(err) || attempt >= delays.length) throw err
        const delay = delays[attempt]
        setPhotoMessage(`${label}: Appwrite sedang membatasi request. Mencoba ulang otomatis dalam ${Math.ceil(delay/1000)} detik (percobaan ${attempt+1}/${delays.length})...`)
        await wait(delay)
      }
    }
  }

  async function handlePhotoBulkUpload(e) {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const confirmed = window.confirm(
      `Proses ${files.length} foto produk? Foto yang sudah berhasil terhubung akan dilewati. Foto yang gagal akan dicoba ulang otomatis dengan jeda agar tidak terkena rate limit.`
    )
    if (!confirmed) { e.target.value=''; return }

    setPhotoBusy(true)
    setPhotoProgress(0)
    setPhotoMessage('Menyiapkan foto dan mencocokkan produk...')
    const categoryByPrefix = {
      artificial:'Artificial Flowers',
      fresh:'Fresh Flowers',
      'vase-box':'Flowers Vase & Box'
    }
    let uploaded=0, linked=0, skipped=0, alreadyDone=0
    const failed=[]

    try {
      const currentRows = await listAllProductRows()
      for (let i=0;i<files.length;i++) {
        const file=files[i]
        const match=file.name.match(/^(artificial|fresh|vase-box)__([a-z0-9-]+)__p\d+__\d+\.jpe?g$/i)
        if (!match) {
          skipped++
          setPhotoProgress(Math.round(((i+1)/files.length)*100))
          continue
        }
        const category=categoryByPrefix[match[1].toLowerCase()]
        const productSlug=match[2].toLowerCase()
        const targets=currentRows.filter(row =>
          slugifyProductName(row.nama ?? row.Nama)===productSlug &&
          normalizeText(row.kategori ?? row.Kategori)===normalizeText(category)
        )
        if (!targets.length) {
          skipped++
          setPhotoProgress(Math.round(((i+1)/files.length)*100))
          continue
        }

        // Resume aman: jangan upload ulang jika seluruh varian produk sudah memiliki foto.
        if (targets.every(row => Boolean(row.foto ?? row.Foto))) {
          alreadyDone++
          setPhotoProgress(Math.round(((i+1)/files.length)*100))
          setPhotoMessage(`Memeriksa ${i+1}/${files.length} foto · ${linked} produk baru terhubung · ${alreadyDone} sudah selesai sebelumnya`)
          continue
        }

        try {
          // Maksimal sekitar 50 request/menit per endpoint untuk menghindari rate limit.
          await wait(1200)
          const uploadedFile=await withRateLimitRetry(
            () => storage.createFile({bucketId:BUCKET_ID,fileId:ID.unique(),file}),
            file.name
          )
          uploaded++
          for (const row of targets) {
            await wait(1200)
            await withRateLimitRetry(
              () => tablesDB.updateRow({
                databaseId:DATABASE_ID,
                tableId:TABLE_ID,
                rowId:row.$id,
                data:{foto:uploadedFile.$id}
              }),
              `Menghubungkan ${row.nama || row.Nama || file.name}`
            )
            row.foto=uploadedFile.$id
            linked++
          }
        } catch(err) {
          failed.push(`${file.name}: ${err?.message || 'gagal upload/link'}`)
        }
        setPhotoProgress(Math.round(((i+1)/files.length)*100))
        setPhotoMessage(`Memproses ${i+1}/${files.length} foto · ${uploaded} file baru diupload · ${linked} produk terhubung · ${alreadyDone} sudah ada · ${failed.length} gagal`)
      }
      setRows(currentRows)
      setPhotoMessage(`Selesai! ${uploaded} file baru diupload, ${linked} baris produk terhubung, ${alreadyDone} foto yang sudah terhubung dilewati, ${skipped} file tidak cocok dilewati, ${failed.length} gagal.` +
        (failed.length ? `\n\nDetail kegagalan (maks. 8):\n${failed.slice(0,8).join('\n')}` : ''))
    } catch(err) {
      setPhotoMessage(`Upload foto gagal: ${err?.message || 'Periksa Storage Bucket dan permission.'}`)
    } finally {
      setPhotoBusy(false)
      e.target.value=''
    }
  }

  async function toggleProduct(row) {
    const nextActive = !Boolean(row.aktif)
    setBusy(true)
    setError('')
    try {
      await tablesDB.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLE_ID,
        rowId: row.$id,
        data: { aktif: nextActive }
      })
      setRows(current => current.map(item =>
        item.$id === row.$id ? { ...item, aktif: nextActive } : item
      ))
    } catch (e) {
      setError(`Gagal mengubah status ${row.nama || row.Nama || 'produk'}: ${e?.message || 'Coba lagi.'}`)
    } finally {
      setBusy(false)
    }
  }

  async function setAllProductsActive(active) {
    const targets = rows.filter(row => Boolean(row.aktif) !== active)
    if (!targets.length) {
      setImportMessage(active ? 'Semua produk sudah aktif.' : 'Semua produk sudah nonaktif.')
      return
    }

    const action = active ? 'mengaktifkan' : 'menonaktifkan'
    if (!window.confirm(`Yakin ${action} ${targets.length} produk sekaligus?`)) return

    setBusy(true)
    setError('')
    let changed = 0
    const failed = []

    for (const row of targets) {
      try {
        await tablesDB.updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLE_ID,
          rowId: row.$id,
          data: { aktif: active }
        })
        changed++
      } catch (e) {
        failed.push(`${row.nama || row.Nama || row.$id}: ${e?.message || 'gagal'}`)
      }
    }

    await load()
    setBusy(false)
    setImportMessage(
      `${changed} produk berhasil ${active ? 'diaktifkan' : 'dinonaktifkan'}.` +
      (failed.length ? ` ${failed.length} gagal: ${failed.slice(0, 3).join('; ')}` : '')
    )
  }

  async function loadContent() {
    setContentBusy(true)
    setContentMessage('')
    try {
      const result = await tablesDB.listRows({
        databaseId: DATABASE_ID,
        tableId: CONTENT_TABLE_ID,
        queries: [Query.limit(100)]
      })
      const rows = result.rows || []
      setContentRows(rows)
      const next = { ...DEFAULT_CONTENT }
      rows.forEach(row => {
        const key = row.Key ?? row.key
        const value = row.Value ?? row.value
        if (key && Object.prototype.hasOwnProperty.call(next, key)) {
          next[key] = String(value ?? '')
        }
      })
      setContentForm(next)
    } catch (e) {
      setContentMessage(
        `Konten website belum bisa dibaca. Pastikan tabel "${CONTENT_TABLE_ID}" sudah dibuat di Appwrite. Detail: ${e?.message || 'Unknown error'}`
      )
    } finally {
      setContentBusy(false)
    }
  }

  async function saveContentSection(sectionKey) {
    const section = CONTENT_SECTIONS[sectionKey]
    if (!section) return
    setContentBusy(true)
    setContentMessage('Menyimpan perubahan...')
    try {
      const latest = await tablesDB.listRows({
        databaseId: DATABASE_ID,
        tableId: CONTENT_TABLE_ID,
        queries: [Query.limit(100)]
      })
      const rows = latest.rows || []
      for (const [key] of section.fields) {
        const existing = rows.find(row => (row.Key ?? row.key) === key)
        const data = { key: key, value: String(contentForm[key] ?? '') }
        if (existing) {
          await tablesDB.updateRow({
            databaseId: DATABASE_ID,
            tableId: CONTENT_TABLE_ID,
            rowId: existing.$id,
            data: { value: data.value }
          })
        } else {
          await tablesDB.createRow({
            databaseId: DATABASE_ID,
            tableId: CONTENT_TABLE_ID,
            rowId: ID.unique(),
            data
          })
        }
      }
      await loadContent()
      setContentMessage(`Perubahan bagian ${section.title} berhasil disimpan.`)
    } catch (e) {
      setContentMessage(`Gagal menyimpan konten: ${e?.message || 'Periksa kolom tabel Konten Website.'}`)
    } finally {
      setContentBusy(false)
    }
  }

  useEffect(()=>{
    load()
    loadContent()
  },[])

  function closeAdminToHome() {
    window.location.hash = '#home'
    onClose()
  }

  return (
    <>
      {createPortal(
        <button
          type="button"
          onClick={closeAdminToHome}
          title="Kembali ke website"
          aria-label="Kembali ke website"
          style={{
            position:'fixed', top:16, right:20, zIndex:2147483647,
            display:'inline-flex', alignItems:'center', justifyContent:'center', gap:9,
            minHeight:46, padding:'12px 18px',
            background:'#59483f', color:'#fffaf5', border:'1px solid #59483f',
            borderRadius:4, fontSize:14, fontWeight:600,
            boxShadow:'0 4px 16px rgba(0,0,0,.28)', cursor:'pointer',
            pointerEvents:'auto', opacity:1, visibility:'visible'
          }}
        >
          <ArrowUpRight size={16}/> Kembali ke Website
        </button>,
        document.body
      )}
      <div className="overlay">
      <section className="admin-drawer">
        <div className="drawer-head" style={{position:'sticky',top:0,zIndex:100,background:'#fbf8f2',padding:'14px 0 16px',borderBottom:'1px solid #e6ddd4'}}>

          <div>
            <p className="eyebrow">NIET FLORIST · CMS</p>
            <h2>Dashboard Admin</h2>
            <small>Login sebagai {user.name||user.email}</small>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <button className="admin-logout" onClick={onLogout}>
              <LogOut size={15}/> Keluar
            </button>
          </div>
        </div>

        <div className="admin-toolbar" style={{justifyContent:'flex-start',gap:8,flexWrap:'wrap',marginTop:18}}>
          {[
            ['produk','Produk'],
            ['foto','Foto Produk'],
            ['beranda','Beranda'],
            ['katalog','Katalog'],
            ['cerita','Cerita Kami'],
            ['kontak','Kontak'],
            ['navigasi','Menu Header']
          ].map(([key,label])=>(
            <button
              key={key}
              className={adminTab===key?'filter active':'filter'}
              onClick={()=>setAdminTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {adminTab==='produk' ? <>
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

        </div>

        <div className="admin-toolbar" style={{justifyContent:'flex-start',gap:8,flexWrap:'wrap',marginTop:12}}>
          <button className="filter" onClick={()=>setStatusFilter('semua')} disabled={busy}>
            Semua ({rows.length})
          </button>
          <button className="filter" onClick={()=>setStatusFilter('aktif')} disabled={busy}>
            Aktif ({rows.filter(row=>Boolean(row.aktif)).length})
          </button>
          <button className="filter" onClick={()=>setStatusFilter('nonaktif')} disabled={busy}>
            Nonaktif ({rows.filter(row=>!row.aktif).length})
          </button>
          <button className="add-btn" onClick={()=>setAllProductsActive(true)} disabled={busy||importing}>
            Aktifkan semua
          </button>
          <button className="add-btn" onClick={()=>setAllProductsActive(false)} disabled={busy||importing}>
            Nonaktifkan semua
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
            {rows
              .filter(r =>
                statusFilter === 'semua' ||
                (statusFilter === 'aktif' ? Boolean(r.aktif) : !r.aktif)
              )
              .map(r=>(
                <div className="admin-product-row" key={r.$id}>
                  <div>
                    <b>{r.nama || r.Nama}</b>
                    <small>
                      {r.kategori||r.Kategori||'Tanpa kategori'} ·
                      Size {r.ukuran||r.Ukuran||'-'} ·
                      Stok {r.stok??r.Stok??0}
                    </small>
                  </div>
                  <strong>{money(r.harga ?? r.Harga)}</strong>
                  <span className={r.aktif?'status-on':'status-off'}>
                    {r.aktif?'Aktif':'Nonaktif'}
                  </span>
                  <button
                    className="add-btn"
                    style={{padding:'8px 12px',fontSize:12,whiteSpace:'nowrap'}}
                    onClick={()=>toggleProduct(r)}
                    disabled={busy||importing}
                  >
                    {r.aktif?'Nonaktifkan':'Aktifkan'}
                  </button>
                </div>
              ))}
          </div>
        )}

        <p className="admin-hint">
          Import katalog menggunakan file CSV. Produk akan tersimpan
          langsung ke database Niet Florist. Duplikat hanya dilewati jika
          nama, ukuran, harga, dan kategori sama.
        </p>
        </> : adminTab==='foto' ? (
          <div className="admin-content-editor" style={{paddingBottom:28}}>
            <div className="section-head" style={{marginTop:24}}>
              <div>
                <p className="eyebrow">NIET FLORIST · STORAGE</p>
                <h3>Upload Foto Produk</h3>
              </div>
            </div>
            <p className="admin-hint">
              Pilih semua file JPG dari folder hasil ekstrak ZIP. Sistem mencocokkan foto berdasarkan nama dan kategori. Jika upload terhenti karena rate limit, pilih kembali semua foto: foto yang sudah terhubung akan dilewati, sedangkan sisanya dicoba ulang otomatis dengan jeda.
            </p>
            <label className="add-btn" style={{display:'inline-flex',cursor:photoBusy?'not-allowed':'pointer',marginTop:12}}>
              <Upload size={16}/>{photoBusy?'Mengupload foto...':'Pilih semua foto (JPG)'}
              <input type="file" accept="image/jpeg,.jpg,.jpeg" multiple disabled={photoBusy}
                onChange={handlePhotoBulkUpload} style={{display:'none'}}/>
            </label>
            {photoMessage && <div className="admin-hint" style={{whiteSpace:'pre-wrap',marginTop:16}}>
              {photoMessage}
              {(photoBusy || photoProgress>0) && <div style={{height:7,background:'#e8ddd7',borderRadius:10,marginTop:10,overflow:'hidden'}}>
                <div style={{width:`${photoProgress}%`,height:'100%',background:'#aa8176',transition:'width .2s'}}/>
              </div>}
            </div>}
            <div className="admin-stat" style={{marginTop:18}}>
              <Package/><div><b>{rows.filter(r=>Boolean(r.foto)).length}</b><small>Baris produk sudah memiliki ID foto</small></div>
            </div>
            <p className="admin-hint">
              Jika muncul error bucket tidak ditemukan, buat Storage Bucket dengan ID <b>produk-foto</b>. Bucket harus mengizinkan Read untuk Any dan Create untuk Users agar foto dapat dilihat publik dan diunggah setelah admin login.
            </p>
          </div>
        ) : (
          <div className="admin-content-editor">
            {(() => {
              const section = CONTENT_SECTIONS[adminTab]
              return (
                <>
                  <div className="section-head" style={{marginTop:24}}>
                    <div>
                      <p className="eyebrow">NIET FLORIST · WEBSITE CMS</p>
                      <h3>{section.title}</h3>
                    </div>
                  </div>
                  <p className="admin-hint">{section.description}</p>
                  {section.fields.map(([key,label,type])=>(
                    <label key={key} className="cms-field" style={{display:'block',margin:'16px 0'}}>
                      <span style={{display:'block',fontSize:13,marginBottom:7,fontWeight:600}}>{label}</span>
                      {type==='textarea' ? (
                        <textarea
                          value={contentForm[key] ?? ''}
                          onChange={e=>setContentForm(old=>({...old,[key]:e.target.value}))}
                          rows={key==='storyBody'?7:3}
                          style={{width:'100%',padding:12,border:'1px solid #d9cec7',borderRadius:4,background:'#fffdf9',font:'inherit',resize:'vertical'}}
                        />
                      ) : (
                        <input
                          value={contentForm[key] ?? ''}
                          onChange={e=>setContentForm(old=>({...old,[key]:e.target.value}))}
                          style={{width:'100%',padding:12,border:'1px solid #d9cec7',borderRadius:4,background:'#fffdf9',font:'inherit'}}
                        />
                      )}
                    </label>
                  ))}
                  <button
                    className="primary-btn"
                    onClick={()=>saveContentSection(adminTab)}
                    disabled={contentBusy}
                  >
                    {contentBusy?'Menyimpan...':'Simpan perubahan'}
                  </button>
                  <button
                    className="add-btn"
                    style={{marginLeft:8}}
                    onClick={loadContent}
                    disabled={contentBusy}
                  >
                    Muat ulang
                  </button>
                  {contentMessage && <p className="admin-hint">{contentMessage}</p>}
                </>
              )
            })()}
          </div>
        )}
      </section>
      </div>
    </>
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
  const [siteContent,setSiteContent] = useState(DEFAULT_CONTENT)

  const count = cart.reduce((a,b)=>a+b.qty,0)
  const total = cart.reduce((a,b)=>a+b.price*b.qty,0)

  useEffect(()=>{
    (async()=>{
      try {
        const contentResult = await tablesDB.listRows({
          databaseId: DATABASE_ID,
          tableId: CONTENT_TABLE_ID,
          queries: [Query.limit(100)]
        })
        const nextContent = { ...DEFAULT_CONTENT }
        ;(contentResult.rows || []).forEach(row => {
          const key = row.Key ?? row.key
          if (key && Object.prototype.hasOwnProperty.call(nextContent, key)) {
            nextContent[key] = String(row.Value ?? row.value ?? '')
          }
        })
        setSiteContent(nextContent)
      } catch(e) {
        console.info('Website uses default content until the Konten Website table is configured.', e.message)
      }
    })();

    (async()=>{
      try {
        const allRows = await listAllProductRows()
        const active = allRows
          .filter(r=>Boolean(r.aktif))
          .map(r=>({
            name:r.nama || r.Nama,
            size:normalizeSize(r.ukuran ?? r.Ukuran ?? r.size ?? r.Size),
            price:r.harga ?? r.Harga ?? r.price,
            foto:getProductPhotoUrl(r.foto ?? r.Foto ?? r.photo ?? ''),
            tag:'Niet Florist',
            color:'pink'
          }))
        setProducts(active)
      } catch(e) {
        console.info('Catalog uses preview products until table read permissions are configured.',e.message)
      }
    })()
  },[])

  useEffect(()=>{
    const style = document.createElement('style')
    style.setAttribute('data-niet-sticky-header','true')
    style.textContent = `
      .site {
        overflow: visible !important;
      }
      .site-topbar {
        position: sticky !important;
        top: 0 !important;
        z-index: 1000 !important;
        width: 100%;
        isolation: isolate;
      }
      .site-topbar .header {
        position: relative !important;
        top: auto !important;
        z-index: 1 !important;
        background: rgba(250,247,241,.97) !important;
        backdrop-filter: blur(12px);
        box-shadow: 0 5px 18px rgba(65,45,38,.07);
      }
      .admin-content-editor { padding-bottom: 28px; }
      .cms-field input:focus, .cms-field textarea:focus {
        outline: 2px solid #b68d83;
        border-color: #b68d83 !important;
      }
    `
    document.head.appendChild(style)
    return ()=>style.remove()
  },[])

  const filtered = useMemo(
    ()=>products.filter(p=>
      (category==='Semua'||normalizeSize(p.size)===normalizeSize(category)) &&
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
      `https://wa.me/${(siteContent.whatsapp || WA).replace(/\\D/g,'')}?text=${encodeURIComponent(
        'Halo Niet Florist, saya ingin memesan:\n'+
        lines+'\nTotal: '+money(total)
      )}`,
      '_blank'
    )
  }

  return (
    <div className="site">
      <div className="site-topbar">
        <div className="announcement">
          {siteContent.announcement}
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
          <a href="#home" onClick={()=>setMenu(false)}>{siteContent.navHome}</a>
          <a href="#shop" onClick={()=>setMenu(false)}>{siteContent.navCatalog}</a>
          <a href="#story" onClick={()=>setMenu(false)}>{siteContent.navStory}</a>
          <a href="#contact" onClick={()=>setMenu(false)}>{siteContent.navContact}</a>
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
      </div>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <p className="eyebrow">{siteContent.homeEyebrow}</p>
            <h1>{siteContent.homeTitle.split('\\n').map((line,index)=><React.Fragment key={index}>{index>0&&<br/>}{index===siteContent.homeTitle.split('\\n').length-1?<i>{line}</i>:line}</React.Fragment>)}</h1>
            <p className="hero-text">{siteContent.homeText}</p>
            <a className="primary-btn" href="#shop">
              {siteContent.homeButton} <ArrowUpRight size={17}/>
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
              <p className="eyebrow">{siteContent.catalogEyebrow}</p>
              <h2>{siteContent.catalogTitle.split('\\n').map((line,index)=><React.Fragment key={index}>{index>0&&<br/>}{index===siteContent.catalogTitle.split('\\n').length-1?<i>{line}</i>:line}</React.Fragment>)}</h2>
            </div>
            <p className="section-desc">{siteContent.catalogText}</p>
          </div>

          <div className="shop-tools">
            <div className="filters">
              {['Semua','Mini','S','M','L','XL','G'].map(c=>(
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
                  {p.foto
                    ? <img src={p.foto} alt={p.name} loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                    : <BouquetArt tone={p.color}/>}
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
            <p className="eyebrow">{siteContent.storyEyebrow}</p>
            <h2>{siteContent.storyTitle.split('\\n').map((line,index)=><React.Fragment key={index}>{index>0&&<br/>}{index===siteContent.storyTitle.split('\\n').length-1?<i>{line}</i>:line}</React.Fragment>)}</h2>
            {siteContent.storyBody.split('\\n').filter(Boolean).map((paragraph,index)=><p key={index}>{paragraph}</p>)}
            <a href="#contact" className="text-link">
              Kenali Niet Florist <ArrowUpRight size={16}/>
            </a>
          </div>
        </section>

        <section className="custom" id="contact">
          <p className="eyebrow">{siteContent.contactEyebrow}</p>
          <h2>{siteContent.contactTitle.split('\\n').map((line,index)=><React.Fragment key={index}>{index>0&&<br/>}{index===siteContent.contactTitle.split('\\n').length-1?<i>{line}</i>:line}</React.Fragment>)}</h2>
          <p>{siteContent.contactText}</p>
          <a
            className="light-btn"
            href={`https://wa.me/${(siteContent.whatsapp || WA).replace(/\\D/g,'')}?text=${encodeURIComponent('Halo Niet Florist, saya ingin konsultasi custom bouquet.')}`}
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
        <a href={`https://wa.me/${(siteContent.whatsapp || WA).replace(/\\D/g,'')}`} target="_blank" rel="noreferrer">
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
