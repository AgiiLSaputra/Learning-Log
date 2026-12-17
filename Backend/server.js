// Backend Learning Log — Node.js + Express + PostgreSQL (pg)
// API utama:
//   GET    /api/health    → cek server & koneksi database
//   GET    /api/entries   → semua entri (terbaru di atas)
//   POST   /api/entries   → tambah entri
//   PUT    /api/entries/:id → ubah entri
//   DELETE /api/entries/:id → hapus entri
//   GET    /api/groups    → semua kelompok + jumlah entri
//   POST   /api/groups    → tambah kelompok
//   DELETE /api/groups/:id → hapus kelompok (entri di dalamnya tetap ada)
//   GET    /api/checklists → semua checklist proyek + poin-poinnya
//   POST   /api/checklists → tambah checklist (opsional langsung dengan poin)
//   DELETE /api/checklists/:id → hapus checklist beserta poinnya
//   POST   /api/checklists/:id/items → tambah poin checklist
//   POST   /api/checklists/:id/reset → hapus semua centang (proyek baru)
//   PUT    /api/checklist-items/:id  → centang / ubah teks poin
//   DELETE /api/checklist-items/:id  → hapus poin
//   GET    /api/resources            → semua referensi library (terbaru di atas)
//   POST   /api/resources            → tambah referensi
//   PUT    /api/resources/:id        → ubah referensi
//   DELETE /api/resources/:id        → hapus referensi
//   GET    /api/resource-groups      → semua kelompok referensi + jumlah
//   POST   /api/resource-groups      → tambah kelompok referensi
//   DELETE /api/resource-groups/:id  → hapus kelompok (referensi tetap ada)
//   GET    /api/drawings?entry_id=   → daftar gambar belajar (label + judul)
//   GET    /api/drawings/:id         → satu gambar lengkap dengan isi kanvas
//   POST   /api/drawings             → simpan gambar baru ke sebuah entri
//   PUT    /api/drawings/:id         → perbarui gambar
//   DELETE /api/drawings/:id         → hapus gambar
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pool from './src/db.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const ALLOWED_STATUS = ['Sedang dipelajari', 'Selesai', 'Mau diulang'];

app.use(cors());
// Kanvas draw mengirim kumpulan goresan sebagai JSON — beri ruang lebih dari default 100kb
app.use(express.json({ limit: '10mb' }));

const FIELDS =
  'id, judul, tanggal::text AS tanggal, durasi, sumber, status, paham, dipelajari, bingung, tags, group_id, created_at';

// Bungkus handler agar error async otomatis diteruskan ke error middleware
const h = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res)).catch(next);
};

const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

// Sumber belajar: terima bentuk lama (string URL) maupun baru ({url, judul}),
// lalu samakan menjadi objek agar frontend selalu dapat satu label per tautan.
function sumberItem(s) {
  if (typeof s === 'string') {
    const url = s.trim();
    return url ? { url, judul: '' } : null;
  }
  const url = String(s?.url ?? '').trim();
  if (!url) return null;
  return { url, judul: String(s?.judul ?? '').trim() };
}

// Baris PostgreSQL → bentuk entri yang dipakai frontend
function rowToEntry(r) {
  return {
    id: r.id,
    judul: r.judul,
    tanggal: r.tanggal,
    durasi: r.durasi,
    sumber: (Array.isArray(r.sumber) ? r.sumber : []).map(sumberItem).filter(Boolean),
    status: r.status,
    paham: r.paham,
    dipelajari: r.dipelajari,
    bingung: r.bingung ?? '',
    tags: Array.isArray(r.tags) ? r.tags : [],
    group_id: r.group_id ?? null,
    createdAt: new Date(r.created_at).getTime(),
  };
}

