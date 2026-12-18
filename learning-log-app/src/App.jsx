import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { api } from './lib/api.js';
import Dashboard from './components/Dashboard.jsx';
import EntriesPage from './components/EntriesPage.jsx';
import EntryDetail from './components/EntryDetail.jsx';
import GroupsPage from './components/GroupsPage.jsx';
import ChecklistPage from './components/ChecklistPage.jsx';
import LibraryPage from './components/LibraryPage.jsx';
import DrawPage from './components/DrawPage.jsx';
import EntryForm from './components/EntryForm.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import {
  SearchIcon,
  DashboardIcon,
  BookIcon,
  FolderIcon,
  ChecklistIcon,
  LibraryIcon,
  NavGridIcon,
  NavBookIcon,
  NavFolderIcon,
  NavChecklistIcon,
  NavLibraryIcon,
  NavPlusIcon,
} from './components/icons.jsx';

// Elemen aktif di navigasi memakai nama yang sama antar halaman, sehingga
// browser bisa menggeser lingkaran gelapnya dengan animasi shared element.
const navPillStyle = (aktif, nama) => (aktif ? { viewTransitionName: nama } : undefined);

// Rute sederhana berbasis hash (tanpa library):
//   #/            → dashboard
//   #/entries     → daftar catatan
//   #/entries/:id → detail satu catatan
//   #/groups      → daftar kelompok
//   #/groups/:id  → isi satu kelompok
//   #/checklists  → daftar checklist proyek
//   #/checklists/:id → poin satu checklist
//   #/library     → daftar referensi library
//   #/library/:id → detail satu referensi
//   #/draw/:entryId → kanvas draw baru untuk satu entri
//   #/draw/:entryId/:drawingId → buka gambar yang sudah tersimpan
function readRoute(hash = window.location.hash) {
  const raw = hash.replace(/^#\/?/, '');
  const [section, id, sub] = raw.split('/');
  if (section === 'entries') {
    const n = Number(id);
    if (id && Number.isInteger(n) && n > 0) return { name: 'entry', id: n };
    return { name: 'entries' };
  }
  if (section === 'groups') {
    const n = Number(id);
    if (id && Number.isInteger(n) && n > 0) return { name: 'group', id: n };
    return { name: 'groups' };
  }
  if (section === 'checklists') {
    const n = Number(id);
    if (id && Number.isInteger(n) && n > 0) return { name: 'checklist', id: n };
    return { name: 'checklists' };
  }
  if (section === 'library') {
    const n = Number(id);
    if (id && Number.isInteger(n) && n > 0) return { name: 'resource', id: n };
    return { name: 'library' };
  }
  if (section === 'draw') {
    const entryId = Number(id);
    const drawingId = Number(sub);
    if (id && Number.isInteger(entryId) && entryId > 0) {
      return {
        name: 'draw',
        entryId,
        drawingId: sub && Number.isInteger(drawingId) && drawingId > 0 ? drawingId : null,
      };
    }
    return { name: 'entries' };
  }
  return { name: 'dashboard' };
}

export default function App() {
  // Mulai kosong — entri diisi oleh pengguna, tersimpan di PostgreSQL
  const [entries, setEntries] = useState([]);
  const [groups, setGroups] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [resources, setResources] = useState([]);
  const [resourceGroups, setResourceGroups] = useState([]);
  const [drawings, setDrawings] = useState([]);
  const [loadingDb, setLoadingDb] = useState(true);
  const [dbError, setDbError] = useState('');
  const [route, setRoute] = useState(readRoute);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ tag: '', status: '', range: 'all' });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // null = baru
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteGroupTarget, setDeleteGroupTarget] = useState(null);
  const [deleteChecklistTarget, setDeleteChecklistTarget] = useState(null);
  const [deleteResourceTarget, setDeleteResourceTarget] = useState(null);
  const [deleteResourceGroupTarget, setDeleteResourceGroupTarget] = useState(null);
  // Kartu yang baru ditutup dari detail — tampil tanpa Reveal agar transisi balik mulus
  const [kembaliResourceId, setKembaliResourceId] = useState(null);
  const [actionError, setActionError] = useState('');

  // Muat entri dari database via backend saat aplikasi dibuka
  useEffect(() => {
    let alive = true;
    api
      .list()
      .then((list) => {
        if (!alive) return;
        setEntries(list);
        setDbError('');
      })
      .catch(() => {
        if (alive) setDbError('Tidak bisa terhubung ke server backend. Nyalakan PostgreSQL & folder Backend.');
      })
      .finally(() => {
        if (alive) setLoadingDb(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Muat daftar kelompok belajar
  useEffect(() => {
    let alive = true;
    api.groups
      .list()
      .then((list) => {
        if (alive) setGroups(list);
      })
      .catch(() => {
        /* error koneksi sudah ditampilkan dari pemuatan entri */
      });
    return () => {
      alive = false;
    };
  }, []);

  // Muat daftar gambar belajar (hanya label + judul; isi kanvas diambil saat dibuka)
  useEffect(() => {
    let alive = true;
    api.drawings
      .list()
      .then((list) => {
        if (alive) setDrawings(list);
      })
      .catch(() => {
        /* error koneksi sudah ditampilkan dari pemuatan entri */
      });
    return () => {
      alive = false;
    };
  }, []);

  // Muat checklist proyek beserta poin-poinnya
  useEffect(() => {
    let alive = true;
    api.checklists
      .list()
      .then((list) => {
        if (alive) setChecklists(list);
      })
      .catch(() => {
        /* error koneksi sudah ditampilkan dari pemuatan entri */
      });
    return () => {
      alive = false;
    };
  }, []);

  // Muat library referensi beserta kelompoknya
  useEffect(() => {
    let alive = true;
    api.resources
      .list()
      .then((list) => {
        if (alive) setResources(list);
      })
      .catch(() => {
        /* error koneksi sudah ditampilkan dari pemuatan entri */
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    api.resourceGroups
      .list()
      .then((list) => {
        if (alive) setResourceGroups(list);
      })
      .catch(() => {
        /* error koneksi sudah ditampilkan dari pemuatan entri */
      });
    return () => {
      alive = false;
    };
  }, []);

  // Sinkronkan rute dengan hash URL agar tombol back browser ikut bekerja
  useEffect(() => {
    const onHashChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Setiap pindah halaman mulai dari atas, supaya detail entri tidak
  // terbuka dalam posisi scroll dari halaman sebelumnya
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [route.name, route.id]);

  // Pindah halaman = ubah hash. Hash yang sama tidak memicu hashchange,
  // jadi route di-set langsung untuk kasus itu.
  // Bila browser mendukung View Transitions, perubahan route dibungkus
  // startViewTransition agar elemen bernama sama (nav aktif, kartu → detail)
  // dianimasikan sebagai shared element.
  const go = (hash) => {
    setActionError('');
    const next = readRoute(hash);
    const commit = () => {
      setRoute(next);
      if (window.location.hash !== hash) window.location.hash = hash;
    };
    const kurangiGerak =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition === 'function' && !kurangiGerak) {
      document.startViewTransition(() => flushSync(commit));
    } else {
      commit();
    }
  };

  // Fokus pada tanggal default: entri baru selalu pakai tanggal hari ini
  const openNewForm = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEditForm = (entry) => {
    setEditing(entry);
    setFormOpen(true);
  };

  const handleSearch = (value) => {
    setQuery(value);
    // Mengetik di pencarian langsung membawa pengguna ke daftar entri
    if (value && route.name === 'dashboard') go('#/entries');
  };

  // Simpan entri ke database (tambah baru / ubah)
  const submitEntry = async (data) => {
    try {
      if (editing?.id) {
        const updated = await api.update(editing.id, data);
        setEntries((prev) => prev.map((e) => (e.id === editing.id ? updated : e)));
      } else {
        const created = await api.create(data);
        setEntries((prev) => [...prev, created]);
      }
      setEditing(null);
      setFormOpen(false);
      setActionError('');
    } catch (err) {
      // Form tetap terbuka agar isian tidak hilang
      setActionError(`Gagal menyimpan entri: ${err.message}`);
    }
  };

  // Hapus entri dari database (setelah konfirmasi K-15)
  const confirmDelete = async () => {
    try {
      await api.remove(deleteTarget.id);
      setEntries((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      // Gambar milik entri ikut terhapus di database (ON DELETE CASCADE)
      setDrawings((prev) => prev.filter((d) => d.entryId !== deleteTarget.id));
      // Jika entri yang dihapus sedang dibuka di halaman detail, kembali ke daftar
      if (route.name === 'entry' && route.id === deleteTarget.id) go('#/entries');
      setDeleteTarget(null);
      setActionError('');
    } catch (err) {
      setDeleteTarget(null);
      setActionError(`Gagal menghapus entri: ${err.message}`);
    }
  };

  // ===== Kelompok belajar =====
  // Buat kelompok baru — daftar diperbarui langsung tanpa memuat ulang halaman
  const createGroup = async (nama) => {
    const created = await api.groups.create({ nama });
    setGroups((prev) => [...prev, created]);
    return created;
  };

  // Hapus kelompok memakai dialog aplikasi (bukan confirm bawaan browser);
  // entri di dalamnya tetap tersimpan (menjadi tanpa kelompok)
  const requestDeleteGroup = (group) => setDeleteGroupTarget(group);

  const confirmDeleteGroup = async () => {
    const group = deleteGroupTarget;
    if (!group) return;
    try {
      await api.groups.remove(group.id);
      setGroups((prev) => prev.filter((g) => g.id !== group.id));
      setEntries((prev) =>
        prev.map((e) => (e.group_id === group.id ? { ...e, group_id: null } : e)),
      );
      if (route.name === 'group' && route.id === group.id) go('#/groups');
      setActionError('');
    } catch (err) {
      setActionError(`Gagal menghapus kelompok: ${err.message}`);
    } finally {
      setDeleteGroupTarget(null);
    }
  };

  // Masukkan / keluarkan entri dari sebuah kelompok (groupId null = keluarkan)
  const assignEntryToGroup = async (entry, groupId) => {
    const updated = await api.update(entry.id, {
      judul: entry.judul,
      tanggal: entry.tanggal,
      durasi: entry.durasi,
      sumber: entry.sumber,
      status: entry.status,
      paham: entry.paham,
      dipelajari: entry.dipelajari,
      bingung: entry.bingung,
      tags: entry.tags,
      group_id: groupId,
    });
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    return updated;
  };

  // ===== Checklist proyek =====
  // Buat checklist baru — poin-poinnya ditambahkan di halaman detail
  const createChecklist = async (nama) => {
    const created = await api.checklists.create({ nama });
    setChecklists((prev) => [...prev, created]);
    return created;
  };

  const requestDeleteChecklist = (checklist) => setDeleteChecklistTarget(checklist);

  const confirmDeleteChecklist = async () => {
    const checklist = deleteChecklistTarget;
    if (!checklist) return;
    try {
      await api.checklists.remove(checklist.id);
      setChecklists((prev) => prev.filter((c) => c.id !== checklist.id));
      if (route.name === 'checklist' && route.id === checklist.id) go('#/checklists');
      setActionError('');
    } catch (err) {
      setActionError(`Gagal menghapus checklist: ${err.message}`);
    } finally {
      setDeleteChecklistTarget(null);
    }
  };

  // Ganti satu poin di dalam checklist tertentu (tanpa memuat ulang semua)
  const replaceChecklistItem = (checklistId, item) => {
    setChecklists((prev) =>
      prev.map((c) =>
        c.id === checklistId
          ? { ...c, items: c.items.map((i) => (i.id === item.id ? item : i)) }
          : c,
      ),
    );
  };

  const addChecklistItem = async (checklistId, teks) => {
    const item = await api.checklists.addItem(checklistId, { teks });
    setChecklists((prev) =>
      prev.map((c) => (c.id === checklistId ? { ...c, items: [...c.items, item] } : c)),
    );
    return item;
  };

  // Centang / batalkan centang satu poin
  const toggleChecklistItem = async (checklistId, item) => {
    const updated = await api.checklists.updateItem(item.id, { selesai: !item.selesai });
    replaceChecklistItem(checklistId, updated);
    return updated;
  };

  const deleteChecklistItem = async (checklistId, itemId) => {
    await api.checklists.removeItem(itemId);
    setChecklists((prev) =>
      prev.map((c) =>
        c.id === checklistId
          ? { ...c, items: c.items.filter((i) => i.id !== itemId) }
          : c,
      ),
    );
  };

  // Hapus semua centang — dipakai saat mulai proyek baru
  const resetChecklist = async (checklistId) => {
    const updated = await api.checklists.reset(checklistId);
    setChecklists((prev) => prev.map((c) => (c.id === checklistId ? updated : c)));
    return updated;
  };

  // ===== Library referensi =====
  // Simpan referensi baru — tampil paling atas karena server mengurutkan terbaru
  const createResource = async (data) => {
    const created = await api.resources.create(data);
    setResources((prev) => [created, ...prev]);
    return created;
  };

  const updateResource = async (id, data) => {
    const updated = await api.resources.update(id, data);
    setResources((prev) => prev.map((r) => (r.id === id ? updated : r)));
    return updated;
  };

  const requestDeleteResource = (resource) => setDeleteResourceTarget(resource);

  const confirmDeleteResource = async () => {
    const resource = deleteResourceTarget;
    if (!resource) return;
    try {
      await api.resources.remove(resource.id);
      setResources((prev) => prev.filter((r) => r.id !== resource.id));
      if (route.name === 'resource' && route.id === resource.id) go('#/library');
      setActionError('');
    } catch (err) {
      setActionError(`Gagal menghapus referensi: ${err.message}`);
    } finally {
      setDeleteResourceTarget(null);
    }
  };

  // Buat kelompok referensi baru (mis. "Animasi")
  const createResourceGroup = async (nama) => {
    const created = await api.resourceGroups.create({ nama });
    setResourceGroups((prev) => [...prev, created]);
    return created;
  };

  const requestDeleteResourceGroup = (group) => setDeleteResourceGroupTarget(group);

  // Hapus kelompok — referensinya tetap tersimpan tanpa kelompok
  const confirmDeleteResourceGroup = async () => {
    const group = deleteResourceGroupTarget;
    if (!group) return;
    try {
      await api.resourceGroups.remove(group.id);
      setResourceGroups((prev) => prev.filter((g) => g.id !== group.id));
      setResources((prev) =>
        prev.map((r) => (r.group_id === group.id ? { ...r, group_id: null } : r)),
      );
      setActionError('');
    } catch (err) {
      setActionError(`Gagal menghapus kelompok referensi: ${err.message}`);
    } finally {
      setDeleteResourceGroupTarget(null);
    }
  };

  // ===== Draw belajar =====
  // Gambar selalu terikat ke satu entri; buka kanvas kosong atau gambar tersimpan.
  const openDraw = (entryId, drawingId = null) => {
    go(drawingId ? `#/draw/${entryId}/${drawingId}` : `#/draw/${entryId}`);
  };

  const handleDrawingSaved = (saved) => {
    const lite = {
      id: saved.id,
      entryId: saved.entryId,
      label: saved.label,
      judul: saved.judul,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
    setDrawings((prev) => {
      const ada = prev.some((d) => d.id === saved.id);
      return ada ? prev.map((d) => (d.id === saved.id ? lite : d)) : [lite, ...prev];
    });
    // Setelah simpan, kembali ke catatan agar hasil draw langsung terlihat di daftar
    go(`#/entries/${saved.entryId}`);
  };

  const handleDrawingDeleted = (id) => {
    setDrawings((prev) => prev.filter((d) => d.id !== id));
    if (route.name === 'draw') go(`#/entries/${route.entryId}`);
  };

  const isDashboard = route.name === 'dashboard';
  const isEntryDetail = route.name === 'entry';
  const isDraw = route.name === 'draw';
  const isEntries = route.name === 'entries' || isEntryDetail || isDraw;
  const isGroups = route.name === 'groups' || route.name === 'group';
  const isChecklists = route.name === 'checklists' || route.name === 'checklist';
  const isLibrary = route.name === 'library' || route.name === 'resource';
  // Tombol tambah entri hanya tampil di halaman Dashboard dan Catatan belajar kamu
  const showAddEntry = isDashboard || route.name === 'entries';

  return (
    <div className="relative overflow-x-hidden antialiased min-h-screen flex flex-col">
      {/* Panel aplikasi — full screen, tanpa wallpaper */}
      <main className="relative z-10 flex-1 w-full min-h-screen bg-[#FEFEFE] flex flex-col justify-between p-5 pb-28 md:p-7 md:pb-8">
        {/* Header: mobile = logo tengah saja; desktop = search + logo + CTA */}
        <header className="w-full flex items-center justify-center md:grid md:grid-cols-3 md:items-center z-20 pb-2">
          {/* Pencarian judul entri (FR-06) — hanya desktop; di mobile pencarian lewat halaman entri */}
          <div className="hidden md:flex items-center gap-2 md:justify-self-start" data-purpose="search-container">
            <div className="relative flex items-center">
              <button
                aria-label="Cari"
                type="button"
                tabIndex={-1}
                className="absolute left-1 w-8 h-8 rounded-full bg-onyx flex items-center justify-center text-white shadow-sm pointer-events-none"
              >
                <SearchIcon />
              </button>
              <input
                type="text"
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Cari judul entri..."
                className="pl-11 pr-4 py-2 w-56 md:w-72 text-xs md:text-sm bg-[#F4F4F9] text-charcoal placeholder-muted rounded-full border-none focus:outline-none focus:ring-2 focus:ring-onyx/20 transition-all font-medium"
              />
            </div>
          </div>

          {/* Logo Learning Log (aset LogoLL.png) */}
          <div className="text-center select-none md:col-start-2 md:justify-self-center" data-purpose="brand-logo">
            <img src="/LogoLL.png" alt="Learning Log" className="h-11 w-auto mx-auto" draggable="false" />
          </div>

          {/* CTA: Tambah Entri (FR-01) — hanya desktop, hanya di Dashboard & Catatan belajar kamu */}
          <div
            className="hidden md:flex items-center md:col-start-3 md:justify-self-end"
            data-purpose="action-button-group"
          >
            {showAddEntry && (
              <button
                type="button"
                onClick={openNewForm}
                className="bg-limeAccent text-charcoal font-semibold text-xs md:text-sm px-5 py-2.5 rounded-full hover:brightness-105 active:scale-95 transition-all shadow-sm flex items-center gap-1.5"
              >
                <span className="text-base leading-none font-bold">+</span>
                <span>Tambah Entri</span>
              </button>
            )}
          </div>
        </header>

        {/* Banner status koneksi database */}
        {dbError && (
          <div className="mt-1 mb-2 rounded-2xl bg-[#FFF4EC] border border-[#F5D3B8] px-4 py-2.5 text-xs text-[#8A4B16] font-medium">
            ⚠️ {dbError}
          </div>
        )}

        {/* Pesan gagal aksi (pengganti alert bawaan browser) */}
        {actionError && (
          <div className="mt-1 mb-2 rounded-2xl bg-[#FFF4EC] border border-[#F5D3B8] px-4 py-2.5 text-xs text-[#8A4B16] font-medium flex items-center gap-3">
            <span className="flex-1">⚠️ {actionError}</span>
            <button
              type="button"
              onClick={() => setActionError('')}
              aria-label="Tutup pesan"
              className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#F5D3B8]/50 transition-colors"
            >
              ×
            </button>
          </div>
        )}

        {/* Isi: navigasi kiri ikon-only (desktop) + konten */}
        <div className="relative flex-1 flex flex-col md:grid md:grid-cols-12 gap-4 mt-3">
          {/* Navigasi samping kiri — hanya desktop (di mobile pakai pil bawah) */}
          <aside className="hidden md:flex flex-col items-center justify-between col-span-1 py-6 z-20">
            <nav aria-label="Menu Utama" className="flex md:flex-col flex-row items-center gap-5">
              <button
                aria-label="Dashboard"
                title="Dashboard"
                type="button"
                aria-current={isDashboard ? 'page' : undefined}
                onClick={() => go('#/')}
                style={navPillStyle(isDashboard, 'nav-pill-desktop')}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-sm ${
                  isDashboard
                    ? 'bg-onyx text-white shadow-md hover:scale-105'
                    : 'text-muted hover:text-charcoal hover:bg-[#F2F3F8]'
                }`}
              >
                <DashboardIcon />
              </button>
              <button
                aria-label="Daftar Entri"
                title="Daftar Entri"
                type="button"
                aria-current={isEntries ? 'page' : undefined}
                onClick={() => go('#/entries')}
                style={navPillStyle(isEntries, 'nav-pill-desktop')}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  isEntries
                    ? 'bg-onyx text-white shadow-md hover:scale-105'
                    : 'text-muted hover:text-charcoal hover:bg-[#F2F3F8]'
                }`}
              >
                <BookIcon />
              </button>
              <button
                aria-label="Kelompok"
                title="Kelompok"
                type="button"
                aria-current={isGroups ? 'page' : undefined}
                onClick={() => go('#/groups')}
                style={navPillStyle(isGroups, 'nav-pill-desktop')}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  isGroups
                    ? 'bg-onyx text-white shadow-md hover:scale-105'
                    : 'text-muted hover:text-charcoal hover:bg-[#F2F3F8]'
                }`}
              >
                <FolderIcon />
              </button>
              <button
                aria-label="Checklist"
                title="Checklist"
                type="button"
                aria-current={isChecklists ? 'page' : undefined}
                onClick={() => go('#/checklists')}
                style={navPillStyle(isChecklists, 'nav-pill-desktop')}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  isChecklists
                    ? 'bg-onyx text-white shadow-md hover:scale-105'
                    : 'text-muted hover:text-charcoal hover:bg-[#F2F3F8]'
                }`}
              >
                <ChecklistIcon />
              </button>
              <button
                aria-label="Library"
                title="Library"
                type="button"
                aria-current={isLibrary ? 'page' : undefined}
                onClick={() => {
                  setKembaliResourceId(null);
                  go('#/library');
                }}
                style={navPillStyle(isLibrary, 'nav-pill-desktop')}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  isLibrary
                    ? 'bg-onyx text-white shadow-md hover:scale-105'
                    : 'text-muted hover:text-charcoal hover:bg-[#F2F3F8]'
                }`}
              >
                <LibraryIcon />
              </button>
            </nav>
          </aside>

          {/* Konten tengah + kanan — col-span-11 seperti Dashboard.html (nav kanan sisi kiri col-1) */}
          <section className="col-span-12 md:col-span-11 relative flex flex-col justify-between pt-2">
            <div
              key={`${route.name}-${route.id ?? ''}`}
              className="page-enter flex flex-col flex-1 justify-between"
            >
              {isDraw ? (
                <DrawPage
                  key={`${route.entryId}-${route.drawingId ?? 'baru'}`}
                  entry={entries.find((e) => e.id === route.entryId)}
                  drawingId={route.drawingId}
                  loading={loadingDb}
                  onBack={() => go(`#/entries/${route.entryId}`)}
                  onSaved={handleDrawingSaved}
                  onDeleted={handleDrawingDeleted}
                />
              ) : isEntryDetail ? (
                <EntryDetail
                  entry={entries.find((e) => e.id === route.id)}
                  entries={entries}
                  drawings={drawings.filter((d) => d.entryId === route.id)}
                  loading={loadingDb}
                  onBack={() => go('#/entries')}
                  onOpenEntry={(entry) => go(`#/entries/${entry.id}`)}
                  onEdit={openEditForm}
                  onRequestDelete={setDeleteTarget}
                  onNewDraw={() => openDraw(route.id)}
                  onOpenDraw={(drawing) => openDraw(route.id, drawing.id)}
                />
              ) : isDashboard ? (
                <Dashboard
                  entries={entries}
                  groups={groups}
                  onGoEntries={() => go('#/entries')}
                />
              ) : isGroups ? (
                <GroupsPage
                  entries={entries}
                  groups={groups}
                  loading={loadingDb}
                  activeGroup={
                    route.name === 'group' ? groups.find((g) => g.id === route.id) || null : null
                  }
                  onCreateGroup={createGroup}
                  onDeleteGroup={requestDeleteGroup}
                  onAssignEntry={assignEntryToGroup}
                  onOpenGroup={(g) => go(`#/groups/${g.id}`)}
                  onBackToGroups={() => go('#/groups')}
                  onOpenEntry={(entry) => go(`#/entries/${entry.id}`)}
                />
              ) : isChecklists ? (
                <ChecklistPage
                  checklists={checklists}
                  loading={loadingDb}
                  activeChecklist={
                    route.name === 'checklist'
                      ? checklists.find((c) => c.id === route.id) || null
                      : null
                  }
                  onCreateChecklist={createChecklist}
                  onDeleteChecklist={requestDeleteChecklist}
                  onAddItem={addChecklistItem}
                  onToggleItem={toggleChecklistItem}
                  onDeleteItem={deleteChecklistItem}
                  onResetChecklist={resetChecklist}
                  onOpenChecklist={(c) => go(`#/checklists/${c.id}`)}
                  onBackToList={() => go('#/checklists')}
                />
              ) : isLibrary ? (
                <LibraryPage
                  resources={resources}
                  groups={resourceGroups}
                  loading={loadingDb}
                  activeResource={
                    route.name === 'resource'
                      ? resources.find((r) => r.id === route.id) || null
                      : null
                  }
                  onCreateResource={createResource}
                  onUpdateResource={updateResource}
                  onDeleteResource={requestDeleteResource}
                  onCreateGroup={createResourceGroup}
                  onDeleteGroup={requestDeleteResourceGroup}
                  onOpenResource={(r) => {
                    setKembaliResourceId(null);
                    go(`#/library/${r.id}`);
                  }}
                  onBackToList={() => {
                    const id = route.name === 'resource' ? route.id : null;
                    setKembaliResourceId(id);
                    go('#/library');
                  }}
                  skipRevealId={kembaliResourceId}
                />
              ) : (
                <EntriesPage
                  entries={entries}
                  query={query}
                  onSearch={handleSearch}
                  filters={filters}
                  onFiltersChange={setFilters}
                  onEdit={openEditForm}
                  onRequestDelete={setDeleteTarget}
                  onAdd={openNewForm}
                  onOpen={(entry) => go(`#/entries/${entry.id}`)}
                />
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Navigasi pil mengapung di bawah — hanya mobile (Dmobile.html) */}
      <nav
        aria-label="Navigasi Utama"
        className="fixed bottom-5 inset-x-0 flex justify-center pointer-events-none z-30 md:hidden"
      >
        <div className="pointer-events-auto bg-white/95 backdrop-blur-md shadow-[0_10px_25px_rgba(0,0,0,0.12)] border border-[#D8D9E0]/60 rounded-full px-3 py-1.5 flex items-center gap-3">
          {/* Dashboard (aktif = lingkaran gelap) */}
          <button
            aria-label="Dashboard"
            title="Dashboard"
            type="button"
            onClick={() => go('#/')}
            style={navPillStyle(isDashboard, 'nav-pill-mobile')}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-95 shadow-sm ${
              isDashboard ? 'bg-[#080812] text-white' : 'text-[#777985] hover:text-[#111116]'
            }`}
          >
            <NavGridIcon />
          </button>
          {/* Daftar Entri */}
          <button
            aria-label="Daftar Entri"
            title="Daftar Entri"
            type="button"
            onClick={() => go('#/entries')}
            style={navPillStyle(isEntries, 'nav-pill-mobile')}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              isEntries ? 'bg-[#080812] text-white shadow-sm' : 'text-[#777985] hover:text-[#111116]'
            }`}
          >
            <NavBookIcon />
          </button>
          {/* Kelompok */}
          <button
            aria-label="Kelompok"
            title="Kelompok"
            type="button"
            onClick={() => go('#/groups')}
            style={navPillStyle(isGroups, 'nav-pill-mobile')}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              isGroups ? 'bg-[#080812] text-white shadow-sm' : 'text-[#777985] hover:text-[#111116]'
            }`}
          >
            <NavFolderIcon />
          </button>
          {/* Checklist proyek */}
          <button
            aria-label="Checklist"
            title="Checklist"
            type="button"
            onClick={() => go('#/checklists')}
            style={navPillStyle(isChecklists, 'nav-pill-mobile')}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              isChecklists ? 'bg-[#080812] text-white shadow-sm' : 'text-[#777985] hover:text-[#111116]'
            }`}
          >
            <NavChecklistIcon />
          </button>
          {/* Library referensi */}
          <button
            aria-label="Library"
            title="Library"
            type="button"
            onClick={() => {
              setKembaliResourceId(null);
              go('#/library');
            }}
            style={navPillStyle(isLibrary, 'nav-pill-mobile')}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              isLibrary ? 'bg-[#080812] text-white shadow-sm' : 'text-[#777985] hover:text-[#111116]'
            }`}
          >
            <NavLibraryIcon />
          </button>
          {/* Tambah Entri (akses cepat di mobile) — hanya di Dashboard & Catatan belajar kamu */}
          {showAddEntry && (
            <button
              aria-label="Tambah Entri"
              title="Tambah Entri"
              type="button"
              onClick={openNewForm}
              className="w-10 h-10 rounded-full bg-limeAccent text-charcoal flex items-center justify-center transition-transform active:scale-95 shadow-sm"
            >
              <NavPlusIcon />
            </button>
          )}
        </div>
      </nav>

      {/* Modal form tambah/ubah entri */}
      <EntryForm open={formOpen} initial={editing} entries={entries} groups={groups} onClose={() => { setFormOpen(false); setEditing(null); }} onSubmit={submitEntry} />

      {/* Dialog konfirmasi hapus (FR-03, K-15) */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        judul={deleteTarget?.judul || ''}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      {/* Dialog konfirmasi hapus kelompok — tanpa notif bawaan browser */}
      <ConfirmDialog
        open={Boolean(deleteGroupTarget)}
        title="Hapus kelompok ini?"
        description={
          <>
            <span className="font-semibold">“{deleteGroupTarget?.nama ?? ''}”</span> akan dihapus.
            Entri di dalamnya tetap tersimpan tanpa kelompok.
          </>
        }
        onCancel={() => setDeleteGroupTarget(null)}
        onConfirm={confirmDeleteGroup}
      />

      {/* Dialog konfirmasi hapus checklist proyek */}
      <ConfirmDialog
        open={Boolean(deleteChecklistTarget)}
        title="Hapus checklist ini?"
        description={
          <>
            <span className="font-semibold">“{deleteChecklistTarget?.nama ?? ''}”</span> beserta
            semua poin dan centangnya akan dihapus.
          </>
        }
        onCancel={() => setDeleteChecklistTarget(null)}
        onConfirm={confirmDeleteChecklist}
      />

      {/* Dialog konfirmasi hapus referensi library */}
      <ConfirmDialog
        open={Boolean(deleteResourceTarget)}
        title="Hapus referensi ini?"
        description={
          <>
            <span className="font-semibold">“{deleteResourceTarget?.nama ?? ''}”</span> akan
            dihapus dari library kamu.
          </>
        }
        onCancel={() => setDeleteResourceTarget(null)}
        onConfirm={confirmDeleteResource}
      />

      {/* Dialog konfirmasi hapus kelompok referensi */}
      <ConfirmDialog
        open={Boolean(deleteResourceGroupTarget)}
        title="Hapus kelompok ini?"
        description={
          <>
            <span className="font-semibold">“{deleteResourceGroupTarget?.nama ?? ''}”</span> akan
            dihapus. Referensi di dalamnya tetap tersimpan tanpa kelompok.
          </>
        }
        onCancel={() => setDeleteResourceGroupTarget(null)}
        onConfirm={confirmDeleteResourceGroup}
      />
    </div>
  );
}
