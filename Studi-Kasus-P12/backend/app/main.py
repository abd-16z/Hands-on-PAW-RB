from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Kategori, Resep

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
    bahan: str
    langkah: str
    kategori_id: int


class ResepOut(ResepIn):
    model_config = ConfigDict(from_attributes=True)

    id: int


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