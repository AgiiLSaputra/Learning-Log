-- Skema database Learning Log
-- Jalankan otomatis lewat: npm run db:init
-- (atau manual: psql -d learning_log -f db/schema.sql)

CREATE TABLE IF NOT EXISTS groups (
  id          SERIAL PRIMARY KEY,
  nama        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS entries (
  id          SERIAL PRIMARY KEY,
  judul       TEXT NOT NULL,
  tanggal     DATE NOT NULL,
  durasi      INTEGER NOT NULL CHECK (durasi > 0),
  sumber      JSONB NOT NULL DEFAULT '[]'::jsonb,
  status      TEXT NOT NULL DEFAULT 'Sedang dipelajari'
              CHECK (status IN ('Sedang dipelajari', 'Selesai', 'Mau diulang')),
  paham       SMALLINT NOT NULL CHECK (paham BETWEEN 1 AND 5),
  dipelajari  TEXT NOT NULL,
  bingung     TEXT NOT NULL DEFAULT '',
  tags        JSONB NOT NULL DEFAULT '[]'::jsonb,
  group_id    INTEGER REFERENCES groups(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Untuk database lama: tambahkan kolom kelompok tanpa menghapus data
ALTER TABLE entries ADD COLUMN IF NOT EXISTS group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL;

-- Index agar daftar entri (urut tanggal terbaru) cepat
CREATE INDEX IF NOT EXISTS entries_tanggal_idx ON entries (tanggal DESC);
CREATE INDEX IF NOT EXISTS entries_group_id_idx ON entries (group_id);

-- ===== Checklist proyek =====
-- Contoh: checklist "Software Security" berisi poin-poin keamanan.
-- Tiap poin bisa dicentang untuk menandai apa yang sudah dikerjakan,
-- dan bisa di-reset untuk dipakai lagi di proyek berikutnya.
CREATE TABLE IF NOT EXISTS checklists (
  id          SERIAL PRIMARY KEY,
  nama        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS checklist_items (
  id            SERIAL PRIMARY KEY,
  checklist_id  INTEGER NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
  teks          TEXT NOT NULL,
  selesai       BOOLEAN NOT NULL DEFAULT false,
  urutan        INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS checklist_items_checklist_id_idx
  ON checklist_items (checklist_id, urutan);

-- ===== Library referensi =====
-- Menyimpan library, animasi, atau alat yang ditemukan, lengkap dengan
-- deskripsi gunanya dan link video. Bisa dikelompokkan (mis. "Animasi").
CREATE TABLE IF NOT EXISTS resource_groups (
  id          SERIAL PRIMARY KEY,
  nama        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS resources (
  id          SERIAL PRIMARY KEY,
  nama        TEXT NOT NULL,
  deskripsi   TEXT NOT NULL DEFAULT '',
  link_video  TEXT NOT NULL DEFAULT '',
  group_id    INTEGER REFERENCES resource_groups(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS resources_group_id_idx ON resources (group_id);

-- ===== Draw belajar =====
-- Setiap gambar menempel pada satu entri (jalur belajar).
-- `label` + `judul` tampil sebagai daftar hasil draw, sedangkan isi kanvas
-- disimpan sebagai JSON (kumpulan goresan) agar bisa dibuka dan diedit lagi.
CREATE TABLE IF NOT EXISTS drawings (
  id          SERIAL PRIMARY KEY,
  entry_id    INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  label       TEXT NOT NULL DEFAULT '',
  judul       TEXT NOT NULL,
  data        JSONB NOT NULL DEFAULT '{"strokes":[]}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS drawings_entry_id_idx
  ON drawings (entry_id, updated_at DESC);
