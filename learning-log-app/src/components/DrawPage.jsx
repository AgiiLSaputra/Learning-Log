// Halaman Draw belajar — kanvas gambar yang menempel pada satu entri.
// Alur: pilih label → gambar di kanvas → simpan ke catatan (jalur belajar).
// Hasil draw hanya ditampilkan sebagai label + judul di halaman detail entri,
// lalu bisa dibuka lagi di kanvas ini untuk dilihat atau diedit.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import Reveal from './Reveal.jsx';

const COLORS = [
  { value: '#111116', name: 'Hitam' },
  { value: '#2563EB', name: 'Biru' },
  { value: '#16A34A', name: 'Hijau' },
  { value: '#DC2626', name: 'Merah' },
  { value: '#D97706', name: 'Kuning' },
];

const SIZES = [
  { value: 2, name: 'Tipis' },
  { value: 4, name: 'Sedang' },
  { value: 8, name: 'Tebal' },
];

// Gambar semua goresan. Koordinat titik 0..1 sehingga tetap pas di ukuran layar apa pun.
function paintStrokes(ctx, strokes, width, height) {
  for (const stroke of strokes) {
    const points = stroke.points || [];
    if (points.length === 0) continue;

    const color = stroke.erase ? '#FFFFFF' : stroke.color || '#111116';
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1, (stroke.width || 3) * (width / 1000));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x * width, points[0].y * height, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    ctx.beginPath();
    ctx.moveTo(points[0].x * width, points[0].y * height);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i].x * width, points[i].y * height);
    }
    ctx.stroke();
  }
}

