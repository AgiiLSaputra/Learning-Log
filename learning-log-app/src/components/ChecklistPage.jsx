// Halaman Checklist proyek (fitur tambahan) — buat daftar cek sekali
// (misal "Software Security"), lalu centang poin yang sudah dikerjakan.
// Poin yang belum tercentang = hal yang masih kurang untuk proyek ini.
// Checklist bisa di-reset untuk dipakai lagi di proyek berikutnya.
// Tampilan mengikuti halaman Kelompok & Catatan: hero + karakter, kartu
// horizontal di desktop, kartu bertumpuk di mobile, dan detail bergaya entri.
import { useMemo, useRef, useState } from 'react';
import { TrashIcon } from './icons.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import Reveal from './Reveal.jsx';

const FILTERS = [
  { value: 'all', label: 'Semua' },
  { value: 'open', label: 'Belum dicek' },
  { value: 'done', label: 'Sudah dicek' },
];

// Hitung ringkasan centang satu checklist
function statsOf(checklist) {
  const items = checklist.items || [];
  const total = items.length;
  const done = items.filter((i) => i.selesai).length;
  return {
    total,
    done,
    sisa: total - done,
    percent: total ? Math.round((done / total) * 100) : 0,
  };
}

// activeChecklist = checklist yang sedang dibuka, null = daftar semua checklist
export default function ChecklistPage({
  checklists = [],
  loading = false,
  activeChecklist = null,
  onCreateChecklist,
  onDeleteChecklist,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onResetChecklist,
  onOpenChecklist,
  onBackToList,
}) {
  if (activeChecklist) {
    return (
      <ChecklistDetail
        checklist={activeChecklist}
        checklists={checklists}
        onAddItem={onAddItem}
        onToggleItem={onToggleItem}
        onDeleteItem={onDeleteItem}
        onResetChecklist={onResetChecklist}
        onBack={onBackToList}
        onOpenChecklist={onOpenChecklist}
        onDeleteChecklist={onDeleteChecklist}
      />
    );
  }

  return (
    <ChecklistList
      checklists={checklists}
      loading={loading}
      onCreateChecklist={onCreateChecklist}
      onDeleteChecklist={onDeleteChecklist}
      onOpenChecklist={onOpenChecklist}
    />
  );
}

