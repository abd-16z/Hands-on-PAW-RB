"use client";
import { useRef, useState } from "react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export default function Ringkas() {
  const [teks, setTeks] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [status, setStatus] = useState("");
  const [galat, setGalat] = useState("");
  const [hasil, setHasil] = useState(null);
  const controllerRef = useRef(null);

  async function ringkas(event) {
    event.preventDefault();
    setGalat("");
    setHasil(null);
    setMemuat(true);
    setStatus("Sedang meringkas. Perkiraan 3–30 detik, tergantung server AI.");

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const response = await fetch(`${API_URL}/ringkas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks }),
        signal: controller.signal,
      });

      if (response.status === 502) {
        throw new Error("Server AI gagal memproses permintaan (502). Periksa layanan model lalu coba lagi.");
      }
      if (!response.ok) {
        throw new Error(`Permintaan gagal (${response.status}). Pastikan teks berisi 50–4100 karakter.`);
      }

      const data = await response.json();
      setHasil({ poin: data.poin.join("\n"), kategori: data.kategori });
      setStatus("");
    } catch (error) {
      if (error.name === "AbortError") {
        setStatus("Permintaan dibatalkan.");
      } else if (error instanceof TypeError) {
        setGalat("Tidak dapat terhubung ke server. Pastikan API FastAPI berjalan, lalu coba lagi.");
        setStatus("");
      } else {
        setGalat(error.message || "Terjadi kesalahan saat membuat ringkasan.");
        setStatus("");
      }
    } finally {
      controllerRef.current = null;
      setMemuat(false);
    }
  }

  function batalkan() {
    controllerRef.current?.abort();
  }

  const labelStyle = { display: "block", marginBottom: 8, fontWeight: 600 };
  const fieldStyle = {
    boxSizing: "border-box",
    width: "100%",
    padding: 12,
    border: "1px solid #aeb8b3",
    borderRadius: 6,
    font: "inherit",
    lineHeight: 1.5,
  };

  return (
    <main style={{ maxWidth: 760, margin: "40px auto", padding: "0 20px", color: "#20312b" }}>
      <h1 style={{ marginBottom: 8 }}>Ringkas pengumuman</h1>
      <p style={{ marginTop: 0, color: "#52645c" }}>Tempelkan teks pengumuman kampus untuk membuat ringkasan.</p>

      <form onSubmit={ringkas}>
        <label htmlFor="teks-pengumuman" style={labelStyle}>Teks pengumuman</label>
        <textarea
          id="teks-pengumuman"
          value={teks}
          onChange={(event) => setTeks(event.target.value)}
          minLength={50}
          maxLength={4100}
          required
          rows={10}
          placeholder="Tempelkan pengumuman di sini (50–4100 karakter)..."
          style={{ ...fieldStyle, resize: "vertical" }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 6, color: "#52645c", fontSize: 14 }}>
          <span>Minimal 50 dan maksimal 4100 karakter.</span>
          <span>{teks.length}/4100</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 20 }}>
          <button type="submit" disabled={memuat} style={{ padding: "10px 18px", border: 0, borderRadius: 6, background: memuat ? "#89968f" : "#176b50", color: "white", font: "inherit", fontWeight: 600, cursor: memuat ? "not-allowed" : "pointer" }}>
            Ringkas
          </button>
          {memuat && (
            <button type="button" onClick={batalkan} style={{ padding: "9px 16px", border: "1px solid #a33b32", borderRadius: 6, background: "white", color: "#8e2d26", font: "inherit", cursor: "pointer" }}>
              Batalkan
            </button>
          )}
        </div>
      </form>

      {status && <p role="status" aria-live="polite" style={{ marginTop: 20 }}>{status}</p>}
      {galat && <p role="alert" style={{ marginTop: 20, color: "#a32920" }}>{galat}</p>}

      {hasil && (
        <section aria-labelledby="hasil-title" style={{ marginTop: 32, paddingTop: 20, borderTop: "1px solid #d5ddd8" }}>
          <h2 id="hasil-title" style={{ marginTop: 0 }}>Hasil ringkasan</h2>
          <label htmlFor="hasil-ai" style={labelStyle}>Dibuat AI</label>
          <textarea
            id="hasil-ai"
            value={hasil.poin}
            onChange={(event) => setHasil({ ...hasil, poin: event.target.value })}
            rows={5}
            style={{ ...fieldStyle, resize: "vertical" }}
          />
          <label htmlFor="kategori-hasil" style={{ ...labelStyle, marginTop: 16 }}>Kategori</label>
          <select
            id="kategori-hasil"
            value={hasil.kategori}
            onChange={(event) => setHasil({ ...hasil, kategori: event.target.value })}
            style={{ ...fieldStyle, maxWidth: 280 }}
          >
            <option value="akademik">Akademik</option>
            <option value="kegiatan">Kegiatan</option>
            <option value="beasiswa">Beasiswa</option>
            <option value="lainnya">Lainnya</option>
          </select>
        </section>
      )}
    </main>
  );
}
