# TODO: class Matkul(Base) untuk tabel matkul: id, kode, nama, sks
from sqlalchemy import Column, Integer, String, Text
from app.database import Base

class Matkul(Base):
    __tablename__ = "matkul"

    id = Column(Integer, primary_key=True, index=True)
    kode = Column(String(20), unique=True, nullable=False)
    nama = Column(String(100), nullable=False)
    sks = Column(Integer, nullable=False)
    deskripsi = Column(Text, nullable=True)