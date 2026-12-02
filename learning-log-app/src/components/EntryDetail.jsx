// Halaman detail satu entri — dibuka saat kartu catatan diklik.
// Menampilkan seluruh isi entri: ringkasan, kebingungan, sumber, dan metadata.
import { dateLabel } from '../lib/date.js';
import { formatDurasi } from '../lib/stats.js';
import { PencilIcon, TrashIcon, LinkIcon } from './icons.jsx';
import Reveal from './Reveal.jsx';

const STATUS_STYLE = {
  'Sedang dipelajari': 'bg-[#080812] text-white',
  Selesai: 'bg-[#B8F58A] text-[#0B2000]',
  'Mau diulang': 'bg-[#FFF4EC] text-[#8A4B16] border border-[#F5D3B8]',
};

// Nama domain ringkas untuk daftar sumber
function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function EntryDetail({
  entry,
  entries = [],
  drawings = [],
  loading,
  onBack,
  onOpenEntry,
  onEdit,
  onRequestDelete,
  onNewDraw,
  onOpenDraw,
}) {
  if (loading && !entry) {
    return (
      <main className="flex-1 flex flex-col min-w-0 relative z-10">
        <div className="animate-pulse space-y-4 pt-2" aria-hidden="true">
          <div className="h-8 w-44 rounded-full bg-[#F2F3F8]" />
          <div className="h-48 rounded-[26px] bg-[#F8F8FB]" />
          <div className="h-28 rounded-[22px] bg-[#F8F8FB]" />
          <div className="h-28 rounded-[22px] bg-[#F8F8FB]" />
        </div>
      </main>
    );
  }

  if (!entry) {
    return (
      <main className="flex-1 flex flex-col min-w-0 relative z-10">
        <div className="flex-1 flex flex-col items-center justify-center text-center py-16">
          <div className="w-14 h-14 rounded-full bg-[#F2F3F8] flex items-center justify-center mb-4 text-[#777985]">
            <BookOpenIcon />
          </div>
          <h1 className="text-lg font-bold text-charcoal">Entri tidak ditemukan</h1>
          <p className="text-xs text-muted mt-1 max-w-[320px] leading-relaxed">
            Entri ini mungkin sudah dihapus atau tautannya tidak valid.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-5 px-5 py-2.5 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] text-xs font-bold text-charcoal shadow-sm transition-transform active:scale-95"
          >
            Kembali ke catatan
          </button>
        </div>
      </main>
    );
  }

  const lainnya = entries.filter((e) => e.id !== entry.id).slice(0, 4);
  const bingung = entry.bingung?.trim();

  return (
    <main className="flex-1 flex flex-col min-w-0 relative z-10">
      {/* Bar atas: kembali + aksi entri */}
      <div className="flex items-center justify-between gap-3 mb-4 md:mb-5">
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-charcoal transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-[#F2F3F8] group-hover:bg-[#E8E9F0] flex items-center justify-center transition-colors">
            <ArrowLeftIcon />
          </span>
          <span>Kembali ke catatan</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(entry)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors active:scale-95"
          >
            <PencilIcon className="w-3.5 h-3.5" />
            <span>Ubah</span>
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(entry)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors active:scale-95"
          >
            <TrashIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hapus</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="flex flex-col gap-4 min-w-0">
          {/* Hero: judul, tag, status, metadata */}
          <Reveal className="relative overflow-hidden rounded-[26px] border border-[#EDEEF4] bg-gradient-to-br from-white via-[#FBFBFD] to-[#F3F4F9] p-5 md:p-7 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <div className="pointer-events-none absolute -right-16 -top-24 w-72 h-72 rounded-full bg-[#B8F58A]/20 blur-3xl" />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-1.5">
                {entry.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-full bg-onyx text-white text-[11px] font-semibold tracking-tight"
                  >
                    {t}
                  </span>
                ))}
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold ${
                    STATUS_STYLE[entry.status] || 'bg-white border border-[#D8D9E0] text-charcoal'
                  }`}
                >
                  {entry.status === 'Selesai' && <CheckIcon />}
                  {entry.status === 'Mau diulang' && <RefreshIcon />}
                  {entry.status}
                </span>
              </div>

              <h1 className="mt-3 text-2xl md:text-[32px] font-extrabold tracking-tight leading-[1.2] text-charcoal break-words">
                {entry.judul}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarIcon />
                  {dateLabel(entry.tanggal)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon />
                  {formatDurasi(entry.durasi)}
                </span>
                {entry.sumber.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <LinkIcon className="w-3.5 h-3.5" />
                    {entry.sumber.length} sumber
                  </span>
                )}
              </div>

              {/* Tingkat paham */}
              <div className="mt-5 rounded-2xl bg-white/75 border border-[#EDEEF4] px-3.5 py-3 flex items-center gap-3">
                <span className="text-[11px] font-semibold text-muted whitespace-nowrap">
                  Tingkat paham
                </span>
                <div className="flex items-center gap-1.5" aria-label={`Paham ${entry.paham} dari 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={`h-2 rounded-full transition-colors ${
                        n <= entry.paham ? 'w-6 bg-onyx' : 'w-4 bg-[#D8D9E0]'
                      }`}
                    />
                  ))}
                </div>
                <span className="ml-auto text-xs font-bold text-charcoal whitespace-nowrap">
                  {entry.paham}/5
                </span>
              </div>
            </div>
          </Reveal>

          <SectionCard title="Apa yang dipelajari" delay={60}>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#3D3D46]">
              {entry.dipelajari}
            </p>
          </SectionCard>

          {/* Draw: kanvas gambar yang menempel di catatan ini */}
          <SectionCard
            title="Draw belajar"
            badge={drawings.length ? `${drawings.length} gambar` : 'baru'}
            delay={90}
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#EDEEF4] bg-[#FBFBFD] px-3.5 py-3">
              <span className="w-9 h-9 rounded-full bg-white border border-[#EDEEF4] text-charcoal flex items-center justify-center shrink-0">
                <BrushGlyph />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-charcoal">Sketsa alur belajarmu di kanvas</p>
                <p className="text-[11px] text-muted leading-snug mt-0.5">
                  Mulai dari label, tuang ide ke kanvas, lalu simpan. Gambarnya otomatis nempel di catatan ini.
                </p>
              </div>
              <button
                type="button"
                onClick={onNewDraw}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] text-[11px] font-bold text-charcoal transition-transform active:scale-95"
              >
                <span className="text-sm leading-none font-bold">+</span>
                Draw baru
              </button>
            </div>

            {drawings.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-2">
                {drawings.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => onOpenDraw(d)}
                      aria-label={`Buka gambar ${d.judul}`}
                      className="group w-full flex items-center gap-3 rounded-2xl border border-[#EDEEF4] bg-white hover:border-[#D8D9E0] hover:bg-[#FBFBFD] px-3.5 py-2.5 text-left transition-colors"
                    >
                      <span className="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full bg-onyx text-white text-[10px] font-semibold">
                        {d.label || 'Tanpa label'}
                      </span>
                      <span className="min-w-0 flex-1 text-xs font-semibold text-charcoal truncate">
                        {d.judul}
                      </span>
                      <ChevronRightIcon className="w-3.5 h-3.5 shrink-0 text-[#C8C5CC] group-hover:text-charcoal transition-colors" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted italic">
                Belum ada gambar untuk catatan ini. Mulai dari “Draw baru” di atas.
              </p>
            )}
          </SectionCard>

          <SectionCard
            title="Sumber belajar"
            badge={entry.sumber.length ? `${entry.sumber.length} tautan` : 'opsional'}
            delay={180}
          >
            {entry.sumber.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {entry.sumber.map((s, i) => {
                  const url = typeof s === 'string' ? s : s.url;
                  // Chip = label singkat (domain), teks = judul tautan bila ada
                  const host = hostOf(url);
                  const judulTautan = typeof s === 'string' ? '' : (s.judul || '').trim();
                  return (
                    <li key={`${url}-${i}`}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        title={url}
                        className="group w-full flex items-center gap-3 rounded-2xl border border-[#EDEEF4] bg-white hover:border-[#D8D9E0] hover:bg-[#FBFBFD] px-3.5 py-2.5 text-left transition-colors"
                      >
                        <span className="shrink-0 inline-flex items-center max-w-[45%] px-2.5 py-0.5 rounded-full bg-onyx text-white text-[10px] font-semibold">
                          <span className="truncate">{host || 'Tautan'}</span>
                        </span>
                        <span className="min-w-0 flex-1 text-xs font-semibold text-charcoal truncate">
                          {judulTautan || url}
                        </span>
                        <ExternalIcon className="w-3.5 h-3.5 shrink-0 text-[#C8C5CC] group-hover:text-charcoal transition-colors" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-muted italic">Belum ada tautan sumber untuk entri ini.</p>
            )}
          </SectionCard>

          <SectionCard title="Yang masih bingung" badge="opsional" delay={210}>
            {bingung ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#3D3D46]">{bingung}</p>
            ) : (
              <p className="text-xs text-muted italic">
                Belum ada catatan kebingungan untuk entri ini.
              </p>
            )}
          </SectionCard>
        </div>

        {/* Rail kanan (desktop): entri lain + kembali */}
        <aside className="hidden lg:flex flex-col gap-4 lg:sticky lg:top-6">
          <div className="rounded-[22px] border border-[#EDEEF4] bg-white p-4 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <h2 className="text-sm font-bold text-charcoal">Catatan lainnya</h2>
            <p className="text-[11px] text-muted mt-0.5">Entri terbaru selain yang sedang dibuka</p>

            {lainnya.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-1">
                {lainnya.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => onOpenEntry(e)}
                      className="w-full text-left rounded-xl px-2.5 py-2 hover:bg-[#F2F3F8] transition-colors group"
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-charcoal truncate">
                          {e.judul}
                        </span>
                        <ChevronRightIcon className="w-3 h-3 ml-auto shrink-0 text-[#C8C5CC] group-hover:text-charcoal transition-colors" />
                      </span>
                      <span className="text-[11px] text-muted">
                        {dateLabel(e.tanggal)} · {formatDurasi(e.durasi)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted mt-3">Belum ada catatan lain.</p>
            )}
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 h-10 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors"
          >
            <ArrowLeftIcon />
            Lihat semua catatan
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

/* ---------- Ikon lokal ---------- */
function ArrowLeftIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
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

function CalendarIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
      />
    </svg>
  );
}

function ClockIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function ExternalIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.5 6H18m0 0v4.5M18 6l-7.5 7.5M6 6.75h4.5M6 6.75v10.5a.75.75 0 00.75.75h10.5a.75.75 0 00.75-.75V13.5"
      />
    </svg>
  );
}

function CheckIcon({ className = 'w-3 h-3' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function RefreshIcon({ className = 'w-3 h-3' }) {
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

function BrushGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 7.125L16.875 4.5" />
    </svg>
  );
}

function BookOpenIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
      />
    </svg>
  );
}
