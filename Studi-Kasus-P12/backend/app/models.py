from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base

class Kategori(Base):
    __tablename__ = "kategori"

    id: Mapped[int] = mapped_column(primary_key=True)
    nama: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    resep: Mapped[list["Resep"]] = relationship(back_populates="kategori")

class Resep(Base):
    __tablename__ = "resep"
    __table_args__ = (CheckConstraint("waktu_masak > 0", name="cek_waktu_positif"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    judul: Mapped[str] = mapped_column(String(120), nullable=False)
    daerah: Mapped[str] = mapped_column(String(60), nullable=False)
    waktu_masak: Mapped[int] = mapped_column(Integer, nullable=False)
    bahan: Mapped[str] = mapped_column(Text, nullable=False)
    langkah: Mapped[str] = mapped_column(Text, nullable=False)
    kategori_id: Mapped[int] = mapped_column(ForeignKey("kategori.id"), nullable=False)

    kategori: Mapped["Kategori"] = relationship(back_populates="resep")