// Validasi payload (FR-04/K-06: judul, tanggal, durasi, status, paham, ringkasan, tag)
function parseBody(body = {}) {
  const judul = String(body.judul ?? '').trim();
  const tanggal = String(body.tanggal ?? '').trim();
  const durasi = Math.round(Number(body.durasi));
  const paham = Math.round(Number(body.paham));
  const status = body.status;
  const dipelajari = String(body.dipelajari ?? '').trim();
  const bingung = String(body.bingung ?? '').trim();
  const tags = Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean) : [];
  const sumber = (Array.isArray(body.sumber) ? body.sumber : []).map(sumberItem).filter(Boolean);
  // Kelompok opsional: null = tidak masuk kelompok mana pun
  const groupIdRaw = body.group_id;
  const group_id =
    groupIdRaw === null || groupIdRaw === undefined || groupIdRaw === '' ? null : Number(groupIdRaw);

  if (!judul) throw httpError(400, 'Judul wajib diisi.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw httpError(400, 'Format tanggal tidak valid.');
  if (!Number.isFinite(durasi) || durasi <= 0) throw httpError(400, 'Durasi harus lebih dari 0 menit.');
  if (!ALLOWED_STATUS.includes(status)) throw httpError(400, 'Status tidak valid.');
  if (!Number.isFinite(paham) || paham < 1 || paham > 5) throw httpError(400, 'Tingkat paham harus 1-5.');
  if (!dipelajari) throw httpError(400, 'Rincian "apa yang dipelajari" wajib diisi.');
  if (tags.length === 0) throw httpError(400, 'Minimal satu tag.');
  if (group_id !== null && (!Number.isInteger(group_id) || group_id <= 0)) {
    throw httpError(400, 'Kelompok tidak valid.');
  }

  return { judul, tanggal, durasi, paham, status, dipelajari, bingung, tags, sumber, group_id };
}

// Health check — untuk memastikan server + database hidup
app.get(
  '/api/health',
  h(async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  }),
);

// Semua entri, terbaru di atas (K-8)
app.get(
  '/api/entries',
  h(async (_req, res) => {
    const { rows } = await pool.query(
      `SELECT ${FIELDS} FROM entries ORDER BY tanggal DESC, created_at DESC`,
    );
    res.json(rows.map(rowToEntry));
  }),
);

// Tambah entri
app.post(
  '/api/entries',
  h(async (req, res) => {
    const d = parseBody(req.body);
    const { rows } = await pool.query(
      `INSERT INTO entries (judul, tanggal, durasi, sumber, status, paham, dipelajari, bingung, tags, group_id)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9::jsonb, $10)
       RETURNING ${FIELDS}`,
      [d.judul, d.tanggal, d.durasi, JSON.stringify(d.sumber), d.status, d.paham, d.dipelajari, d.bingung, JSON.stringify(d.tags), d.group_id],
    );
    res.status(201).json(rowToEntry(rows[0]));
  }),
);

// Ubah entri
app.put(
  '/api/entries/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const d = parseBody(req.body);
    const { rows } = await pool.query(
      `UPDATE entries
       SET judul=$2, tanggal=$3, durasi=$4, sumber=$5::jsonb, status=$6, paham=$7, dipelajari=$8, bingung=$9, tags=$10::jsonb, group_id=$11
       WHERE id=$1
       RETURNING ${FIELDS}`,
      [id, d.judul, d.tanggal, d.durasi, JSON.stringify(d.sumber), d.status, d.paham, d.dipelajari, d.bingung, JSON.stringify(d.tags), d.group_id],
    );
    if (rows.length === 0) throw httpError(404, 'Entri tidak ditemukan.');
    res.json(rowToEntry(rows[0]));
  }),
);

// Hapus entri
app.delete(
  '/api/entries/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const { rows } = await pool.query(`DELETE FROM entries WHERE id=$1 RETURNING id`, [id]);
    if (rows.length === 0) throw httpError(404, 'Entri tidak ditemukan.');
    res.json({ ok: true });
  }),
);

// ===== Kelompok belajar =====
// Semua kelompok + jumlah entri di dalamnya
app.get(
  '/api/groups',
  h(async (_req, res) => {
    const { rows } = await pool.query(
      `SELECT g.id, g.nama, g.created_at, COUNT(e.id)::int AS jumlah
       FROM groups g
       LEFT JOIN entries e ON e.group_id = g.id
       GROUP BY g.id
       ORDER BY g.created_at ASC`,
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        jumlah: r.jumlah,
        createdAt: new Date(r.created_at).getTime(),
      })),
    );
  }),
);

