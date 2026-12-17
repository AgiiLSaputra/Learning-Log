// Klien REST ke backend PostgreSQL (folder Backend/)
// Aplikasi tidak lagi memakai localStorage — semua data entri diambil dari database.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

// Bersihkan cache versi lama (localStorage) — mulai kosong, data diisi dari database
try {
  localStorage.removeItem('learninglog.entries.v1');
} catch {
  /* diabaikan */
}

async function http(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('server tidak merespons');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Daftar entri terbaru di atas (pengurutan juga dilakukan server)
  list: () => http('/entries'),
  // Tambah entri baru
  create: (data) => http('/entries', { method: 'POST', body: JSON.stringify(data) }),
  // Ubah entri berdasarkan id
  update: (id, data) => http(`/entries/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  // Hapus entri berdasarkan id
  remove: (id) => http(`/entries/${id}`, { method: 'DELETE' }),
  // Kelompok belajar: daftar + jumlah entri, tambah, hapus
  groups: {
    list: () => http('/groups'),
    create: (data) => http('/groups', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id) => http(`/groups/${id}`, { method: 'DELETE' }),
  },
  // Draw belajar: daftar ringkas (label + judul), buka kanvas, simpan, ubah, hapus
  drawings: {
    list: (entryId) => http(entryId ? `/drawings?entry_id=${entryId}` : '/drawings'),
    get: (id) => http(`/drawings/${id}`),
    create: (data) => http('/drawings', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => http(`/drawings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => http(`/drawings/${id}`, { method: 'DELETE' }),
  },
  // Checklist proyek: daftar (dengan poin), tambah, hapus, poin, reset centang
  checklists: {
    list: () => http('/checklists'),
    create: (data) => http('/checklists', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id) => http(`/checklists/${id}`, { method: 'DELETE' }),
    addItem: (id, data) =>
      http(`/checklists/${id}/items`, { method: 'POST', body: JSON.stringify(data) }),
    updateItem: (itemId, data) =>
      http(`/checklist-items/${itemId}`, { method: 'PUT', body: JSON.stringify(data) }),
    removeItem: (itemId) => http(`/checklist-items/${itemId}`, { method: 'DELETE' }),
    reset: (id) => http(`/checklists/${id}/reset`, { method: 'POST' }),
  },
  // Library referensi: daftar, tambah, ubah, hapus + kelompoknya
  resources: {
    list: () => http('/resources'),
    create: (data) => http('/resources', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) =>
      http(`/resources/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => http(`/resources/${id}`, { method: 'DELETE' }),
  },
  resourceGroups: {
    list: () => http('/resource-groups'),
    create: (data) =>
      http('/resource-groups', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id) => http(`/resource-groups/${id}`, { method: 'DELETE' }),
  },
};
