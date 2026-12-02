// Halaman Kelompok (fitur tambahan) — kelompokkan entri belajar, misal
// "Machine Learning Engineer", lalu buka kelompoknya untuk melihat semua
// yang pernah dipelajari di dalamnya.
// Tampilan meniru halaman Catatan: hero + karakter, kartu horizontal di desktop,
// kartu bertumpuk di mobile, dan detail bergaya halaman entri.
import { useMemo, useRef, useState } from 'react';
import { dateLabel } from '../lib/date.js';
import { formatDurasi } from '../lib/stats.js';
import { TrashIcon, LinkIcon } from './icons.jsx';
import Reveal from './Reveal.jsx';

const STATUS_STYLE = {
  'Sedang dipelajari': 'bg-[#080812] text-white',
  Selesai: 'bg-[#B8F58A] text-[#0B2000]',
  'Mau diulang': 'bg-[#FFF4EC] text-[#8A4B16] border border-[#F5D3B8]',
};

// activeGroup = objek kelompok yang sedang dibuka, null = daftar semua kelompok
export default function GroupsPage({
  entries = [],
  groups = [],
  loading = false,
  activeGroup = null,
  onCreateGroup,
  onDeleteGroup,
  onAssignEntry,
  onOpenGroup,
  onBackToGroups,
  onOpenEntry,
  onAddEntry,
}) {
  const jumlahPerGroup = useMemo(() => {
    const map = {};
    entries.forEach((e) => {
      if (e.group_id) map[e.group_id] = (map[e.group_id] || 0) + 1;
    });
    return map;
  }, [entries]);

  // Total durasi per kelompok fokus, dihitung dari durasi entri anggotanya
  const menitPerGroup = useMemo(() => {
    const map = {};
    entries.forEach((e) => {
      if (e.group_id) map[e.group_id] = (map[e.group_id] || 0) + (Number(e.durasi) || 0);
    });
    return map;
  }, [entries]);

  if (activeGroup) {
    return (
      <GroupDetail
        group={activeGroup}
        groups={groups}
        entries={entries}
        jumlahPerGroup={jumlahPerGroup}
        onAssignEntry={onAssignEntry}
        onBack={onBackToGroups}
        onOpenEntry={onOpenEntry}
        onOpenGroup={onOpenGroup}
        onDeleteGroup={onDeleteGroup}
        onAddEntry={onAddEntry}
      />
    );
  }

  return (
    <GroupsList
      groups={groups}
      jumlahPerGroup={jumlahPerGroup}
      menitPerGroup={menitPerGroup}
      loading={loading}
      onCreateGroup={onCreateGroup}
      onDeleteGroup={onDeleteGroup}
      onOpenGroup={onOpenGroup}
      onAddEntry={onAddEntry}
    />
  );
}

