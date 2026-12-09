import asyncio
import os
from pathlib import Path
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ValidationError

# Selalu baca file .env yang berada satu folder dengan main.py
env_path = Path(__file__).with_name(".env")
load_dotenv(dotenv_path=env_path, override=True)

MODE = os.environ.get("LLM_MODE", "tiruan").strip()
BASE = os.environ.get("LLM_BASE_URL", "http://localhost:11434/v1").strip().rstrip("/")
MODEL = os.environ.get("LLM_MODEL", "llama3.2").strip()
KUNCI = os.environ.get("LLM_API_KEY", "").strip()

print(f"[CONFIG] MODE={MODE} | BASE={BASE} | MODEL={MODEL} | KEY_SET={bool(KUNCI)}")

app = FastAPI(title="API Ringkas")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class TeksIn(BaseModel):
    teks: str = Field(min_length=50, max_length=4100)


class Ringkasan(BaseModel):
    poin: list[str] = Field(min_length=1, max_length=3)
    kategori: Literal["akademik", "kegiatan", "beasiswa", "lainnya"]


SISTEM = """Kamu meringkas pengumuman kampus untuk mahasiswa.
Balas HANYA JSON: {"poin": [maks 3 kalimat], "kategori": ...}.
Kategori harus salah satu dari: "akademik", "kegiatan", "beasiswa", "lainnya".
Jangan menambah fakta."""


async def tanya_llm(sistem: str, isi: str) -> str:
    payload = {
        "model": MODEL,
        "response_format": {"type": "json_object"},
        "reasoning_effort": "minimal",
        "messages": [
            {"role": "system", "content": sistem},
            {"role": "user", "content": isi},
        ],
    }
    headers = {"Authorization": f"Bearer {KUNCI}"}

    for percobaan in range(2):
        try:
            async with httpx.AsyncClient(timeout=90.0) as c:
                r = await c.post(f"{BASE}/chat/completions", headers=headers, json=payload)

            if r.is_error:
                print("DETAIL ERROR LLM:", r.status_code, r.text)
                raise HTTPException(502, f"Gagal memanggil LLM ({r.status_code})")

            return r.json()["choices"][0]["message"]["content"]

        except httpx.RequestError as e:
            print(f"[PERCOBAAN {percobaan + 1}] Koneksi terputus: {e}")
            if percobaan == 1:
                raise HTTPException(502, f"Koneksi ke server LLM terputus: {e}")
            await asyncio.sleep(1)


@app.post("/ringkas", response_model=Ringkasan)
async def ringkas(m: TeksIn):
    if MODE == "tiruan":
        return Ringkasan(
            poin=["Ini ringkasan tiruan dari pengumuman kampus."],
            kategori="akademik",
        )
    jawaban = await tanya_llm(SISTEM, m.teks)
    try:
        return Ringkasan.model_validate_json(jawaban)
    except ValidationError:
        raise HTTPException(502, "Jawaban AI tidak sesuai format")