// Tambah kelompok
app.post(
  '/api/groups',
  h(async (req, res) => {
    const nama = String(req.body?.nama ?? '').trim();
    if (!nama) throw httpError(400, 'Nama kelompok wajib diisi.');
    const { rows } = await pool.query(
      `INSERT INTO groups (nama) VALUES ($1) RETURNING id, nama, created_at`,
      [nama],
    );
    res.status(201).json({
      id: rows[0].id,
      nama: rows[0].nama,
      jumlah: 0,
      createdAt: new Date(rows[0].created_at).getTime(),
    });
  }),
);

// Hapus kelompok — entri di dalamnya tidak ikut terhapus (group_id menjadi null)
app.delete(
  '/api/groups/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const { rows } = await pool.query(`DELETE FROM groups WHERE id=$1 RETURNING id`, [id]);
    if (rows.length === 0) throw httpError(404, 'Kelompok tidak ditemukan.');
    res.json({ ok: true });
  }),
);

// ===== Checklist proyek =====
const CHECKLIST_ITEM_FIELDS = 'id, checklist_id, teks, selesai, urutan, created_at';

function rowToChecklistItem(r) {
  return {
    id: r.id,
    checklistId: r.checklist_id,
    teks: r.teks,
    selesai: r.selesai,
  };
}

async function loadChecklist(id) {
  const { rows } = await pool.query(
    'SELECT id, nama, created_at FROM checklists WHERE id=$1',
    [id],
  );
  if (rows.length === 0) return null;
  const { rows: items } = await pool.query(
    `SELECT ${CHECKLIST_ITEM_FIELDS} FROM checklist_items
     WHERE checklist_id=$1 ORDER BY urutan ASC, id ASC`,
    [id],
  );
  return {
    id: rows[0].id,
    nama: rows[0].nama,
    createdAt: new Date(rows[0].created_at).getTime(),
    items: items.map(rowToChecklistItem),
  };
}

async function loadAllChecklists() {
  const { rows: lists } = await pool.query(
    'SELECT id, nama, created_at FROM checklists ORDER BY created_at ASC',
  );
  const { rows: items } = await pool.query(
    `SELECT ${CHECKLIST_ITEM_FIELDS} FROM checklist_items ORDER BY urutan ASC, id ASC`,
  );
  const byId = new Map(
    lists.map((r) => [
      r.id,
      {
        id: r.id,
        nama: r.nama,
        createdAt: new Date(r.created_at).getTime(),
        items: [],
      },
    ]),
  );
  items.forEach((r) => {
    const list = byId.get(r.checklist_id);
    if (list) list.items.push(rowToChecklistItem(r));
  });
  return [...byId.values()];
}

// Semua checklist + poinnya
app.get(
  '/api/checklists',
  h(async (_req, res) => {
    res.json(await loadAllChecklists());
  }),
);

// Tambah checklist — boleh sekaligus mengirim daftar poin awal
app.post(
  '/api/checklists',
  h(async (req, res) => {
    const nama = String(req.body?.nama ?? '').trim();
    if (!nama) throw httpError(400, 'Nama checklist wajib diisi.');
    const items = Array.isArray(req.body?.items)
      ? req.body.items.map((t) => String(t).trim()).filter(Boolean)
      : [];

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        'INSERT INTO checklists (nama) VALUES ($1) RETURNING id',
        [nama],
      );
      const id = rows[0].id;
      for (let i = 0; i < items.length; i += 1) {
        await client.query(
          'INSERT INTO checklist_items (checklist_id, teks, urutan) VALUES ($1, $2, $3)',
          [id, items[i], i],
        );
      }
      await client.query('COMMIT');
      res.status(201).json(await loadChecklist(id));
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }),
);

// Hapus checklist — poin-poinnya ikut terhapus lewat ON DELETE CASCADE
app.delete(
  '/api/checklists/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const { rows } = await pool.query('DELETE FROM checklists WHERE id=$1 RETURNING id', [id]);
    if (rows.length === 0) throw httpError(404, 'Checklist tidak ditemukan.');
    res.json({ ok: true });
  }),
);

