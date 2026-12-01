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
