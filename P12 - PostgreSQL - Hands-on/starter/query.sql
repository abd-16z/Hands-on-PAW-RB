-- 1. Pembuatan basis data
CREATE DATABASE krs_124140151;

-- 2. Tambah data mahasiswa dan ambil 3 mata kuliah
INSERT INTO mahasiswa (nim, nama)
VALUES ('124140151', 'Abdul Aziz');

INSERT INTO krs (mahasiswa_id, matkul_id, semester)
VALUES
  ((SELECT id FROM mahasiswa WHERE nim = '124140151'), 1, 3),
  ((SELECT id FROM mahasiswa WHERE nim = '124140151'), 2, 3),
  ((SELECT id FROM mahasiswa WHERE nim = '124140151'), 3, 3);

-- 3. Query KRS lengkap semester 3 dengan JOIN 3 tabel
SELECT m.nim, m.nama AS nama_mahasiswa, mk.kode, mk.nama AS nama_matkul, mk.sks
FROM krs k
JOIN mahasiswa m ON m.id = k.mahasiswa_id
JOIN matkul mk ON mk.id = k.matkul_id
WHERE k.semester = 3
ORDER BY m.nim, mk.kode;

-- 4. Total SKS per mahasiswa yang di atas 6
SELECT m.nim, m.nama, SUM(mk.sks) AS total_sks
FROM krs k
JOIN mahasiswa m ON m.id = k.mahasiswa_id
JOIN matkul mk ON mk.id = k.matkul_id
GROUP BY m.id, m.nim, m.nama
HAVING SUM(mk.sks) > 6
ORDER BY total_sks DESC;