// Tambah satu poin ke checklist
app.post(
  '/api/checklists/:id/items',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const teks = String(req.body?.teks ?? '').trim();
    if (!teks) throw httpError(400, 'Teks poin checklist wajib diisi.');

    const cek = await pool.query('SELECT 1 FROM checklists WHERE id=$1', [id]);
    if (cek.rows.length === 0) throw httpError(404, 'Checklist tidak ditemukan.');

    const { rows: urut } = await pool.query(
      'SELECT COALESCE(MAX(urutan), -1) + 1 AS next FROM checklist_items WHERE checklist_id=$1',
      [id],
    );
    const { rows } = await pool.query(
      `INSERT INTO checklist_items (checklist_id, teks, urutan)
       VALUES ($1, $2, $3) RETURNING ${CHECKLIST_ITEM_FIELDS}`,
      [id, teks, urut[0].next],
    );
    res.status(201).json(rowToChecklistItem(rows[0]));
  }),
);

// Reset semua centang — dipakai saat mulai proyek baru
app.post(
  '/api/checklists/:id/reset',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const cek = await pool.query('SELECT 1 FROM checklists WHERE id=$1', [id]);
    if (cek.rows.length === 0) throw httpError(404, 'Checklist tidak ditemukan.');
    await pool.query('UPDATE checklist_items SET selesai=false WHERE checklist_id=$1', [id]);
    res.json(await loadChecklist(id));
  }),
);

// Centang / batalkan centang, atau ubah teks poin
app.put(
  '/api/checklist-items/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');

    const sets = [];
    const values = [id];
    if (req.body?.teks !== undefined) {
      const teks = String(req.body.teks).trim();
      if (!teks) throw httpError(400, 'Teks poin checklist wajib diisi.');
      values.push(teks);
      sets.push(`teks=$${values.length}`);
    }
    if (req.body?.selesai !== undefined) {
      values.push(req.body.selesai === true || req.body.selesai === 'true');
      sets.push(`selesai=$${values.length}`);
    }
    if (sets.length === 0) throw httpError(400, 'Tidak ada perubahan yang dikirim.');

    const { rows } = await pool.query(
      `UPDATE checklist_items SET ${sets.join(', ')} WHERE id=$1
       RETURNING ${CHECKLIST_ITEM_FIELDS}`,
      values,
    );
    if (rows.length === 0) throw httpError(404, 'Poin checklist tidak ditemukan.');
    res.json(rowToChecklistItem(rows[0]));
  }),
);

// Hapus satu poin checklist
app.delete(
  '/api/checklist-items/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const { rows } = await pool.query(
      'DELETE FROM checklist_items WHERE id=$1 RETURNING id',
      [id],
    );
    if (rows.length === 0) throw httpError(404, 'Poin checklist tidak ditemukan.');
    res.json({ ok: true });
  }),
);

// ===== Draw belajar =====
// Gambar menempel pada entri; daftar hanya mengirim label + judul (ringan),
// sedangkan isi kanvas diambil saat gambar dibuka kembali.
const DRAWING_LITE_FIELDS = 'id, entry_id, label, judul, created_at, updated_at';
const DRAWING_FIELDS = `${DRAWING_LITE_FIELDS}, data`;

function rowToDrawingLite(r) {
  return {
    id: r.id,
    entryId: r.entry_id,
    label: r.label ?? '',
    judul: r.judul,
    createdAt: new Date(r.created_at).getTime(),
    updatedAt: new Date(r.updated_at).getTime(),
  };
}

function rowToDrawing(r) {
  return { ...rowToDrawingLite(r), data: r.data ?? { strokes: [] } };
}

// Validasi + rapikan isi kanvas: [{ color, width, erase, points: [{x, y}] }]
function parseDrawing(body = {}) {
  const label = String(body.label ?? '').trim();
  const judul = String(body.judul ?? '').trim();
  const data = body.data;

  if (!judul) throw httpError(400, 'Judul draw wajib diisi.');
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.strokes)) {
    throw httpError(400, 'Isi kanvas tidak valid.');
  }
  if (JSON.stringify(data).length > 8_000_000) throw httpError(413, 'Gambar terlalu besar.');

  const strokes = data.strokes
    .filter((s) => s && Array.isArray(s.points))
    .map((s) => ({
      color: String(s.color ?? '#111116'),
      width: Math.min(60, Math.max(1, Number(s.width) || 3)),
      erase: Boolean(s.erase),
      points: s.points
        .filter((p) => Number.isFinite(Number(p?.x)) && Number.isFinite(Number(p?.y)))
        .map((p) => ({ x: Number(p.x), y: Number(p.y) })),
    }))
    .filter((s) => s.points.length > 0);

  return { label, judul, data: { strokes } };
}

