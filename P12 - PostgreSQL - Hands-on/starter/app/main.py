from typing import List, Optional
from fastapi import Depends, FastAPI, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Matkul

app = FastAPI(title="API KRS & Mata Kuliah - P12")


# --- Pydantic Schemas ---
class MatkulCreate(BaseModel):
    kode: str
    nama: str
    sks: int
    deskripsi: Optional[str] = None


class MatkulUpdate(BaseModel):
    nama: str
    sks: int
    deskripsi: Optional[str] = None


class MatkulResponse(BaseModel):
    id: int
    kode: str
    nama: str
    sks: int
    deskripsi: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# --- Endpoints ---
@app.get("/matkul", response_model=List[MatkulResponse])
def get_all_matkul(db: Session = Depends(get_db)):
    return db.query(Matkul).order_by(Matkul.kode.asc()).all()


@app.post("/matkul", response_model=MatkulResponse, status_code=status.HTTP_201_CREATED)
def create_matkul(payload: MatkulCreate, db: Session = Depends(get_db)):
    existing = db.query(Matkul).filter(Matkul.kode == payload.kode).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Mata kuliah dengan kode '{payload.kode}' sudah ada",
        )

    matkul_baru = Matkul(**payload.model_dump())
    db.add(matkul_baru)
    db.commit()
    db.refresh(matkul_baru)
    return matkul_baru


# --- Pengayaan: PUT & DELETE dengan 404 bila kode tidak ditemukan ---
@app.put("/matkul/{kode}", response_model=MatkulResponse)
def update_matkul(kode: str, payload: MatkulUpdate, db: Session = Depends(get_db)):
    matkul = db.query(Matkul).filter(Matkul.kode == kode).first()
    if not matkul:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Mata kuliah dengan kode '{kode}' tidak ditemukan",
        )

    matkul.nama = payload.nama
    matkul.sks = payload.sks
    matkul.deskripsi = payload.deskripsi
    db.commit()
    db.refresh(matkul)
    return matkul


@app.delete("/matkul/{kode}")
def delete_matkul(kode: str, db: Session = Depends(get_db)):
    matkul = db.query(Matkul).filter(Matkul.kode == kode).first()
    if not matkul:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Mata kuliah dengan kode '{kode}' tidak ditemukan",
        )

    db.delete(matkul)
    db.commit()
    return {"message": f"Mata kuliah '{kode}' berhasil dihapus"}