/* ---------- Daftar semua checklist + form buat checklist ---------- */
function ChecklistList({ checklists, loading, onCreateChecklist, onDeleteChecklist, onOpenChecklist }) {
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
      setError('Beri nama dulu, ya — misal “Software Security”.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const created = await onCreateChecklist(teks);
      setNama('');
      setBaruId(created?.id ?? null);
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
      <section className="md:hidden flex flex-col w-full space-y-4" data-purpose="mobile-checklists">
        <Reveal className="relative w-full overflow-hidden rounded-[24px] bg-gradient-to-r from-[#F8F8FB] via-white to-[#F2F3F8] p-4 shadow-[0_4px_16px_rgba(17,17,22,0.02)]">
          <div className="absolute -right-2 -bottom-2 w-32 h-36 opacity-85 pointer-events-none select-none z-0">
            <img alt="Karakter Learning Log" className="w-full h-full object-contain object-top" src="/character.png" />
          </div>
          <div className="relative z-10 flex flex-col max-w-[68%]">
            <div className="flex flex-col items-start gap-1">
              <span className="text-[26px] font-bold text-[#111116] tracking-tight leading-tight">Checklist</span>
              <div className="px-2.5 py-0.5 rounded-full bg-[#F3F3F4] shadow-[inset_0_0_0_1px_rgba(216,217,224,0.7)] flex items-center">
                <span className="text-sm font-semibold text-[#111116]">proyek kamu</span>
              </div>
            </div>
            <p className="text-xs text-[#777985] mt-2 leading-relaxed">
              Tulis poinnya sekali. Tiap proyek tinggal dicentang — yang masih kosong berarti belum beres.
            </p>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <form onSubmit={submit} className="w-full flex flex-col gap-2">
            <div className="w-full flex items-center bg-[#F2F3F8] rounded-full pl-1.5 pr-1.5 py-1.5 shadow-[0_2px_8px_rgba(17,17,22,0.03)]">
              <div className="w-9 h-9 rounded-full bg-[#1B1B25] flex items-center justify-center shrink-0 text-white">
                <ClipboardGlyph className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Misal: Software Security"
                aria-label="Nama checklist baru"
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

        {loading && checklists.length === 0 ? (
          <div className="flex flex-col gap-3">
            {[1, 2].map((n) => (
              <div key={n} className="h-32 rounded-[22px] bg-[#F8F8FB] animate-pulse" />
            ))}
          </div>
        ) : checklists.length === 0 ? (
          <Reveal delay={160}>
            <div className="bg-white p-8 shadow-[0_4px_16px_rgba(17,17,22,0.04)] border border-[#F0F1F6] rounded-[22px] text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-[#F2F3F8] flex items-center justify-center mb-3 text-[#111116]">
                <ClipboardGlyph className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#111116]">Belum ada checklist</p>
              <p className="text-xs text-[#777985] mt-1 max-w-[320px] leading-relaxed">
                Mulai dari satu nama — misal “Software Security” — lalu isi poin-poin yang
                wajib dicek sebelum proyekmu dirilis.
              </p>
            </div>
          </Reveal>
        ) : (
          <div className="flex flex-col space-y-3 w-full" data-purpose="mobile-checklist-list">
            {checklists.map((c, i) => (
              <Reveal key={c.id} delay={Math.min(i * 60, 300)}>
                <MobileChecklistCard
                  checklist={c}
                  baru={baruId === c.id}
                  onOpen={() => onOpenChecklist(c)}
                  onDelete={() => onDeleteChecklist(c)}
                />
              </Reveal>
            ))}
          </div>
        )}

        {checklists.length > 0 && (
          <Reveal
            className="w-full rounded-[20px] bg-gradient-to-r from-[#F2E0C9]/30 to-[#E4E1F0]/20 p-3.5 flex items-center gap-3"
            delay={120}
          >
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm text-[#376A0E]">
              <ResetGlyph />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-[#111116]">Mulai proyek baru?</span>
              <span className="text-xs text-[#777985] truncate">Buka checklist, lalu tekan Reset centang.</span>
            </div>
          </Reveal>
        )}
      </section>

      {/* ============ VERSI DESKTOP ============ */}
      <div className="hidden md:flex flex-col min-w-0 w-full">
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
              <div>Checklist</div>
              <div className="inline-block px-4 py-1 mt-1 rounded-full border border-[#D8D9E0] text-[#111116] bg-transparent">
                proyek kamu
              </div>
            </h1>
            <p className="text-xs text-[#777985] mt-2 font-medium">
              {checklists.length === 0
                ? 'Belum ada checklist. Bikin satu, isi poin wajibnya, lalu pakai terus.'
                : checklists.length === 1
                  ? 'Satu checklist siap pakai — buka, centang yang beres, sisanya jadi PR proyek ini.'
                  : `${checklists.length} checklist tersimpan, tinggal pilih mana yang mau dipakai.`}
            </p>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="flex flex-wrap items-center justify-between gap-3 pb-4 pt-1 border-b border-[#F2F3F8]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center bg-[#F8F8FB] border border-[#D8D9E0] rounded-full pl-2 pr-1 py-1">
              <span className="w-7 h-7 rounded-full bg-onyx text-white flex items-center justify-center shrink-0">
                <ClipboardGlyph className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama checklist baru, misal Software Security"
                aria-label="Nama checklist baru"
                autoComplete="off"
                className="w-64 lg:w-80 bg-transparent outline-none px-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium"
              />
              <button
                type="submit"
                disabled={saving}
                className="shrink-0 px-4 py-1.5 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] disabled:opacity-60 text-[11px] font-bold text-[#111116] transition-transform active:scale-95"
              >
                {saving ? 'Menyimpan…' : '+ Buat Checklist'}
              </button>
            </div>
            {error && <span className="text-[11px] text-rose-500 font-medium">{error}</span>}
          </div>
          <span className="text-[11px] font-semibold text-[#777985] tabular-nums">
            {checklists.length} checklist
          </span>
        </form>

        <div ref={desktopListRef} className="custom-scroll flex-1 overflow-y-auto pr-2 mt-4 space-y-3.5">
          {checklists.map((c, i) => (
            <Reveal key={c.id} delay={Math.min(i * 60, 300)}>
              <DesktopChecklistCard
                checklist={c}
                baru={baruId === c.id}
                onOpen={() => onOpenChecklist(c)}
                onDelete={() => onDeleteChecklist(c)}
              />
            </Reveal>
          ))}
          {checklists.length === 0 && (
            <div className="bg-[#F8F8FB] p-10 border border-[#F0F1F6] rounded-[22px] text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center mb-3 text-[#111116]">
                <ClipboardGlyph className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#111116]">Belum ada checklist</p>
              <p className="text-xs text-[#777985] mt-1 max-w-[380px] leading-relaxed">
                Ketik nama checklist di atas — misal “Software Security” — lalu buka untuk
                menambah poin. Centang yang sudah beres, sisanya jadi daftar kekurangan
                proyekmu.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

/* ---------- Kartu checklist mobile ---------- */
function MobileChecklistCard({ checklist, baru = false, onOpen, onDelete }) {
  const s = statsOf(checklist);
  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Buka checklist ${checklist.nama}`}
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
            <ClipboardGlyph className="w-4 h-4" />
          </span>
          <div className="flex flex-col min-w-0">
            <h2 className="text-sm font-semibold text-[#111116] truncate">{checklist.nama}</h2>
            <span className="text-xs text-[#777985] mt-0.5">
              {s.total === 0 ? 'Belum ada poin' : `${s.done} dari ${s.total} poin dicek`}
            </span>
          </div>
        </div>
        <button
          type="button"
          aria-label={`Hapus checklist ${checklist.nama}`}
          onClick={(ev) => {
            ev.stopPropagation();
            onDelete();
          }}
          className="w-7 h-7 rounded-full bg-[#F2F3F8] text-[#777985] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors active:scale-95 shrink-0"
        >
          <TrashIcon className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2.5">
        <div className="h-1.5 flex-1 rounded-full bg-[#F2F3F8] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${s.total > 0 && s.sisa === 0 ? 'bg-[#8BC34A]' : 'bg-[#B8F58A]'}`}
            style={{ width: `${s.percent}%` }}
          />
        </div>
        <span className="text-[11px] font-semibold text-[#777985] tabular-nums">{s.percent}%</span>
      </div>

      <div className="w-full h-px bg-[#F2F3F8] my-3" />

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] bg-[#F2F3F8] text-[#111116] font-medium">
          {s.total === 0
            ? 'Isi poin dulu'
            : s.sisa === 0
              ? 'Semua beres'
              : `${s.sisa} poin kurang`}
        </span>
        <span className="w-7 h-7 rounded-full bg-[#F2F3F8] text-[#777985] group-hover:bg-[#080812] group-hover:text-white flex items-center justify-center transition-colors">
          <ChevronRightIcon />
        </span>
      </div>
    </article>
  );
}

/* ---------- Kartu checklist horizontal desktop ---------- */
function DesktopChecklistCard({ checklist, baru = false, onOpen, onDelete }) {
  const s = statsOf(checklist);
  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Buka checklist ${checklist.nama}`}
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
              <ClipboardGlyph className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-[#111116] leading-snug truncate max-w-full">
              {checklist.nama}
            </h2>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                s.total > 0 && s.sisa === 0
                  ? 'bg-[#B8F58A] text-[#0B2000]'
                  : 'bg-[#080812] text-white'
              }`}
            >
              {s.done}/{s.total} dicek
            </span>
          </div>

          <p className="mt-2 text-xs text-[#5B5D6B] leading-relaxed">
            {s.total === 0
              ? 'Masih kosong — buka checklist ini untuk menambah poin yang wajib dicek.'
              : s.sisa === 0
                ? 'Semua poin sudah dicek. Siap di-reset untuk proyek berikutnya.'
                : `${s.sisa} poin belum dicek — itu yang masih kurang untuk proyek ini.`}
          </p>

          <div className="mt-3 flex items-center gap-3 max-w-md">
            <div className="h-1.5 flex-1 rounded-full bg-[#F2F3F8] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${s.total > 0 && s.sisa === 0 ? 'bg-[#8BC34A]' : 'bg-[#B8F58A]'}`}
                style={{ width: `${s.percent}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#777985] tabular-nums">{s.percent}%</span>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-3 pl-4 border-l border-[#F2F3F8]">
          <div className="flex items-center gap-1.5">
            <button
              title="Hapus checklist"
              aria-label={`Hapus checklist ${checklist.nama}`}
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

/* ---------- Detail satu checklist: poin-poin yang bisa dicentang ---------- */
function ChecklistDetail({
  checklist,
  checklists,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onResetChecklist,
  onBack,
  onOpenChecklist,
  onDeleteChecklist,
}) {
  const [teks, setTeks] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  const items = useMemo(() => checklist.items || [], [checklist.items]);
  const s = statsOf(checklist);
  const checklistLain = checklists.filter((c) => c.id !== checklist.id);

  const filtered = useMemo(() => {
    if (filter === 'open') return items.filter((i) => !i.selesai);
    if (filter === 'done') return items.filter((i) => i.selesai);
    return items;
  }, [items, filter]);

  const submit = async (ev) => {
    ev.preventDefault();
    const t = teks.trim();
    if (!t || saving) return;
    setSaving(true);
    setError('');
    try {
      await onAddItem(checklist.id, t);
      setTeks('');
    } catch (err) {
      setError(`Gagal menambah poin: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item) => {
    if (busyId) return;
    setBusyId(item.id);
    setError('');
    try {
      await onToggleItem(checklist.id, item);
    } catch (err) {
      setError(`Gagal memperbarui centang: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (item) => {
    if (busyId) return;
    setBusyId(item.id);
    setError('');
    try {
      await onDeleteItem(checklist.id, item.id);
    } catch (err) {
      setError(`Gagal menghapus poin: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const reset = async () => {
    if (resetting || s.done === 0) return;
    setResetting(true);
    setError('');
    try {
      await onResetChecklist(checklist.id);
      setFilter('all');
    } catch (err) {
      setError(`Gagal mereset checklist: ${err.message}`);
    } finally {
      setResetting(false);
      setResetOpen(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 relative z-10">
      {/* Bar atas: kembali + aksi checklist */}
      <div className="flex items-center justify-between gap-3 mb-4 md:mb-5">
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-charcoal transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-[#F2F3F8] group-hover:bg-[#E8E9F0] flex items-center justify-center transition-colors">
            <ArrowLeftIcon />
          </span>
          <span>Semua checklist</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            disabled={resetting || s.done === 0}
            title="Hapus semua centang untuk mulai proyek baru"
            aria-label="Reset semua centang"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:bg-[#F2F3F8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors active:scale-95"
          >
            <ResetGlyph className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{resetting ? 'Mereset…' : 'Reset centang'}</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteChecklist(checklist)}
            aria-label={`Hapus checklist ${checklist.nama}`}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors active:scale-95"
          >
            <TrashIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hapus</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl bg-[#FFF4EC] border border-[#F5D3B8] px-4 py-2.5 text-xs text-[#8A4B16] font-medium flex items-center gap-3">
          <span className="flex-1">⚠️ {error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Tutup pesan"
            className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#F5D3B8]/50 transition-colors"
          >
            ×
          </button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="flex flex-col gap-4 min-w-0">
          {/* Hero checklist */}
          <Reveal className="relative overflow-hidden rounded-[26px] border border-[#EDEEF4] bg-gradient-to-br from-white via-[#FBFBFD] to-[#F3F4F9] p-5 md:p-7 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <div className="pointer-events-none absolute -right-16 -top-24 w-72 h-72 rounded-full bg-[#B8F58A]/20 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-onyx text-white text-[11px] font-semibold tracking-tight">
                <ClipboardGlyph className="w-3 h-3" />
                Checklist proyek
              </span>

              <h1 className="mt-3 text-2xl md:text-[32px] font-extrabold tracking-tight leading-[1.2] text-charcoal break-words">
                {checklist.nama}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ListGlyph />
                  {s.total} poin
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckGlyph className="w-3.5 h-3.5" />
                  {s.done} sudah dicek
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ClockGlyph />
                  {s.sisa} belum dicek
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 rounded-full bg-white/80 border border-[#EDEEF4] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${s.total > 0 && s.sisa === 0 ? 'bg-[#8BC34A]' : 'bg-[#B8F58A]'}`}
                    style={{ width: `${s.percent}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-charcoal tabular-nums">{s.percent}%</span>
              </div>

              <div className="mt-5 rounded-2xl bg-white/75 border border-[#EDEEF4] px-3.5 py-3">
                <p className="text-xs text-[#3D3D46] leading-relaxed">
                  {s.total === 0
                    ? 'Masih kosong. Tambahkan poin-poin yang wajib dicek — misal validasi input, autentikasi, atau enkripsi data.'
                    : s.sisa === 0
                      ? 'Semua poin sudah dicek. Mantap! Reset centang saat mulai proyek berikutnya, lalu ulangi dari awal.'
                      : `${s.sisa} poin belum dicek. Itulah daftar hal yang masih kurang untuk proyek ini.`}
                </p>
              </div>
            </div>
          </Reveal>

          {/* Tambah poin baru */}
          <SectionCard title="Tambah poin checklist" badge="baru" delay={60}>
            <form onSubmit={submit} className="flex flex-col gap-2">
              <div className="w-full flex items-center bg-[#F8F8FB] border border-[#D8D9E0] rounded-full pl-1.5 pr-1.5 py-1.5">
                <span className="w-7 h-7 rounded-full bg-onyx text-white flex items-center justify-center shrink-0">
                  <PlusGlyph className="w-3.5 h-3.5" />
                </span>
                <input
                  type="text"
                  value={teks}
                  onChange={(e) => setTeks(e.target.value)}
                  placeholder="Misal: Validasi semua input dari pengguna"
                  aria-label="Teks poin checklist baru"
                  autoComplete="off"
                  className="w-full bg-transparent outline-none px-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="shrink-0 px-4 py-1.5 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] disabled:opacity-60 text-[11px] font-bold text-[#111116] transition-transform active:scale-95"
                >
                  {saving ? '…' : '+ Tambah'}
                </button>
              </div>
            </form>
          </SectionCard>

          {/* Daftar poin */}
          <SectionCard
            title="Poin yang harus dicek"
            badge={`${filtered.length} dari ${s.total}`}
            delay={120}
          >
            {/* Filter centang */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {FILTERS.map((f) => {
                const aktif = filter === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFilter(f.value)}
                    aria-pressed={aktif}
                    className={`h-7 px-3 rounded-full text-[11px] font-semibold transition-colors ${
                      aktif
                        ? 'bg-[#080812] text-white'
                        : 'bg-[#F2F3F8] text-[#3D3D46] hover:bg-[#E8E9F0]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {s.total === 0 ? (
              <p className="text-xs text-muted italic">
                Belum ada poin di checklist ini. Ketik poin pertamanya di atas, ya.
              </p>
            ) : filtered.length === 0 ? (
              <p className="text-xs text-muted italic">
                {filter === 'open'
                  ? 'Tidak ada poin yang tersisa — semua sudah dicek. 🎉'
                  : 'Belum ada poin yang dicek. Mulai centang satu per satu.'}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {filtered.map((item, i) => (
                  <Reveal key={item.id} delay={Math.min(i * 30, 180)}>
                    <ChecklistItemRow
                      item={item}
                      busy={busyId === item.id}
                      onToggle={() => toggle(item)}
                      onDelete={() => removeItem(item)}
                    />
                  </Reveal>
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Rail kanan (desktop): progres + checklist lain */}
        <aside className="hidden lg:flex flex-col gap-4 lg:sticky lg:top-6">
          <div className="rounded-[22px] border border-[#EDEEF4] bg-white p-4 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold text-charcoal">Progres proyek</h2>
              <span className="text-2xl font-extrabold text-charcoal tabular-nums">{s.percent}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-[#F2F3F8] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${s.total > 0 && s.sisa === 0 ? 'bg-[#8BC34A]' : 'bg-[#B8F58A]'}`}
                style={{ width: `${s.percent}%` }}
              />
            </div>
            <p className="text-[11px] text-muted mt-2.5 leading-relaxed">
              {s.total === 0
                ? 'Belum ada poin untuk dihitung.'
                : `${s.done} dari ${s.total} poin sudah dicek · ${s.sisa} masih kurang.`}
            </p>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              disabled={resetting || s.done === 0}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-full border border-[#D8D9E0] bg-white text-[11px] font-semibold text-charcoal hover:bg-[#F2F3F8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              <ResetGlyph className="w-3.5 h-3.5" />
              {resetting ? 'Mereset…' : 'Reset untuk proyek baru'}
            </button>
          </div>

          <div className="rounded-[22px] border border-[#EDEEF4] bg-white p-4 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <h2 className="text-sm font-bold text-charcoal">Checklist lainnya</h2>
            <p className="text-[11px] text-muted mt-0.5">Daftar cek lain yang kamu punya</p>

            {checklistLain.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-1">
                {checklistLain.map((c) => {
                  const cs = statsOf(c);
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => onOpenChecklist(c)}
                        className="w-full text-left rounded-xl px-2.5 py-2 hover:bg-[#F2F3F8] transition-colors group"
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-charcoal truncate">{c.nama}</span>
                          <ChevronRightIcon className="w-3 h-3 ml-auto shrink-0 text-[#C8C5CC] group-hover:text-charcoal transition-colors" />
                        </span>
                        <span className="text-[11px] text-muted">
                          {cs.done}/{cs.total} dicek
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-muted mt-3">Belum ada checklist lain.</p>
            )}
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 h-10 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors"
          >
            <ArrowLeftIcon />
            Lihat semua checklist
          </button>
        </aside>
      </div>

      {/* Konfirmasi reset — dipakai saat mulai proyek baru */}
      <ConfirmDialog
        open={resetOpen}
        title="Reset semua centang?"
        description={
          <>
            Semua poin di <span className="font-semibold">“{checklist.nama}”</span> akan kembali
            belum dicek, supaya bisa dipakai untuk proyek berikutnya. Poinnya tetap tersimpan.
          </>
        }
        confirmLabel="Reset"
        busyLabel="Mereset…"
        icon={<ResetGlyph className="w-6 h-6" />}
        onCancel={() => setResetOpen(false)}
        onConfirm={reset}
      />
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

/* ---------- Baris poin checklist dengan kotak centang ---------- */
function ChecklistItemRow({ item, busy, onToggle, onDelete }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${
        item.selesai
          ? 'border-[#E4F5D8] bg-[#F8FDF4]'
          : 'border-[#EDEEF4] bg-[#FBFBFD] hover:bg-white hover:border-[#D8D9E0]'
      }`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={item.selesai}
        aria-label={`${item.selesai ? 'Batalkan centang' : 'Centang'} ${item.teks}`}
        disabled={busy}
        onClick={onToggle}
        className={`mt-0.5 shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-colors disabled:opacity-60 ${
          item.selesai
            ? 'bg-[#B8F58A] border-[#8BC34A] text-[#0B2000]'
            : 'bg-white border-[#C8C5CC] text-transparent hover:border-[#111116]'
        }`}
      >
        <CheckGlyph className="w-3 h-3" />
      </button>

      <button
        type="button"
        onClick={onToggle}
        disabled={busy}
        className="min-w-0 flex-1 text-left disabled:opacity-60"
      >
        <span
          className={`block text-sm font-semibold leading-snug break-words ${
            item.selesai ? 'text-[#777985] line-through' : 'text-[#111116]'
          }`}
        >
          {item.teks}
        </span>
      </button>

      <button
        type="button"
        disabled={busy}
        onClick={onDelete}
        aria-label={`Hapus poin ${item.teks}`}
        title="Hapus poin"
        className="shrink-0 w-8 h-8 rounded-full bg-white border border-[#D8D9E0] text-[#777985] hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 disabled:opacity-60 flex items-center justify-center transition-colors"
      >
        <CloseSmallIcon />
      </button>
    </div>
  );
}

/* ---------- Ikon lokal ---------- */
function ClipboardGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="9" y="3" width="6" height="4" rx="1.2" />
      <path d="M9 12.5l1.6 1.6L14 10.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 17.5h5" strokeLinecap="round" strokeLinejoin="round" />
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

function CheckGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function ResetGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
      />
    </svg>
  );
}

function ListGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12M8.25 17.25h12M3.75 6.75h.008v.008H3.75V6.75zm0 5.25h.008v.008H3.75V12zm0 5.25h.008v.008H3.75v-.008z" />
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
