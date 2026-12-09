import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useKoleksi from '../hooks/useKoleksi.js'
import './Tambah.css'

const AWAL = { judul: '', kategori: 'Makanan Utama', daerahAsal: '', waktuMasak: '', tingkatKesulitan: 'Sulit' }

export default function Tambah() {
  const { tambah } = useKoleksi()
  const navigate = useNavigate()
  const [form, setForm] = useState(AWAL)
  const [galat, setGalat] = useState('')
  const [memintaSaran, setMemintaSaran] = useState(false)
  const [saran, setSaran] = useState(null)
  const [galatSaran, setGalatSaran] = useState('')
  const [statusSaran, setStatusSaran] = useState('')
  const controllerRef = useRef(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const mintaSaran = async () => {
    setGalatSaran('')
    setStatusSaran('')
    setSaran(null)

    if (form.judul.trim().length < 3 || form.daerahAsal.trim().length < 2) {
      setGalatSaran('Isi judul minimal 3 karakter dan daerah asal minimal 2 karakter untuk meminta saran.')
      return
    }

    const controller = new AbortController()
    controllerRef.current = controller
    setMemintaSaran(true)
    setStatusSaran('AI sedang membuat saran kategori dan ringkasan...')

    try {
      const response = await fetch('http://localhost:8000/resep/saran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ judul: form.judul.trim(), daerah: form.daerahAsal.trim() }),
        signal: controller.signal,
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.detail || `Gagal meminta saran (status ${response.status}).`)
      }

      setForm((sebelumnya) => ({ ...sebelumnya, kategori: data.kategori }))
      setSaran(data)
      setStatusSaran('Saran AI siap. Kategori tetap bisa diubah sebelum disimpan.')
    } catch (error) {
      if (error.name === 'AbortError') {
        setStatusSaran('Permintaan saran dibatalkan.')
      } else if (error instanceof TypeError) {
        setGalatSaran('Tidak dapat terhubung ke server AI. Pastikan FastAPI berjalan di localhost:8000.')
        setStatusSaran('')
      } else {
        setGalatSaran(error.message || 'Terjadi kesalahan saat meminta saran AI.')
        setStatusSaran('')
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setMemintaSaran(false)
      }
    }
  }

  const batalkanSaran = () => controllerRef.current?.abort()

  const simpan = (e) => {
    e.preventDefault()
    if (form.judul.trim().length < 3) {
      setGalat('Judul wajib diisi, minimal 3 karakter.')
      return
    }
    tambah({ ...form, judul: form.judul.trim() })
    navigate('/koleksi')
  }

  return (
    <form className="formulir" onSubmit={simpan} noValidate>
      <h1>Tambah Masakan</h1>

      <label htmlFor="judul">Judul</label>
      <input id="judul" name="judul" value={form.judul} onChange={ubah} />
      {galat && <p role="alert">{galat}</p>}

      <label htmlFor="daerahAsal">Daerah Asal</label>
      <input id="daerahAsal" name="daerahAsal" value={form.daerahAsal} onChange={ubah} />

      <div className="aksi-saran">
        <button type="button" onClick={mintaSaran} disabled={memintaSaran}>
          Minta Saran AI
        </button>
        {memintaSaran && (
          <button type="button" className="tombol-batal" onClick={batalkanSaran}>
            Batalkan
          </button>
        )}
      </div>
      {statusSaran && <p role="status" aria-live="polite">{statusSaran}</p>}
      {galatSaran && <p role="alert">{galatSaran}</p>}
      {saran && (
        <section className="hasil-ai" aria-label="Saran AI">
          <strong>Dibuat AI</strong>
          <p>{saran.ringkasan}</p>
        </section>
      )}

      <label htmlFor="kategori">Kategori</label>
      <select id="kategori" name="kategori" value={form.kategori} onChange={ubah}>
        <option>Makanan Utama</option>
        <option>Makanan Berkuah</option>
        <option>Makanan Ringan</option>
        <option>Makanan Penutup</option>
        <option>Lauk Pendamping</option>
        <option>Minuman Tradisional</option>
      </select>

      <label htmlFor="waktuMasak">Waktu Masak</label>
      <input id="waktuMasak" name="waktuMasak" type="number" value={form.waktuMasak} onChange={ubah} />

      <label htmlFor="tingkatKesulitan">Tingkat Kesulitan</label>
      <select id="tingkatKesulitan" name="tingkatKesulitan" value={form.tingkatKesulitan} onChange={ubah}>
        <option value="Mudah">Mudah</option>
        <option value="Sedang">Sedang</option>
        <option value="Sulit">Sulit</option>
      </select>

      <button type="submit">Simpan</button>
    </form>
  )
}