export default function DrawPage({
  entry,
  drawingId = null,
  loading = false,
  onBack,
  onSaved,
  onDeleted,
}) {
  const [strokes, setStrokes] = useState([]);
  const [label, setLabel] = useState('');
  const [judul, setJudul] = useState('');
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState(COLORS[0].value);
  const [size, setSize] = useState(SIZES[1].value);
  const [memuatGambar, setMemuatGambar] = useState(Boolean(drawingId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [clearOpen, setClearOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const canvasRef = useRef(null);
  const currentRef = useRef(null);

  // Buka gambar yang sudah tersimpan (komponen di-remount per rute draw,
  // jadi kanvas baru selalu mulai dari state kosong di atas)
  useEffect(() => {
    if (!drawingId) return undefined;
    let alive = true;

    api.drawings
      .get(drawingId)
      .then((drawing) => {
        if (!alive) return;
        if (entry && drawing.entryId !== entry.id) {
          setError('Gambar ini bukan milik catatan yang sedang dibuka.');
          return;
        }
        setLabel(drawing.label || '');
        setJudul(drawing.judul || '');
        setStrokes(Array.isArray(drawing.data?.strokes) ? drawing.data.strokes : []);
      })
      .catch((err) => {
        if (alive) setError(`Gagal membuka gambar: ${err.message}`);
      })
      .finally(() => {
        if (alive) setMemuatGambar(false);
      });

    return () => {
      alive = false;
    };
  }, [drawingId, entry]);

  // Gambar ulang kanvas setiap goresan berubah atau ukuran layar berubah
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    paintStrokes(ctx, strokes, width, height);
  }, [strokes]);

  useEffect(() => {
    redraw();
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const observer = new ResizeObserver(() => redraw());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [redraw]);

  const pointFromEvent = (ev) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height)),
    };
  };

  const startStroke = (ev) => {
    if (saving) return;
    ev.preventDefault();
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
    const stroke = {
      color,
      width: tool === 'eraser' ? size * 4 : size,
      erase: tool === 'eraser',
      points: [pointFromEvent(ev)],
    };
    currentRef.current = stroke;
    setStrokes((prev) => [...prev, stroke]);
  };

  const moveStroke = (ev) => {
    const stroke = currentRef.current;
    if (!stroke) return;
    ev.preventDefault();
    stroke.points.push(pointFromEvent(ev));
    // Array baru agar React menggambar ulang, isi goresan terakhir ikut bertambah
    setStrokes((prev) => prev.slice());
  };

  const endStroke = (ev) => {
    if (!currentRef.current) return;
    currentRef.current = null;
    try {
      ev.currentTarget.releasePointerCapture?.(ev.pointerId);
    } catch {
      /* pointer sudah dilepas */
    }
    setStrokes((prev) => prev.slice());
  };

  const undo = () => setStrokes((prev) => prev.slice(0, -1));

  const save = async () => {
    if (saving) return;
    if (!judul.trim()) {
      setError('Beri judul draw dulu, ya.');
      return;
    }
    if (strokes.length === 0) {
      setError('Kanvas masih kosong — gambar sesuatu dulu sebelum disimpan.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        entry_id: entry.id,
        label: label.trim(),
        judul: judul.trim(),
        data: { strokes },
      };
      const saved = drawingId
        ? await api.drawings.update(drawingId, payload)
        : await api.drawings.create(payload);
      onSaved?.(saved);
    } catch (err) {
      setError(`Gagal menyimpan gambar: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!drawingId) return;
    try {
      await api.drawings.remove(drawingId);
      setDeleteOpen(false);
      onDeleted?.(drawingId);
    } catch (err) {
      setDeleteOpen(false);
      setError(`Gagal menghapus gambar: ${err.message}`);
    }
  };

  if (!entry) {
    return (
      <main className="flex-1 flex flex-col min-w-0 relative z-10">
        <div className="flex-1 flex flex-col items-center justify-center text-center py-16">
          <div className="w-14 h-14 rounded-full bg-[#F2F3F8] flex items-center justify-center mb-4 text-[#777985]">
            <BrushGlyph className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-charcoal">
            {loading ? 'Memuat catatan…' : 'Catatan tidak ditemukan'}
          </h1>
          <p className="text-xs text-muted mt-1 max-w-[320px] leading-relaxed">
            Draw selalu menempel pada satu catatan belajar. Buka catatan yang valid dulu.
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

  return (
    <main className="flex-1 flex flex-col min-w-0 relative z-10">
      {/* Bar atas: kembali + aksi gambar */}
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

        {drawingId && (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors active:scale-95"
          >
            <TrashIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hapus gambar</span>
          </button>
        )}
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

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex flex-col gap-4 min-w-0">
          {/* Hero: konteks draw + langkah alur */}
          <Reveal className="relative overflow-hidden rounded-[26px] border border-[#EDEEF4] bg-gradient-to-br from-white via-[#FBFBFD] to-[#F3F4F9] p-5 md:p-6 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <div className="pointer-events-none absolute -right-16 -top-24 w-72 h-72 rounded-full bg-[#B8F58A]/20 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-onyx text-white text-[11px] font-semibold tracking-tight">
                <BrushGlyph className="w-3 h-3" />
                Draw belajar
              </span>
              <h1 className="mt-3 text-2xl md:text-[30px] font-extrabold tracking-tight leading-[1.2] text-charcoal break-words">
                {drawingId ? 'Buka gambar tersimpan' : 'Kanvas gambar baru'}
              </h1>
              <p className="mt-1.5 text-xs text-muted font-medium">
                Untuk catatan: <span className="font-semibold text-charcoal">{entry.judul}</span>
              </p>

              {/* Alur 3 langkah supaya mudah diikuti */}
              <ol className="mt-4 grid gap-2 sm:grid-cols-3">
                {[
                  ['1', 'Pilih label', 'Tentukan label hasil draw'],
                  ['2', 'Gambar', 'Corat-coret di kanvas'],
                  ['3', 'Simpan', 'Tersimpan di catatan ini'],
                ].map(([no, judulLangkah, ket]) => (
                  <li
                    key={no}
                    className="flex items-start gap-2 rounded-2xl bg-white/80 border border-[#EDEEF4] px-3 py-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#080812] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {no}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-bold text-charcoal">{judulLangkah}</span>
                      <span className="block text-[10px] text-muted leading-snug">{ket}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>

          {/* Kanvas + toolbar */}
          <Reveal delay={60} className="rounded-[22px] border border-[#EDEEF4] bg-white p-4 md:p-5 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {/* Alat: pena / penghapus */}
              <div className="flex items-center gap-1 bg-[#F2F3F8] rounded-full p-1">
                <ToolButton aktif={tool === 'pen'} onClick={() => setTool('pen')} label="Pena">
                  <PenGlyph className="w-3.5 h-3.5" />
                  <span>Pena</span>
                </ToolButton>
                <ToolButton
                  aktif={tool === 'eraser'}
                  onClick={() => setTool('eraser')}
                  label="Penghapus"
                >
                  <EraserGlyph className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </ToolButton>
              </div>

              {/* Warna */}
              <div className="flex items-center gap-1.5 px-1">
                {COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => {
                      setColor(c.value);
                      setTool('pen');
                    }}
                    aria-label={`Warna ${c.name}`}
                    aria-pressed={tool === 'pen' && color === c.value}
                    title={c.name}
                    className={`w-6 h-6 rounded-full border-2 transition-transform active:scale-90 ${
                      tool === 'pen' && color === c.value
                        ? 'border-[#080812] scale-110'
                        : 'border-white shadow-[0_0_0_1px_rgba(17,17,22,0.12)]'
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>

              {/* Ketebalan */}
              <div className="flex items-center gap-1 bg-[#F2F3F8] rounded-full p-1">
                {SIZES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setSize(s.value)}
                    aria-label={`Ukuran ${s.name}`}
                    aria-pressed={size === s.value}
                    title={s.name}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                      size === s.value ? 'bg-white shadow-sm' : 'hover:bg-white/60'
                    }`}
                  >
                    <span
                      className="rounded-full bg-[#111116]"
                      style={{ width: s.value + 2, height: s.value + 2 }}
                    />
                  </button>
                ))}
              </div>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={undo}
                  disabled={strokes.length === 0 || saving}
                  aria-label="Batalkan goresan terakhir"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#D8D9E0] bg-white text-[11px] font-semibold text-charcoal hover:bg-[#F2F3F8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                >
                  <UndoGlyph className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Undo</span>
                </button>
                <button
                  type="button"
                  onClick={() => strokes.length > 0 && setClearOpen(true)}
                  disabled={strokes.length === 0 || saving}
                  aria-label="Bersihkan kanvas"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#D8D9E0] bg-white text-[11px] font-semibold text-charcoal hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                >
                  <ClearGlyph className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Bersihkan</span>
                </button>
              </div>
            </div>

            <div className="relative w-full aspect-[4/3] md:aspect-[16/10] rounded-2xl border border-[#E4E5EC] bg-white overflow-hidden">
              {memuatGambar && (
                <div className="absolute inset-0 z-10 bg-white/80 flex items-center justify-center">
                  <span className="text-xs font-semibold text-muted animate-pulse">
                    Membuka gambar…
                  </span>
                </div>
              )}
              <canvas
                ref={canvasRef}
                onPointerDown={startStroke}
                onPointerMove={moveStroke}
                onPointerUp={endStroke}
                onPointerCancel={endStroke}
                onPointerLeave={endStroke}
                aria-label="Kanvas draw belajar"
                className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
              />
              {!memuatGambar && strokes.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                  <BrushGlyph className="w-8 h-8 text-[#C8C5CC] mb-2" />
                  <p className="text-xs font-semibold text-[#777985]">
                    Mulai gambar di sini
                  </p>
                  <p className="text-[11px] text-[#A0A1AC] mt-0.5">
                    Pakai mouse, trackpad, atau jari
                  </p>
                </div>
              )}
            </div>
            <p className="text-[11px] text-muted mt-2.5">
              {strokes.length} goresan · pilih pena/hapus, lalu gambar. Hasilnya bisa dibuka lagi
              kapan saja.
            </p>
          </Reveal>
        </div>

        {/* Rail kanan: label, judul, simpan */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
          <div className="rounded-[22px] border border-[#EDEEF4] bg-white p-4 md:p-5 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <h2 className="text-sm font-bold text-charcoal">Simpan hasil draw</h2>
            <p className="text-[11px] text-muted mt-0.5">
              Yang tampil di daftar nanti hanya label dan judul ini.
            </p>

            {/* Label */}
            <label className="block mt-4 text-[11px] font-bold text-[#111116]">Label</label>
            <input
              type="text"
              value={label}
              onChange={(ev) => setLabel(ev.target.value)}
              placeholder="Misal: Konsep inti"
              autoComplete="off"
              className="mt-1.5 w-full bg-[#F8F8FB] border border-[#D8D9E0] rounded-full px-3.5 py-2 text-xs text-[#111116] font-medium placeholder-[#777985] outline-none focus:ring-1 focus:ring-[#111116] transition"
            />
            {entry.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-muted">Label catatan:</span>
                {entry.tags.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setLabel(t)}
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold transition-colors ${
                      label === t
                        ? 'bg-[#080812] border-[#080812] text-white'
                        : 'border-[#D8D9E0] text-charcoal hover:bg-[#F2F3F8]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            {/* Judul */}
            <label className="block mt-4 text-[11px] font-bold text-[#111116]">
              Judul <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={judul}
              onChange={(ev) => setJudul(ev.target.value)}
              placeholder="Misal: Alur materi pelajaran"
              autoComplete="off"
              className="mt-1.5 w-full bg-[#F8F8FB] border border-[#D8D9E0] rounded-full px-3.5 py-2 text-xs text-[#111116] font-medium placeholder-[#777985] outline-none focus:ring-1 focus:ring-[#111116] transition"
            />

            <button
              type="button"
              onClick={save}
              disabled={saving || memuatGambar}
              className="mt-4 w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] disabled:opacity-60 text-xs font-bold text-[#111116] transition-transform active:scale-95"
            >
              {saving ? 'Menyimpan…' : drawingId ? 'Simpan perubahan' : 'Simpan ke catatan'}
            </button>
            <button
              type="button"
              onClick={onBack}
              className="mt-2 w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-full border border-[#D8D9E0] bg-white text-[11px] font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors"
            >
              Batal, kembali ke catatan
            </button>
          </div>

          <div className="rounded-[22px] border border-[#EDEEF4] bg-[#FBFBFD] p-4">
            <h2 className="text-xs font-bold text-charcoal">Begitu tombol simpan ditekan</h2>
            <p className="text-[11px] text-muted mt-1 leading-relaxed">
              Coretanmu langsung mendarat di bagian <span className="font-semibold text-charcoal">Draw belajar</span>{' '}
              catatan ini, lengkap dengan label dan judulnya. Mau lanjut menggores? Klik gambarnya, kanvas bakal kebuka lagi.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={clearOpen}
        title="Bersihkan kanvas?"
        description="Semua goresan di kanvas akan dihapus. Gambar yang sudah tersimpan tidak berubah sampai kamu menekan Simpan."
        confirmLabel="Bersihkan"
        busyLabel="Membersihkan…"
        icon={<ClearGlyph className="w-5 h-5" />}
        onCancel={() => setClearOpen(false)}
        onConfirm={() => {
          setStrokes([]);
          setClearOpen(false);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Hapus gambar ini?"
        description={
          <>
            Gambar <span className="font-semibold">“{judul || 'tanpa judul'}”</span> akan dihapus
            dari catatan ini.
          </>
        }
        onCancel={() => setDeleteOpen(false)}
        onConfirm={remove}
      />
    </main>
  );
}

/* ---------- Tombol alat ---------- */
function ToolButton({ aktif, onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={aktif}
      className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11px] font-semibold transition-colors ${
        aktif ? 'bg-[#080812] text-white shadow-sm' : 'text-[#3D3D46] hover:bg-white/70'
      }`}
    >
      {children}
    </button>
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

function PenGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"
      />
    </svg>
  );
}

function EraserGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.25 4.5l7.5 7.5-5.25 5.25a2.25 2.25 0 01-3.182 0l-4.318-4.318a2.25 2.25 0 010-3.182L11.25 4.5z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 20.25h10.5" />
    </svg>
  );
}

function UndoGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
    </svg>
  );
}

function ClearGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      />
    </svg>
  );
}

function TrashIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      />
    </svg>
  );
}
