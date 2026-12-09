import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi, afterEach } from 'vitest'
import App from './App.jsx'
const DATA = [{ id: '1', judul: 'Ayam Betutu', kategori: 'Makanan Utama', daerahAsal: 'Bali', waktuMasak: '180', tingkatKesulitan: 'Sulit' }]

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(DATA))))
})

afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

function buka(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('menampilkan data hasil fetch di halaman koleksi', async () => {
  buka('/koleksi')
  expect(await screen.findByText('Ayam Betutu')).toBeInTheDocument()
})

test('form menolak judul kosong', async () => {
  buka('/tambah')
  await userEvent.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Judul wajib diisi, minimal 3 karakter.')
})

test('saran AI mengisi kategori yang tetap bisa diedit', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (url === 'http://localhost:8000/resep/saran') {
      return new Response(JSON.stringify({ kategori: 'Makanan Berkuah', ringkasan: 'Saran resep berkuah dari daerah asal.' }))
    }
    return new Response(JSON.stringify(DATA))
  }))

  buka('/tambah')
  await userEvent.type(screen.getByLabelText('Judul'), 'Soto Betawi')
  await userEvent.type(screen.getByLabelText('Daerah Asal'), 'Jakarta')
  await userEvent.click(screen.getByRole('button', { name: 'Minta Saran AI' }))

  expect(await screen.findByText('Dibuat AI')).toBeInTheDocument()
  expect(screen.getByLabelText('Kategori')).toHaveValue('Makanan Berkuah')
  await userEvent.selectOptions(screen.getByLabelText('Kategori'), 'Makanan Ringan')
  expect(screen.getByLabelText('Kategori')).toHaveValue('Makanan Ringan')
})

test('menampilkan alert hapus saat menghapus item', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  buka('/koleksi/1')
  await userEvent.click(await screen.findByRole('button', { name: 'Hapus' }))
  expect(confirm).toHaveBeenCalledWith('Hapus "Ayam Betutu"?')
})

test('statistik menampilkan jumlah resep per kategori', async () => {
  buka('/statistik')
  expect(await screen.findByText('Makanan Utama')).toBeInTheDocument()
})