import { useEffect, useState } from 'react'
import { KoleksiContext } from './koleksiContext.js'

const BASE_API = 'http://localhost:8000'

function keFrontend(r, petaKategori) {
  return {
    id: r.id,
    judul: r.judul,
    kategori: petaKategori[r.kategori_id] || 'Makanan Utama',
    daerahAsal: r.daerah,
    waktuMasak: r.waktu_masak,
    tingkatKesulitan: 'Sedang',
  }
}

export function KoleksiProvider({ children }) {
  const [items, setItems] = useState([])
  const [kategoriList, setKategoriList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function muat() {
      try {
        const [resResep, resKat] = await Promise.all([
          fetch(`${BASE_API}/resep`),
          fetch(`${BASE_API}/kategori`),
        ])
        if (!resResep.ok) throw new Error(`Gagal memuat data (status ${resResep.status})`)
        const dataResep = await resResep.json()
        const dataKat = resKat.ok ? await resKat.json() : []
        setKategoriList(dataKat)

        const petaKat = Object.fromEntries(dataKat.map((k) => [k.id, k.nama]))
        setItems(dataResep.map((r) => keFrontend(r, petaKat)))
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    muat()
  }, [])

  const tambah = async (item) => {
    const katCocok = kategoriList.find((k) => k.nama === item.kategori)
    const kategori_id = katCocok ? katCocok.id : (kategoriList[0]?.id ?? 1)

    const payload = {
      judul: item.judul,
      daerah: item.daerahAsal || '-',
      waktu_masak: Number(item.waktuMasak) || 1,
      kategori_id,
    }

    const res = await fetch(`${BASE_API}/resep`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error(`Gagal menambah data (status ${res.status})`)
    const baru = await res.json()
    const petaKat = Object.fromEntries(kategoriList.map((k) => [k.id, k.nama]))
    setItems((lama) => [...lama, { ...keFrontend(baru, petaKat), tingkatKesulitan: item.tingkatKesulitan || 'Sedang' }])
  }

  const hapus = async (id) => {
    const res = await fetch(`${BASE_API}/resep/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error(`Gagal menghapus data (status ${res.status})`)
    setItems((lama) => lama.filter((item) => item.id !== id))
  }

  return (
    <KoleksiContext.Provider value={{ items, loading, error, tambah, hapus }}>
      {children}
    </KoleksiContext.Provider>
  )
}
