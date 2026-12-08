from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="API KRS")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA: list[dict] = [
    {"kode": "IF25-22014", "nama": "Pengembangan Aplikasi Web", "sks": 3},
    {"kode": "IF25-22017", "nama": "Pengembangan Aplikasi Mobile", "sks": 3},
    {"kode": "IF25-21012", "nama": "Basis Data", "sks": 3},
    {"kode": "IF25-21099", "nama": "Kerja Praktik", "sks": 2},
]

@app.get("/")
def beranda():
    return {"pesan": "API KRS berjalan"}

# TODO 1: GET /matkul dengan query sks (opsional) dan batas (bawaan 5 + 1 = 6)
@app.get("/matkul")
def daftar_matkul(sks: int | None = None, batas: int = 6):
    hasil = DATA
    if sks is not None:
        hasil = [m for m in hasil if m["sks"] == sks]
    return hasil[:batas]

# TODO 2: GET /matkul/{kode}, 404 bila tidak ada
@app.get("/matkul/{kode}")
def detail_matkul(kode: str):
    for m in DATA:
        if m["kode"].lower() == kode.lower():
            return m
    raise HTTPException(status_code=404, detail=f"Mata kuliah dengan kode '{kode}' tidak ditemukan")

@app.get("/halo/{nama}")
def halo(nama: str):
    return {"pesan": f"Halo, {nama}!"}

# TODO 3: model MatkulIn dan POST /matkul (201, 409 bila kode sudah ada)
class MatkulIn(BaseModel):
    kode: str = Field(pattern=r"^IF\d{2}-\d{5}$")
    nama: str = Field(min_length=3)
    sks: int = Field(ge=1, le=6)

class MatkulOut(BaseModel):
    kode: str
    nama: str
    sks: int

@app.post("/matkul", status_code=201, response_model=MatkulOut)
def tambah_matkul(body: MatkulIn):
    if any(m["kode"].lower() == body.kode.lower() for m in DATA):
        raise HTTPException(status_code=409, detail=f"Kode '{body.kode}' sudah ada")
    baru = body.model_dump()
    DATA.append(baru)
    return baru

# TODO 4: PUT /matkul/{kode} dan DELETE /matkul/{kode} (204)
@app.put("/matkul/{kode}", response_model=MatkulOut)
def ubah_matkul(kode: str, body: MatkulIn):
    for i, m in enumerate(DATA):
        if m["kode"].lower() == kode.lower():
            DATA[i] = body.model_dump()
            return DATA[i]
    raise HTTPException(status_code=404, detail=f"Mata kuliah dengan kode '{kode}' tidak ditemukan")

@app.delete("/matkul/{kode}", status_code=204)
def hapus_matkul(kode: str):
    for i, m in enumerate(DATA):
        if m["kode"].lower() == kode.lower():
            DATA.pop(i)
            return
    raise HTTPException(status_code=404, detail=f"Mata kuliah dengan kode '{kode}' tidak ditemukan")