// Daftar gambar — bisa difilter per entri
app.get(
  '/api/drawings',
  h(async (req, res) => {
    if (req.query.entry_id !== undefined) {
      const entryId = Number(req.query.entry_id);
      if (!Number.isInteger(entryId) || entryId <= 0) throw httpError(400, 'ID entri tidak valid.');
      const { rows } = await pool.query(
        `SELECT ${DRAWING_LITE_FIELDS} FROM drawings
         WHERE entry_id=$1 ORDER BY updated_at DESC, id DESC`,
        [entryId],
      );
      return res.json(rows.map(rowToDrawingLite));
    }
    const { rows } = await pool.query(
      `SELECT ${DRAWING_LITE_FIELDS} FROM drawings ORDER BY updated_at DESC, id DESC`,
    );
    res.json(rows.map(rowToDrawingLite));
  }),
);

// Satu gambar lengkap dengan isi kanvas — dipakai saat membuka kembali
app.get(
  '/api/drawings/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const { rows } = await pool.query(`SELECT ${DRAWING_FIELDS} FROM drawings WHERE id=$1`, [id]);
    if (rows.length === 0) throw httpError(404, 'Gambar tidak ditemukan.');
    res.json(rowToDrawing(rows[0]));
  }),
);

// Simpan gambar baru ke sebuah entri (jalur belajar)
app.post(
  '/api/drawings',
  h(async (req, res) => {
    const entryId = Number(req.body?.entry_id);
    if (!Number.isInteger(entryId) || entryId <= 0) throw httpError(400, 'Entri tidak valid.');
    const cek = await pool.query('SELECT 1 FROM entries WHERE id=$1', [entryId]);
    if (cek.rows.length === 0) throw httpError(404, 'Entri tidak ditemukan.');

    const d = parseDrawing(req.body);
    const { rows } = await pool.query(
      `INSERT INTO drawings (entry_id, label, judul, data)
       VALUES ($1, $2, $3, $4::jsonb) RETURNING ${DRAWING_FIELDS}`,
      [entryId, d.label, d.judul, JSON.stringify(d.data)],
    );
    res.status(201).json(rowToDrawing(rows[0]));
  }),
);

// Perbarui gambar yang sudah ada
app.put(
  '/api/drawings/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const d = parseDrawing(req.body);
    const { rows } = await pool.query(
      `UPDATE drawings
       SET label=$2, judul=$3, data=$4::jsonb, updated_at=now()
       WHERE id=$1 RETURNING ${DRAWING_FIELDS}`,
      [id, d.label, d.judul, JSON.stringify(d.data)],
    );
    if (rows.length === 0) throw httpError(404, 'Gambar tidak ditemukan.');
    res.json(rowToDrawing(rows[0]));
  }),
);

// Hapus gambar
app.delete(
  '/api/drawings/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const { rows } = await pool.query('DELETE FROM drawings WHERE id=$1 RETURNING id', [id]);
    if (rows.length === 0) throw httpError(404, 'Gambar tidak ditemukan.');
    res.json({ ok: true });
  }),
);

// ===== Library referensi =====
function rowToResource(r) {
  return {
    id: r.id,
    nama: r.nama,
    deskripsi: r.deskripsi ?? '',
    link_video: r.link_video ?? '',
    group_id: r.group_id ?? null,
    createdAt: new Date(r.created_at).getTime(),
  };
}

function parseResourceBody(body = {}) {
  const nama = String(body.nama ?? '').trim();
  const deskripsi = String(body.deskripsi ?? '').trim();
  const link_video = String(body.link_video ?? '').trim();
  const groupRaw = body.group_id;
  const group_id =
    groupRaw === null || groupRaw === undefined || groupRaw === '' ? null : Number(groupRaw);

  if (!nama) throw httpError(400, 'Nama referensi wajib diisi.');
  // Hanya http(s) agar tautan aman dipakai di atribut href.
  if (link_video && !/^https?:\/\//i.test(link_video)) {
    throw httpError(400, 'Link video harus diawali http:// atau https://.');
  }
  if (group_id !== null && (!Number.isInteger(group_id) || group_id <= 0)) {
    throw httpError(400, 'Kelompok referensi tidak valid.');
  }
  return { nama, deskripsi, link_video, group_id };
}