/* ---------- Daftar semua kelompok + form buat kelompok ---------- */
function GroupsList({ groups, jumlahPerGroup, menitPerGroup, loading, onCreateGroup, onDeleteGroup, onOpenGroup, onAddEntry }) {
  const [nama, setNama] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [baruId, setBaruId] = useState(null);
  const desktopListRef = useRef(null);

  const submit = async (ev) => {
    ev.preventDefault();
    const teks = nama.trim();
    if (saving) return;
    if (!teks) {
      setError('Beri nama dulu, ya — misal “Machine Learning Engineer”.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const created = await onCreateGroup(teks);
      setNama('');
      setBaruId(created?.id ?? null);
      // Gulir daftar desktop ke bawah agar kelompok baru langsung terlihat
      requestAnimationFrame(() => {
        const el = desktopListRef.current;
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      });
      setTimeout(() => setBaruId(null), 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 relative z-10">
      {/* ============ VERSI MOBILE ============ */}
      <section className="md:hidden flex flex-col w-full space-y-4" data-purpose="mobile-groups">
        {/* Hero: judul + karakter */}
        <Reveal className="relative w-full overflow-hidden rounded-[24px] bg-gradient-to-r from-[#F8F8FB] via-white to-[#F2F3F8] p-4 shadow-[0_4px_16px_rgba(17,17,22,0.02)]">
          <div className="absolute -right-2 -bottom-2 w-32 h-36 opacity-85 pointer-events-none select-none z-0">
            <img alt="Karakter Learning Log" className="w-full h-full object-contain object-top" src="/character.png" />
          </div>
          <div className="relative z-10 flex flex-col max-w-[68%]">
            <div className="flex flex-col items-start gap-1">
              <span className="text-[26px] font-bold text-[#111116] tracking-tight leading-tight">Kelompok</span>
              <div className="px-2.5 py-0.5 rounded-full bg-[#F3F3F4] shadow-[inset_0_0_0_1px_rgba(216,217,224,0.7)] flex items-center">
                <span className="text-sm font-semibold text-[#111116]">belajar kamu</span>
              </div>
            </div>
            <p className="text-xs text-[#777985] mt-2 leading-relaxed">
              Tiap jalur belajar punya rumahnya sendiri. Bikin satu, isi pelan-pelan.
            </p>
          </div>
        </Reveal>

        {/* Form buat kelompok */}
        <Reveal delay={80}>
          <form onSubmit={submit} className="w-full flex flex-col gap-2">
            <div className="w-full flex items-center bg-[#F2F3F8] rounded-full pl-1.5 pr-1.5 py-1.5 shadow-[0_2px_8px_rgba(17,17,22,0.03)]">
              <div className="w-9 h-9 rounded-full bg-[#1B1B25] flex items-center justify-center shrink-0 text-white">
                <FolderGlyph className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Misal: Machine Learning Engineer"
                aria-label="Nama kelompok baru"
                autoComplete="off"
                className="w-full bg-transparent outline-none px-3 text-sm text-[#111116] placeholder-[#777985] font-medium"
              />
              <button
                type="submit"
                disabled={saving}
                className="shrink-0 h-9 px-4 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] disabled:opacity-60 text-[11px] font-bold text-[#111116] transition-transform active:scale-95"
              >
                {saving ? '…' : 'Buat'}
              </button>
            </div>
            {error && <p className="text-[11px] text-rose-500 font-medium px-3">{error}</p>}
          </form>
        </Reveal>

        {/* Daftar kelompok */}
        {loading && groups.length === 0 ? (
          <div className="flex flex-col gap-3">
            {[1, 2].map((n) => (
              <div key={n} className="h-28 rounded-[22px] bg-[#F8F8FB] animate-pulse" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <Reveal delay={160}>
            <div className="bg-white p-8 shadow-[0_4px_16px_rgba(17,17,22,0.04)] border border-[#F0F1F6] rounded-[22px] text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-[#F2F3F8] flex items-center justify-center mb-3 text-[#111116]">
                <FolderGlyph className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#111116]">Rak kelompokmu masih kosong</p>
              <p className="text-xs text-[#777985] mt-1 max-w-[320px] leading-relaxed">
                Beri nama satu jalur belajar yang sedang kamu tempuh — sisanya tinggal dimasukkan.
              </p>
            </div>
          </Reveal>
        ) : (
          <div className="flex flex-col space-y-3 w-full" data-purpose="mobile-group-list">
            {groups.map((g, i) => (
              <Reveal key={g.id} delay={Math.min(i * 60, 300)}>
                <MobileGroupCard
                  group={g}
                  jumlah={jumlahPerGroup[g.id] ?? g.jumlah ?? 0}
                  menit={menitPerGroup[g.id] ?? 0}
                  baru={baruId === g.id}
                  onOpen={() => onOpenGroup(g)}
                  onDelete={() => onDeleteGroup(g)}
                />
              </Reveal>
            ))}
          </div>
        )}

        {/* Ajakan tambah entri */}
        {groups.length > 0 && onAddEntry && (
          <Reveal
            className="w-full rounded-[20px] bg-gradient-to-r from-[#F2E0C9]/30 to-[#E4E1F0]/20 p-3.5 flex items-center gap-3"
            delay={120}
          >
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm text-[#376A0E]">
              <PlusGlyph />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-[#111116]">Ada pelajaran baru?</span>
              <span className="text-xs text-[#777985] truncate">Catat sekarang, langsung pilih kelompoknya.</span>
            </div>
            <button
              type="button"
              onClick={onAddEntry}
              className="shrink-0 h-8 px-3 rounded-full bg-white border border-[#D8D9E0] text-[11px] font-semibold text-[#111116]"
            >
              + Entri
            </button>
          </Reveal>
        )}
      </section>

      {/* ============ VERSI DESKTOP ============ */}
      <div className="hidden md:flex flex-col min-w-0 w-full">
        {/* Headline + karakter di pojok kanan atas */}
        <div className="flex items-start justify-between relative mb-6">
          <div
            className="pointer-events-none select-none absolute right-0 -top-4 w-48 h-36 md:w-56 md:h-40 z-0"
            data-purpose="character-peek-layer"
          >
            <div className="absolute w-36 h-36 right-2 top-0 rounded-full bg-gradient-to-br from-pink-200/50 via-purple-100/40 to-blue-100/40 blur-2xl" />
            <img
              alt="Karakter Learning Log"
              className="relative w-full h-full object-contain object-top filter drop-shadow-[0_10px_20px_rgba(200,180,220,0.25)]"
              style={{ maskImage: 'linear-gradient(to bottom, black 78%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, black 78%, transparent 100%)' }}
              src="/character.png"
            />
          </div>

          <div className="relative z-10">
            <h1 className="text-3xl md:text-[34px] font-extrabold tracking-tight leading-[1.2] text-[#111116]">
              <div>Kelompok</div>
              <div className="inline-block px-4 py-1 mt-1 rounded-full border border-[#D8D9E0] text-[#111116] bg-transparent">
                belajar kamu
              </div>
            </h1>
            <p className="text-xs text-[#777985] mt-2 font-medium">
              {groups.length === 0
                ? 'Belum ada jalur belajar yang dinamai. Mulai dari satu nama dulu.'
                : `${groups.length} jalur belajar · tiap entri punya rumahnya sendiri.`}
            </p>
          </div>
        </div>

        {/* Baris buat kelompok — sejajar dengan baris filter di halaman Catatan */}
        <form
          onSubmit={submit}
          className="flex flex-wrap items-center justify-between gap-3 pb-4 pt-1 border-b border-[#F2F3F8]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center bg-[#F8F8FB] border border-[#D8D9E0] rounded-full pl-2 pr-1 py-1">
              <span className="w-7 h-7 rounded-full bg-onyx text-white flex items-center justify-center shrink-0">
                <FolderGlyph className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama kelompok baru, misal Machine Learning Engineer"
                aria-label="Nama kelompok baru"
                autoComplete="off"
                className="w-64 lg:w-80 bg-transparent outline-none px-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium"
              />
              <button
                type="submit"
                disabled={saving}
                className="shrink-0 px-4 py-1.5 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] disabled:opacity-60 text-[11px] font-bold text-[#111116] transition-transform active:scale-95"
              >
                {saving ? 'Menyimpan…' : '+ Buat Kelompok'}
              </button>
            </div>
            {error && <span className="text-[11px] text-rose-500 font-medium">{error}</span>}
          </div>
          <span className="text-[11px] font-semibold text-[#777985] tabular-nums">
            {groups.length} kelompok
          </span>
        </form>

        {/* Daftar kelompok — kartu horizontal seperti halaman Catatan */}
        <div ref={desktopListRef} className="custom-scroll flex-1 overflow-y-auto pr-2 mt-4 space-y-3.5">
          {groups.map((g, i) => (
            <Reveal key={g.id} delay={Math.min(i * 60, 300)}>
              <DesktopGroupCard
                group={g}
                jumlah={jumlahPerGroup[g.id] ?? g.jumlah ?? 0}
                menit={menitPerGroup[g.id] ?? 0}
                baru={baruId === g.id}
                onOpen={() => onOpenGroup(g)}
                onDelete={() => onDeleteGroup(g)}
              />
            </Reveal>
          ))}
          {groups.length === 0 && (
            <div className="bg-[#F8F8FB] p-10 border border-[#F0F1F6] rounded-[22px] text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center mb-3 text-[#111116]">
                <FolderGlyph className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#111116]">Rak kelompokmu masih kosong</p>
              <p className="text-xs text-[#777985] mt-1 max-w-[360px] leading-relaxed">
                Ketik nama jalur belajarmu di atas. Nanti semua catatan yang kamu masukkan
                ke sana akan tampil rapi di satu halaman.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

/* ---------- Kartu kelompok mobile ---------- */
function MobileGroupCard({ group, jumlah, menit, baru = false, onOpen, onDelete }) {
  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Buka kelompok ${group.nama}`}
      onClick={onOpen}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onOpen();
        }
      }}
      className={`group relative flex flex-col w-full rounded-[22px] bg-white p-4 shadow-[0_4px_16px_rgba(17,17,22,0.04)] border hover:border-[#D8D9E0] hover:shadow-md transition-all cursor-pointer ${
        baru ? 'border-[#8BC34A] ring-2 ring-[#B8F58A]/60' : 'border-[#F0F1F6]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-full bg-[#F2F3F8] text-[#111116] flex items-center justify-center shrink-0">
            <FolderGlyph className="w-4 h-4" />
          </span>
          <div className="flex flex-col min-w-0">
            <h2 className="text-sm font-semibold text-[#111116] truncate">{group.nama}</h2>
            <span className="text-xs text-[#777985] mt-0.5 truncate">
              {jumlah} entri · {formatDurasi(menit)} belajar
            </span>
          </div>
        </div>
        <button
          type="button"
          aria-label={`Hapus kelompok ${group.nama}`}
          onClick={(ev) => {
            ev.stopPropagation();
            onDelete();
          }}
          className="w-7 h-7 rounded-full bg-[#F2F3F8] text-[#777985] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors active:scale-95 shrink-0"
        >
          <TrashIcon className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="w-full h-px bg-[#F2F3F8] my-3" />

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] bg-[#F2F3F8] text-[#111116] font-medium">
          {jumlah === 0 ? 'Belum ada isinya' : 'Sudah terkumpul'}
        </span>
        <span className="w-7 h-7 rounded-full bg-[#F2F3F8] text-[#777985] group-hover:bg-[#080812] group-hover:text-white flex items-center justify-center transition-colors">
          <ChevronRightIcon />
        </span>
      </div>
    </article>
  );
}

/* ---------- Kartu kelompok horizontal desktop ---------- */
function DesktopGroupCard({ group, jumlah, menit, baru = false, onOpen, onDelete }) {
  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Buka kelompok ${group.nama}`}
      onClick={onOpen}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onOpen();
        }
      }}
      className={`group relative bg-white hover:bg-[#FBFBFD] border rounded-[22px] px-5 py-4 shadow-[0_2px_10px_rgba(17,17,22,0.03)] hover:shadow-[0_10px_26px_rgba(17,17,22,0.06)] transition-all duration-200 cursor-pointer ${
        baru
          ? 'border-[#8BC34A] ring-2 ring-[#B8F58A]/60'
          : 'border-[#EDEEF4] hover:border-[#D8D9E0]'
      }`}
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="w-8 h-8 rounded-full bg-[#F2F3F8] text-[#111116] flex items-center justify-center shrink-0">
              <FolderGlyph className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-[#111116] leading-snug truncate max-w-full">
              {group.nama}
            </h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#080812] text-white">
              {jumlah} entri
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F2F3F8] text-[#3D3D46]">
              {formatDurasi(menit)} total
            </span>
          </div>

          <p className="mt-2 text-xs text-[#5B5D6B] leading-relaxed">
            {jumlah === 0
              ? 'Masih kosong — buka kelompok ini untuk memasukkan catatan yang sudah ada.'
              : `${jumlah} pelajaran sudah dikumpulkan di sini. Buka untuk melihat semuanya.`}
          </p>
        </div>

        {/* Aksi kanan */}
        <div className="shrink-0 flex items-center gap-3 pl-4 border-l border-[#F2F3F8]">
          <div className="flex items-center gap-1.5">
            <button
              title="Hapus kelompok"
              aria-label={`Hapus kelompok ${group.nama}`}
              type="button"
              onClick={(ev) => {
                ev.stopPropagation();
                onDelete();
              }}
              className="w-8 h-8 rounded-full border border-[#D8D9E0] bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-[#777985] flex items-center justify-center transition"
            >
              <TrashIcon />
            </button>
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-full bg-[#F2F3F8] text-[#777985] group-hover:bg-[#080812] group-hover:text-white flex items-center justify-center transition-colors"
            >
              <ChevronRightIcon />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ---------- Detail satu kelompok: semua entri di dalamnya ---------- */
function GroupDetail({
  group,
  groups,
  entries,
  jumlahPerGroup,
  onAssignEntry,
  onBack,
  onOpenEntry,
  onOpenGroup,
  onDeleteGroup,
  onAddEntry,
}) {
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [assignError, setAssignError] = useState('');

  const inGroup = useMemo(
    () =>
      entries
        .filter((e) => e.group_id === group.id)
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || (b.createdAt || 0) - (a.createdAt || 0)),
    [entries, group.id],
  );

  const kandidat = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .filter((e) => e.group_id !== group.id)
      .filter((e) => (q ? e.judul.toLowerCase().includes(q) : true))
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      .slice(0, 30);
  }, [entries, group.id, query]);

  const totalMenit = inGroup.reduce((sum, e) => sum + (Number(e.durasi) || 0), 0);
  const kelompokLain = groups.filter((g) => g.id !== group.id);

  const assign = async (entry, groupId) => {
    setBusyId(entry.id);
    setAssignError('');
    try {
      await onAssignEntry(entry, groupId);
    } catch (err) {
      setAssignError(`Gagal memperbarui kelompok entri: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 relative z-10">
      {/* Bar atas: kembali + aksi kelompok */}
      <div className="flex items-center justify-between gap-3 mb-4 md:mb-5">
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-charcoal transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-[#F2F3F8] group-hover:bg-[#E8E9F0] flex items-center justify-center transition-colors">
            <ArrowLeftIcon />
          </span>
          <span>Semua kelompok</span>
        </button>

        <div className="flex items-center gap-2">
          {onAddEntry && (
            <button
              type="button"
              onClick={onAddEntry}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] text-xs font-bold text-charcoal transition-transform active:scale-95"
            >
              <span className="text-sm leading-none font-bold">+</span>
              <span>Entri Baru</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onDeleteGroup(group)}
            aria-label={`Hapus kelompok ${group.nama}`}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors active:scale-95"
          >
            <TrashIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hapus</span>
          </button>
        </div>
      </div>

      {assignError && (
        <div className="mb-4 rounded-2xl bg-[#FFF4EC] border border-[#F5D3B8] px-4 py-2.5 text-xs text-[#8A4B16] font-medium flex items-center gap-3">
          <span className="flex-1">⚠️ {assignError}</span>
          <button
            type="button"
            onClick={() => setAssignError('')}
            aria-label="Tutup pesan"
            className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#F5D3B8]/50 transition-colors"
          >
            ×
          </button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="flex flex-col gap-4 min-w-0">
          {/* Hero kelompok */}
          <Reveal className="relative overflow-hidden rounded-[26px] border border-[#EDEEF4] bg-gradient-to-br from-white via-[#FBFBFD] to-[#F3F4F9] p-5 md:p-7 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <div className="pointer-events-none absolute -right-16 -top-24 w-72 h-72 rounded-full bg-[#B8F58A]/20 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-onyx text-white text-[11px] font-semibold tracking-tight">
                <FolderGlyph className="w-3 h-3" />
                Kelompok belajar
              </span>

              <h1 className="mt-3 text-2xl md:text-[32px] font-extrabold tracking-tight leading-[1.2] text-charcoal break-words">
                {group.nama}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <BookGlyph />
                  {inGroup.length} entri
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ClockGlyph />
                  {formatDurasi(totalMenit)} total belajar
                </span>
              </div>

              <div className="mt-5 rounded-2xl bg-white/75 border border-[#EDEEF4] px-3.5 py-3">
                <p className="text-xs text-[#3D3D46] leading-relaxed">
                  {inGroup.length === 0
                    ? 'Masih lapang. Pilih catatan lama di bawah, atau tulis pelajaran baru langsung ke kelompok ini.'
                    : `Semua yang pernah kamu pelajari untuk jalur ini, terkumpul di satu tempat.`}
                </p>
              </div>
            </div>
          </Reveal>

          {/* Entri di dalam kelompok */}
          <SectionCard title="Sudah dipelajari di kelompok ini" badge={`${inGroup.length} entri`} delay={60}>
            {inGroup.length === 0 ? (
              <p className="text-xs text-muted italic">
                Belum ada catatan di sini. Mulai dari bagian di bawah, ya.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {inGroup.map((e, i) => (
                  <Reveal key={e.id} delay={Math.min(i * 40, 200)}>
                    <GroupEntryRow
                      entry={e}
                      busy={busyId === e.id}
                      onOpen={() => onOpenEntry(e)}
                      onRemove={() => assign(e, null)}
                    />
                  </Reveal>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Tambah entri yang sudah ada ke kelompok ini */}
          <SectionCard title="Tambahkan dari catatanmu" badge="opsional" delay={120}>
            <div className="relative mb-3">
              <input
                type="text"
                value={query}
                onChange={(ev) => setQuery(ev.target.value)}
                placeholder="Cari judul entri…"
                className="w-full bg-[#F8F8FB] rounded-full border border-[#D8D9E0] pl-4 pr-4 py-2 text-xs text-[#111116] font-medium placeholder-[#777985] outline-none focus:ring-1 focus:ring-[#111116] transition"
              />
            </div>

            {kandidat.length === 0 ? (
              <p className="text-xs text-muted italic">
                {entries.length === 0
                  ? 'Belum ada entri sama sekali. Tambah entri baru dulu lewat tombol di atas.'
                  : 'Tidak ada entri lain yang cocok dengan pencarian ini.'}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {kandidat.map((e) => (
                  <li key={e.id}>
                    <div className="flex items-center gap-3 rounded-2xl border border-[#EDEEF4] bg-[#FBFBFD] hover:bg-white hover:border-[#D8D9E0] px-3.5 py-2.5 transition-colors">
                      <button type="button" onClick={() => onOpenEntry(e)} className="min-w-0 flex-1 text-left">
                        <span className="block text-xs font-semibold text-charcoal truncate">{e.judul}</span>
                        <span className="block text-[11px] text-muted">
                          {dateLabel(e.tanggal)} · {formatDurasi(e.durasi)}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === e.id}
                        onClick={() => assign(e, group.id)}
                        className="shrink-0 px-3 py-1.5 rounded-full bg-white border border-[#D8D9E0] hover:bg-onyx hover:border-onyx hover:text-white disabled:opacity-60 text-[11px] font-semibold text-charcoal transition-colors"
                      >
                        {busyId === e.id ? '…' : '+ Tambah'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        {/* Rail kanan (desktop): kelompok lain + kembali */}
        <aside className="hidden lg:flex flex-col gap-4 lg:sticky lg:top-6">
          <div className="rounded-[22px] border border-[#EDEEF4] bg-white p-4 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <h2 className="text-sm font-bold text-charcoal">Kelompok lainnya</h2>
            <p className="text-[11px] text-muted mt-0.5">Jalur belajar lain yang kamu punya</p>

            {kelompokLain.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-1">
                {kelompokLain.map((g) => (
                  <li key={g.id}>
                    <button
                      type="button"
                      onClick={() => onOpenGroup(g)}
                      className="w-full text-left rounded-xl px-2.5 py-2 hover:bg-[#F2F3F8] transition-colors group"
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-charcoal truncate">{g.nama}</span>
                        <ChevronRightIcon className="w-3 h-3 ml-auto shrink-0 text-[#C8C5CC] group-hover:text-charcoal transition-colors" />
                      </span>
                      <span className="text-[11px] text-muted">
                        {jumlahPerGroup[g.id] ?? g.jumlah ?? 0} entri
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted mt-3">Belum ada kelompok lain.</p>
            )}
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 h-10 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors"
          >
            <ArrowLeftIcon />
            Lihat semua kelompok
          </button>
        </aside>
      </div>
    </main>
  );
}

/* ---------- Kartu bagian isi ---------- */
function SectionCard({ title, badge, delay = 0, children }) {
  return (
    <Reveal
      className="rounded-[22px] border border-[#EDEEF4] bg-white p-5 md:p-6 shadow-[0_2px_14px_rgba(17,17,22,0.03)]"
      delay={delay}
    >
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-sm font-bold text-charcoal">{title}</h2>
        {badge && (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted bg-[#F2F3F8] px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </div>
      {children}
    </Reveal>
  );
}

/* ---------- Baris entri di dalam kelompok ---------- */
function GroupEntryRow({ entry, busy, onOpen, onRemove }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-[#EDEEF4] bg-[#FBFBFD] hover:bg-white hover:border-[#D8D9E0] px-4 py-3.5 transition-colors">
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="text-sm font-bold text-[#111116] truncate max-w-full">{entry.judul}</h3>
          {entry.tags.slice(0, 2).map((t) => (
            <span key={t} className="px-2 py-0.5 rounded-full bg-[#080812] text-white text-[10px] font-semibold">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[#777985]">
          <span>{dateLabel(entry.tanggal)}</span>
          <span className="w-1 h-1 rounded-full bg-[#D8D9E0]" />
          <span>{formatDurasi(entry.durasi)}</span>
          <span className="w-1 h-1 rounded-full bg-[#D8D9E0]" />
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_STYLE[entry.status] || 'bg-[#F2F3F8] text-[#111116]'}`}>
            {entry.status}
          </span>
          {entry.sumber.length > 0 && (
            <>
              <span className="w-1 h-1 rounded-full bg-[#D8D9E0]" />
              <span className="inline-flex items-center gap-1">
                <LinkIcon className="w-3 h-3" />
                {entry.sumber.length} sumber
              </span>
            </>
          )}
        </div>
        <p className="mt-1.5 text-xs text-[#777985] line-clamp-2 leading-snug">{entry.dipelajari}</p>
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onRemove}
        aria-label={`Keluarkan ${entry.judul} dari kelompok`}
        title="Keluarkan dari kelompok"
        className="shrink-0 w-8 h-8 rounded-full bg-white border border-[#D8D9E0] text-[#777985] hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 disabled:opacity-60 flex items-center justify-center transition-colors"
      >
        <CloseSmallIcon />
      </button>
    </div>
  );
}

/* ---------- Ikon lokal ---------- */
function FolderGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        d="M3 7.5A2.25 2.25 0 015.25 5.25h3.879a1.5 1.5 0 011.06.44l1.622 1.62a1.5 1.5 0 001.06.44h5.879A2.25 2.25 0 0121 9.75v8.25A2.25 2.25 0 0118.75 20.25H5.25A2.25 2.25 0 013 18V7.5z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRightIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

function ArrowLeftIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

function CloseSmallIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function PlusGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function BookGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ClockGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
