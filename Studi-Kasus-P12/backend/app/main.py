import json
import os
from pathlib import Path
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Kategori, Resep

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

LLM_MODE = os.getenv("LLM_MODE", "tiruan").strip().lower()
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:11434/v1").strip().rstrip("/")
LLM_MODEL = os.getenv("LLM_MODEL", "llama3.2").strip()
LLM_API_KEY = os.getenv("LLM_API_KEY", "").strip()

app = FastAPI(title="API Resep")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class KategoriOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nama: str


class ResepIn(BaseModel):
    judul: str
    daerah: str
    waktu_masak: int = Field(gt=0)
    kategori_id: int


class ResepOut(ResepIn):
    model_config = ConfigDict(from_attributes=True)

    id: int


KategoriSaran = Literal[
    "Makanan Utama",
    "Makanan Berkuah",
    "Makanan Ringan",
    "Makanan Penutup",
    "Lauk Pendamping",
    "Minuman Tradisional",
]


class SaranIn(BaseModel):
    judul: str = Field(min_length=3, max_length=120)
    daerah: str = Field(min_length=2, max_length=60)


class SaranOut(BaseModel):
    kategori: KategoriSaran
    ringkasan: str = Field(min_length=1, max_length=500)


async def tanya_llm(sistem: str, isi: str) -> str:
    payload = {
        "model": LLM_MODEL,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": sistem},
            {"role": "user", "content": isi},
        ],
    }
    headers = {"Authorization": f"Bearer {LLM_API_KEY}"} if LLM_API_KEY else {}

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                f"{LLM_BASE_URL}/chat/completions",
                headers=headers,
                json=payload,
            )
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"]
    except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError) as error:
        raise HTTPException(status_code=502, detail="Gagal mendapatkan jawaban valid dari layanan AI") from error


@app.post("/resep/saran", response_model=SaranOut)
async def saran_resep(body: SaranIn) -> SaranOut:
    if LLM_MODE == "tiruan":
        return SaranOut(
            kategori="Makanan Utama",
            ringkasan=f"{body.judul} adalah inspirasi resep dari daerah {body.daerah}.",
        )

    sistem = (
        "Kamu membantu mengategorikan resep Nusantara. Balas hanya JSON dengan "
        'properti "kategori" dan "ringkasan". Kategori harus tepat salah satu dari: '
        '"Makanan Utama", "Makanan Berkuah", "Makanan Ringan", "Makanan Penutup", '
        '"Lauk Pendamping", "Minuman Tradisional". Ringkasan harus singkat dan tidak '
        "menambahkan fakta spesifik yang tidak diketahui."
    )
    jawaban = await tanya_llm(sistem, f"Judul resep: {body.judul}\nDaerah: {body.daerah}")
    try:
        return SaranOut.model_validate(json.loads(jawaban))
    except (json.JSONDecodeError, TypeError, ValidationError):
        raise HTTPException(status_code=502, detail="Jawaban AI tidak sesuai format")


@app.get("/kategori", response_model=list[KategoriOut])
def daftar_kategori(db: Session = Depends(get_db)) -> list[Kategori]:
    return list(db.scalars(select(Kategori)).all())


@app.get("/resep", response_model=list[ResepOut])
def daftar_resep(db: Session = Depends(get_db)) -> list[Resep]:
    return list(db.scalars(select(Resep)).all())


@app.post("/resep", status_code=201, response_model=ResepOut)
def tambah_resep(body: ResepIn, db: Session = Depends(get_db)) -> Resep:
    resep = Resep(**body.model_dump())
    db.add(resep)
    db.commit()
    db.refresh(resep)
    return resep


@app.put("/resep/{id}", response_model=ResepOut)
def ubah_resep(id: int, body: ResepIn, db: Session = Depends(get_db)) -> Resep:
    resep = db.get(Resep, id)
    if resep is None:
        raise HTTPException(status_code=404, detail="Resep tidak ditemukan")

    for field, value in body.model_dump().items():
        setattr(resep, field, value)

    db.commit()
    db.refresh(resep)
    return resep


@app.delete("/resep/{id}", status_code=204, response_class=Response)
def hapus_resep(id: int, db: Session = Depends(get_db)) -> Response:
    resep = db.get(Resep, id)
    if resep is None:
        raise HTTPException(status_code=404, detail="Resep tidak ditemukan")

    db.delete(resep)
    db.commit()
    return Response(status_code=204)