async function ensureResourceGroup(group_id) {
  if (group_id === null) return;
  const { rows } = await pool.query('SELECT 1 FROM resource_groups WHERE id=$1', [group_id]);
  if (rows.length === 0) throw httpError(400, 'Kelompok referensi tidak ditemukan.');
}

// Semua referensi, terbaru di atas
app.get(
  '/api/resources',
  h(async (_req, res) => {
    const { rows } = await pool.query(
      `SELECT id, nama, deskripsi, link_video, group_id, created_at
       FROM resources ORDER BY created_at DESC, id DESC`,
    );
    res.json(rows.map(rowToResource));
  }),
);

// Tambah referensi
app.post(
  '/api/resources',
  h(async (req, res) => {
    const d = parseResourceBody(req.body);
    await ensureResourceGroup(d.group_id);
    const { rows } = await pool.query(
      `INSERT INTO resources (nama, deskripsi, link_video, group_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nama, deskripsi, link_video, group_id, created_at`,
      [d.nama, d.deskripsi, d.link_video, d.group_id],
    );
    res.status(201).json(rowToResource(rows[0]));
  }),
);

// Ubah referensi
app.put(
  '/api/resources/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const d = parseResourceBody(req.body);
    await ensureResourceGroup(d.group_id);
    const { rows } = await pool.query(
      `UPDATE resources
       SET nama=$2, deskripsi=$3, link_video=$4, group_id=$5
       WHERE id=$1
       RETURNING id, nama, deskripsi, link_video, group_id, created_at`,
      [id, d.nama, d.deskripsi, d.link_video, d.group_id],
    );
    if (rows.length === 0) throw httpError(404, 'Referensi tidak ditemukan.');
    res.json(rowToResource(rows[0]));
  }),
);

// Hapus referensi
app.delete(
  '/api/resources/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const { rows } = await pool.query('DELETE FROM resources WHERE id=$1 RETURNING id', [id]);
    if (rows.length === 0) throw httpError(404, 'Referensi tidak ditemukan.');
    res.json({ ok: true });
  }),
);

// Semua kelompok referensi + jumlah referensi di dalamnya
app.get(
  '/api/resource-groups',
  h(async (_req, res) => {
    const { rows } = await pool.query(
      `SELECT g.id, g.nama, g.created_at, COUNT(r.id)::int AS jumlah
       FROM resource_groups g
       LEFT JOIN resources r ON r.group_id = g.id
       GROUP BY g.id
       ORDER BY g.created_at ASC`,
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        jumlah: r.jumlah,
        createdAt: new Date(r.created_at).getTime(),
      })),
    );
  }),
);

// Tambah kelompok referensi
app.post(
  '/api/resource-groups',
  h(async (req, res) => {
    const nama = String(req.body?.nama ?? '').trim();
    if (!nama) throw httpError(400, 'Nama kelompok wajib diisi.');
    const { rows } = await pool.query(
      'INSERT INTO resource_groups (nama) VALUES ($1) RETURNING id, nama, created_at',
      [nama],
    );
    res.status(201).json({
      id: rows[0].id,
      nama: rows[0].nama,
      jumlah: 0,
      createdAt: new Date(rows[0].created_at).getTime(),
    });
  }),
);

// Hapus kelompok referensi — referensinya tetap ada tanpa kelompok
app.delete(
  '/api/resource-groups/:id',
  h(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'ID tidak valid.');
    const { rows } = await pool.query(
      'DELETE FROM resource_groups WHERE id=$1 RETURNING id',
      [id],
    );
    if (rows.length === 0) throw httpError(404, 'Kelompok referensi tidak ditemukan.');
    res.json({ ok: true });
  }),
);

// Middleware error terakhir
app.use((err, _req, res, _next) => {
  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error('[server] error:', err.message);
  res.status(500).json({ error: 'Terjadi kesalahan di server.' });
});

app.listen(PORT, () => {
  console.log(`✔ Backend Learning Log berjalan di http://localhost:${PORT}`);
  console.log(`  DB: ${process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/:[^:@/]+@/, ':***@') : '(DATABASE_URL belum diisi)'}`);
});
