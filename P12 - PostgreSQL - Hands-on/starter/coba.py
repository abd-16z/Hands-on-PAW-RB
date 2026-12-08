from app.database import SessionLocal
from app.models import Matkul

db = SessionLocal()

try:
    matkul_baru = Matkul(kode="IF2199", nama="Pemrograman Lanjut", sks=3)
    db.add(matkul_baru)
    db.commit()
    
    daftar_matkul = (
        db.query(Matkul)
        .filter(Matkul.sks == 3)
        .order_by(Matkul.nama.asc())
        .all()
    )

    print("=== Daftar Mata Kuliah 3 SKS (Urut Nama) ===")
    for mk in daftar_matkul:
        print(f"{mk.kode} - {mk.nama} ({mk.sks} SKS)")
finally:
    db.close()