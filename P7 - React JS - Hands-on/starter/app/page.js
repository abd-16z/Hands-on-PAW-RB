"use client";
import { useEffect, useState } from "react";

const API_URL = "http://localhost:8000/matkul";

export default function Beranda() {
  const [daftar, setDaftar] = useState([]);
  const [kode, setKode] = useState("");
  const [nama, setNama] = useState("");
  const [sks, setSks] = useState("");
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState({});

  useEffect(() => {
    fetch(API_URL)
      .then((res) => res.json())
      .then((data) => setDaftar(data))
      .catch(() => setPesan("Gagal memuat data dari server"));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setGalat({});
    setPesan("");

    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kode, nama, sks: Number(sks) }),
    });

    const data = await res.json();

    if (res.status === 201) {
      setDaftar((prev) => [...prev, data]);
      setKode("");
      setNama("");
      setSks("");
      setPesan(`Berhasil menambahkan ${data.kode}`);
      return;
    }
    
    if (res.status === 422 && Array.isArray(data.detail)) {
      const errorKolom = {};
      for (const item of data.detail) {
        const kolom = item.loc?.[1];
        if (kolom) errorKolom[kolom] = item.msg;
        }
      setGalat(errorKolom);
      return;
    }
    
    setPesan(typeof data.detail === "string" ? data.detail : "Gagal menambahkan data");
  }

  return (
    <main>
      <h1>Daftar Mata Kuliah</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
        <div>
          <label>Kode: </label>
          <input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="IF25-12345" />
          {galat.kode && <p role="alert">{galat.kode}</p>}
        </div>
        <div>
          <label>Nama: </label>
          <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama mata kuliah" />
          {galat.nama && <p role="alert">{galat.nama}</p>}
        </div>
        <div>
          <label>SKS: </label>
          <input type="number" value={sks} onChange={(e) => setSks(e.target.value)} placeholder="1-6" />
          {galat.sks && <p role="alert">{galat.sks}</p>}
        </div>
        <button type="submit" style={{ marginTop: 8 }}>Tambah</button>
      </form>

      {pesan && <p>{pesan}</p>}

      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>Kode</th>
            <th>Nama</th>
            <th>SKS</th>
          </tr>
        </thead>
        <tbody>
          {daftar.map((m) => (
            <tr key={m.kode}>
              <td>{m.kode}</td>
              <td>{m.nama}</td>
              <td>{m.sks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}