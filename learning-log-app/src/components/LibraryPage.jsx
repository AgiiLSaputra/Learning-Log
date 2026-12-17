// Halaman Library — tempat menyimpan library, animasi, atau alat yang ditemukan.
// Tiap referensi punya nama, catatan gunanya, dan link video opsional.
// Referensi bisa dikelompokkan (mis. "Library", "Animasi") supaya mudah dicari.
// Tampilan mengikuti halaman Checklist & Kelompok: hero + karakter, kartu putih,
// pil filter, dan detail dengan rail kanan di desktop.
import { useMemo, useState } from 'react';
import { LinkIcon, PencilIcon, TrashIcon } from './icons.jsx';
import Reveal from './Reveal.jsx';

// Nama domain ringkas untuk link video
function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

// Terima "youtube.com/..." maupun "https://youtube.com/..."
function normalizeLink(value) {
  const teks = value.trim();
  if (!teks) return '';
  return /^https?:\/\//i.test(teks) ? teks : `https://${teks}`;
}

const FORM_KOSONG = { nama: '', deskripsi: '', link_video: '', group_id: '' };

// activeResource = referensi yang sedang dibuka, null = daftar semua referensi
export default function LibraryPage({
  resources = [],
  groups = [],
  loading = false,
  activeResource = null,
  onCreateResource,
  onUpdateResource,
  onDeleteResource,
  onCreateGroup,
  onDeleteGroup,
  onOpenResource,
  onBackToList,
  skipRevealId = null,
}) {
  if (activeResource) {
    return (
      <ResourceDetail
        resource={activeResource}
        resources={resources}
        groups={groups}
        onUpdateResource={onUpdateResource}
        onDeleteResource={onDeleteResource}
        onOpenResource={onOpenResource}
        onBack={onBackToList}
      />
    );
  }

  return (
    <LibraryList
      resources={resources}
      groups={groups}
      loading={loading}
      onCreateResource={onCreateResource}
      onCreateGroup={onCreateGroup}
      onDeleteGroup={onDeleteGroup}
      onOpenResource={onOpenResource}
      skipRevealId={skipRevealId}
    />
  );
}

/* ---------- Daftar referensi + form tambah ---------- */
function LibraryList({
  resources,
  groups,
  loading,
  onCreateResource,
  onCreateGroup,
  onDeleteGroup,
  onOpenResource,
  skipRevealId = null,
}) {
  const [form, setForm] = useState(FORM_KOSONG);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [baruId, setBaruId] = useState(null);

  const [namaGroup, setNamaGroup] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);
  const [groupError, setGroupError] = useState('');

  const [filter, setFilter] = useState('all');

  const jumlahPerGroup = useMemo(() => {
    const map = {};
    resources.forEach((r) => {
      if (r.group_id) map[r.group_id] = (map[r.group_id] || 0) + 1;
    });
    return map;
  }, [resources]);

  const tanpaGroup = useMemo(() => resources.filter((r) => !r.group_id).length, [resources]);

  // Kalau kelompok yang sedang difilter sudah dihapus, anggap filter "Semua"
  const filterAktif =
    filter === 'all' || filter === 'none' || groups.some((g) => String(g.id) === filter)
      ? filter
      : 'all';

  const visible = useMemo(() => {
    if (filterAktif === 'all') return resources;
    if (filterAktif === 'none') return resources.filter((r) => !r.group_id);
    return resources.filter((r) => String(r.group_id) === filterAktif);
  }, [resources, filterAktif]);

  const setField = (key) => (ev) => setForm((f) => ({ ...f, [key]: ev.target.value }));

  const submit = async (ev) => {
    ev.preventDefault();
    if (saving) return;
    const nama = form.nama.trim();
    const deskripsi = form.deskripsi.trim();
    if (!nama) {
      setError('Isi nama library atau alatnya dulu.');
      return;
    }
    if (!deskripsi) {
      setError('Tulis singkat gunanya — biar nanti tidak lupa.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const created = await onCreateResource({
        nama,
        deskripsi,
        link_video: normalizeLink(form.link_video),
        group_id: form.group_id ? Number(form.group_id) : null,
      });
      setForm(FORM_KOSONG);
      setBaruId(created?.id ?? null);
      // Kalau filter aktif menyembunyikan referensi baru, tampilkan semuanya
      const groupBaru = created?.group_id ? String(created.group_id) : 'none';
      if (filterAktif !== 'all' && filterAktif !== groupBaru) setFilter('all');
      setTimeout(() => setBaruId(null), 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitGroup = async (ev) => {
    ev.preventDefault();
    if (savingGroup) return;
    const nama = namaGroup.trim();
    if (!nama) {
      setGroupError('Beri nama kelompoknya dulu, ya.');
      return;
    }
    setSavingGroup(true);
    setGroupError('');
    try {
      await onCreateGroup(nama);
      setNamaGroup('');
    } catch (err) {
      setGroupError(err.message);
    } finally {
      setSavingGroup(false);
    }
  };

  const jumlahFilter = visible.length;

  return (
    <main className="flex-1 flex flex-col min-w-0 relative z-10">
      {/* Hero: judul + karakter */}
      <Reveal className="relative w-full overflow-hidden rounded-[24px] md:rounded-[26px] bg-gradient-to-r from-[#F8F8FB] via-white to-[#F2F3F8] p-5 md:p-7 shadow-[0_4px_16px_rgba(17,17,22,0.02)]">
        <div className="absolute -right-2 -bottom-2 w-28 h-32 md:w-44 md:h-44 opacity-85 pointer-events-none select-none z-0">
          <img
            alt="Karakter Learning Log"
            className="w-full h-full object-contain object-top"
            src="/character.png"
          />
        </div>
        <div className="relative z-10 flex flex-col max-w-[70%] md:max-w-[62%]">
          <div className="flex flex-col items-start gap-1">
            <span className="text-[26px] md:text-[34px] font-extrabold text-[#111116] tracking-tight leading-tight">
              Library
            </span>
            <div className="px-2.5 py-0.5 rounded-full bg-[#F3F3F4] shadow-[inset_0_0_0_1px_rgba(216,217,224,0.7)] flex items-center">
              <span className="text-sm font-semibold text-[#111116]">referensi kamu</span>
            </div>
          </div>
          <p className="text-xs md:text-sm text-[#777985] mt-2 leading-relaxed">
            Simpan library, animasi, atau alat yang kamu temukan. Tulis gunanya, tempel link
            videonya, lalu masukkan ke kelompok.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#5B5D6B]">
            <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-white border border-[#E8E9F0]">
              <ArchiveGlyph className="w-3.5 h-3.5" />
              {resources.length} referensi
            </span>
            <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-white border border-[#E8E9F0]">
              <GroupGlyph className="w-3.5 h-3.5" />
              {groups.length} kelompok
            </span>
          </div>
        </div>
      </Reveal>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        {/* Form tambah referensi */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <SectionCard title="Tambah referensi" badge="baru" delay={60}>
            <form onSubmit={submit} className="flex flex-col gap-2.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="flex items-center bg-[#F8F8FB] border border-[#D8D9E0] rounded-full pl-2 pr-1 py-1">
                  <span className="w-7 h-7 rounded-full bg-onyx text-white flex items-center justify-center shrink-0">
                    <ArchiveGlyph className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    value={form.nama}
                    onChange={setField('nama')}
                    placeholder="Nama library / alat"
                    aria-label="Nama referensi baru"
                    autoComplete="off"
                    className="w-full bg-transparent outline-none px-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium"
                  />
                </div>
                <select
                  value={form.group_id}
                  onChange={setField('group_id')}
                  aria-label="Kelompok referensi"
                  className="w-full bg-[#F8F8FB] border border-[#D8D9E0] rounded-full px-3.5 py-2.5 text-xs text-[#111116] font-medium outline-none focus:ring-2 focus:ring-onyx/20 cursor-pointer"
                >
                  <option value="">Tanpa kelompok</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                value={form.deskripsi}
                onChange={setField('deskripsi')}
                rows={2}
                placeholder="Gunanya untuk apa? Misal: animasi masuk kartu dengan GSAP."
                aria-label="Deskripsi gunanya"
                className="w-full resize-none bg-[#F8F8FB] border border-[#D8D9E0] rounded-2xl px-3.5 py-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium outline-none focus:ring-2 focus:ring-onyx/20"
              />

              <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
                <div className="flex items-center flex-1 bg-[#F8F8FB] border border-[#D8D9E0] rounded-full pl-2 pr-1 py-1">
                  <span className="w-7 h-7 rounded-full bg-[#F2F3F8] text-[#5B5D6B] flex items-center justify-center shrink-0">
                    <LinkIcon className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    value={form.link_video}
                    onChange={setField('link_video')}
                    placeholder="Link video (opsional), misal youtube.com/..."
                    aria-label="Link video referensi"
                    autoComplete="off"
                    className="w-full bg-transparent outline-none px-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="shrink-0 h-9 px-4 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] disabled:opacity-60 text-[11px] font-bold text-[#111116] transition-transform active:scale-95"
                >
                  {saving ? 'Menyimpan…' : '+ Simpan'}
                </button>
              </div>
              {error && <p className="text-[11px] text-rose-500 font-medium px-1">{error}</p>}
            </form>
          </SectionCard>
        </div>

        {/* Rail kanan (desktop) / setelah form (mobile): kelompok + catatan */}
        <aside className="flex flex-col gap-4 min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-6 lg:self-start">
          <SectionCard title="Kelompok" badge={groups.length} delay={120}>
            <p className="text-[11px] text-muted leading-relaxed -mt-1">
              Pisahkan sesuai kebutuhan — misal Library, Animasi, atau Alat.
            </p>
            <form onSubmit={submitGroup} className="mt-3 flex items-center gap-1.5">
              <input
                type="text"
                value={namaGroup}
                onChange={(e) => setNamaGroup(e.target.value)}
                placeholder="Nama kelompok baru"
                aria-label="Nama kelompok referensi baru"
                autoComplete="off"
                className="min-w-0 flex-1 bg-[#F8F8FB] border border-[#D8D9E0] rounded-full px-3 py-2 text-xs text-[#111116] placeholder-[#777985] font-medium outline-none focus:ring-2 focus:ring-onyx/20"
              />
              <button
                type="submit"
                disabled={savingGroup}
                className="shrink-0 h-8 px-3 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] disabled:opacity-60 text-[11px] font-bold text-[#111116] transition-transform active:scale-95"
              >
                {savingGroup ? '…' : 'Buat'}
              </button>
            </form>
            {groupError && <p className="text-[11px] text-rose-500 font-medium mt-2">{groupError}</p>}

            {groups.length === 0 ? (
              <p className="text-xs text-muted mt-3 italic">Belum ada kelompok.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-1">
                {groups.map((g) => (
                  <li
                    key={g.id}
                    className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-[#F8F8FB] transition-colors"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#F2F3F8] text-[#111116] flex items-center justify-center shrink-0">
                      <GroupGlyph className="w-3.5 h-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-charcoal truncate">{g.nama}</span>
                      <span className="block text-[11px] text-muted">
                        {jumlahPerGroup[g.id] ?? 0} referensi
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteGroup(g)}
                      aria-label={`Hapus kelompok ${g.nama}`}
                      title="Hapus kelompok"
                      className="shrink-0 w-7 h-7 rounded-full text-[#777985] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <Reveal
            className="rounded-[20px] bg-gradient-to-r from-[#F2E0C9]/30 to-[#E4E1F0]/20 p-3.5 flex items-start gap-3"
            delay={180}
          >
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm text-[#376A0E]">
              <ArchiveGlyph className="w-4 h-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-[#111116]">Simpan dulu, rapikan nanti</span>
              <span className="text-xs text-[#777985] mt-0.5 leading-relaxed">
                Tulis satu kalimat gunanya. Kelompokkan saat referensinya sudah mulai menumpuk.
              </span>
            </div>
          </Reveal>
        </aside>

        {/* Daftar referensi */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <SectionCard
            title="Referensi tersimpan"
            badge={`${jumlahFilter} dari ${resources.length}`}
            delay={120}
          >
            {/* Filter kelompok */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <FilterPill aktif={filterAktif === 'all'} onClick={() => setFilter('all')}>
                Semua
              </FilterPill>
              {groups.map((g) => (
                <FilterPill
                  key={g.id}
                  aktif={filterAktif === String(g.id)}
                  onClick={() => setFilter(String(g.id))}
                >
                  {g.nama}
                </FilterPill>
              ))}
              {tanpaGroup > 0 && (
                <FilterPill aktif={filterAktif === 'none'} onClick={() => setFilter('none')}>
                  Tanpa kelompok
                </FilterPill>
              )}
            </div>

            {loading && resources.length === 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {[1, 2].map((n) => (
                  <div key={n} className="h-36 rounded-[22px] bg-[#F8F8FB] animate-pulse" />
                ))}
              </div>
            ) : visible.length === 0 ? (
              <div className="bg-[#F8F8FB] p-8 border border-[#F0F1F6] rounded-[22px] text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center mb-3 text-[#111116]">
                  <ArchiveGlyph className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-[#111116]">
                  {resources.length === 0 ? 'Belum ada referensi' : 'Tidak ada di filter ini'}
                </p>
                <p className="text-xs text-[#777985] mt-1 max-w-[380px] leading-relaxed">
                  {resources.length === 0
                    ? 'Simpan library atau alat pertama yang kamu temukan — isi nama, gunanya, dan link videonya di atas.'
                    : 'Pilih “Semua”, atau tambahkan referensi baru ke kelompok ini.'}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2" data-purpose="resource-list">
                {visible.map((r, i) => {
                  const kartu = (
                    <ResourceCard
                      resource={r}
                      group={groups.find((g) => g.id === r.group_id) || null}
                      baru={baruId === r.id}
                      onOpen={() => onOpenResource(r)}
                    />
                  );
                  // Kartu yang baru ditutup (kembali dari detail) tampil langsung
                  // tanpa Reveal supaya shared element-nya terlihat saat transisi.
                  if (skipRevealId === r.id) {
                    return <div key={r.id} className="min-w-0">{kartu}</div>;
                  }
                  return (
                    <Reveal key={r.id} delay={Math.min(i * 50, 300)}>
                      {kartu}
                    </Reveal>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </main>
  );
}

/* ---------- Kartu referensi ---------- */
function ResourceCard({ resource, group, baru = false, onOpen }) {
  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Buka referensi ${resource.nama}`}
      onClick={onOpen}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onOpen();
        }
      }}
      // Nama ini dipakai browser untuk animasi kartu → detail (shared element)
      style={{ viewTransitionName: `resource-${resource.id}` }}
      className={`group relative flex flex-col h-full w-full rounded-[22px] bg-white p-4 border hover:border-[#D8D9E0] hover:shadow-md transition-all cursor-pointer ${
        baru ? 'border-[#8BC34A] ring-2 ring-[#B8F58A]/60' : 'border-[#F0F1F6]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <span className="w-9 h-9 rounded-full bg-[#F2F3F8] text-[#111116] flex items-center justify-center shrink-0">
          <ArchiveGlyph className="w-4 h-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-[#111116] truncate">{resource.nama}</h2>
          <span
            className={`inline-flex items-center mt-0.5 h-5 px-2 rounded-full text-[10px] font-semibold ${
              group ? 'bg-[#F2F3F8] text-[#3D3D46]' : 'bg-[#FFF4EC] text-[#8A4B16]'
            }`}
          >
            {group ? group.nama : 'Tanpa kelompok'}
          </span>
        </div>
        <span className="shrink-0 w-7 h-7 rounded-full bg-[#F2F3F8] text-[#777985] group-hover:bg-[#080812] group-hover:text-white flex items-center justify-center transition-colors">
          <ChevronRightIcon />
        </span>
      </div>

      <p className="mt-2.5 text-xs text-[#5B5D6B] leading-relaxed line-clamp-2">
        {resource.deskripsi || 'Belum ada deskripsi.'}
      </p>

      <div className="mt-auto pt-3 flex items-center justify-between gap-2">
        {resource.link_video ? (
          <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#F4F9EE] text-[#376A0E] text-[11px] font-semibold min-w-0">
            <PlayGlyph className="w-3 h-3 shrink-0" />
            <span className="truncate">{hostOf(resource.link_video)}</span>
          </span>
        ) : (
          <span className="text-[11px] text-muted">Tanpa link video</span>
        )}
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#C8C5CC]">
          Buka
        </span>
      </div>
    </article>
  );
}

/* ---------- Detail satu referensi + form ubah ---------- */
function ResourceDetail({
  resource,
  resources,
  groups,
  onUpdateResource,
  onDeleteResource,
  onOpenResource,
  onBack,
}) {
  const [editing, setEditing] = useState(false);
  const group = groups.find((g) => g.id === resource.group_id) || null;
  const lain = resources.filter((r) => r.id !== resource.id);

  const save = async (id, data) => {
    await onUpdateResource(id, data);
    setEditing(false);
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 relative z-10">
      {/* Bar atas: kembali + aksi */}
      <div className="flex items-center justify-between gap-3 mb-4 md:mb-5">
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-charcoal transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-[#F2F3F8] group-hover:bg-[#E8E9F0] flex items-center justify-center transition-colors">
            <ArrowLeftIcon />
          </span>
          <span>Semua referensi</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-pressed={editing}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors active:scale-95"
          >
            <PencilIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{editing ? 'Batal ubah' : 'Ubah'}</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteResource(resource)}
            aria-label={`Hapus referensi ${resource.nama}`}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors active:scale-95"
          >
            <TrashIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hapus</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="flex flex-col gap-4 min-w-0">
          {/* Hero referensi — nama sama dengan kartu asal untuk shared element.
              Sengaja tanpa Reveal agar langsung terlihat saat transisi berjalan. */}
          <div
            className="relative overflow-hidden rounded-[26px] border border-[#EDEEF4] bg-gradient-to-br from-white via-[#FBFBFD] to-[#F3F4F9] p-5 md:p-7 shadow-[0_2px_14px_rgba(17,17,22,0.03)]"
            style={{ viewTransitionName: `resource-${resource.id}` }}
          >
            <div className="pointer-events-none absolute -right-16 -top-24 w-72 h-72 rounded-full bg-[#B8F58A]/20 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-onyx text-white text-[11px] font-semibold tracking-tight">
                <ArchiveGlyph className="w-3 h-3" />
                {group ? group.nama : 'Tanpa kelompok'}
              </span>

              <h1 className="mt-3 text-2xl md:text-[32px] font-extrabold tracking-tight leading-[1.2] text-charcoal break-words">
                {resource.nama}
              </h1>

              <p className="mt-3 text-sm text-[#3D3D46] leading-relaxed whitespace-pre-line">
                {resource.deskripsi || 'Belum ada deskripsi untuk referensi ini.'}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {resource.link_video ? (
                  <a
                    href={resource.link_video}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#080812] text-white text-xs font-semibold hover:brightness-125 transition-all active:scale-95"
                  >
                    <PlayGlyph className="w-3.5 h-3.5" />
                    Tonton video
                    <span className="text-white/55 font-medium">{hostOf(resource.link_video)}</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white border border-[#D8D9E0] text-xs font-medium text-muted">
                    <LinkIcon className="w-3.5 h-3.5" />
                    Belum ada link video
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white border border-[#D8D9E0] text-xs font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors active:scale-95"
                >
                  <PencilIcon className="w-3.5 h-3.5" />
                  {editing ? 'Tutup form' : 'Ubah referensi'}
                </button>
              </div>
            </div>
          </div>

          {editing && (
            <SectionCard title="Ubah referensi" badge="edit" delay={0}>
              <EditResourceForm
                resource={resource}
                groups={groups}
                onSave={save}
                onCancel={() => setEditing(false)}
              />
            </SectionCard>
          )}
        </div>

        {/* Rail kanan (desktop) */}
        <aside className="hidden lg:flex flex-col gap-4 lg:sticky lg:top-6">
          <div className="rounded-[22px] border border-[#EDEEF4] bg-white p-4 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <h2 className="text-sm font-bold text-charcoal">Referensi lainnya</h2>
            <p className="text-[11px] text-muted mt-0.5">Yang tersimpan di library kamu</p>

            {lain.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-1">
                {lain.map((r) => {
                  const g = groups.find((x) => x.id === r.group_id) || null;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => onOpenResource(r)}
                        className="w-full text-left rounded-xl px-2.5 py-2 hover:bg-[#F2F3F8] transition-colors group"
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-charcoal truncate">{r.nama}</span>
                          <ChevronRightIcon className="w-3 h-3 ml-auto shrink-0 text-[#C8C5CC] group-hover:text-charcoal transition-colors" />
                        </span>
                        <span className="text-[11px] text-muted">{g ? g.nama : 'Tanpa kelompok'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-muted mt-3">Belum ada referensi lain.</p>
            )}
          </div>

          <div className="rounded-[22px] border border-[#EDEEF4] bg-white p-4 shadow-[0_2px_14px_rgba(17,17,22,0.03)]">
            <h2 className="text-sm font-bold text-charcoal">Kelompok</h2>
            <p className="text-[11px] text-muted mt-0.5">
              {group ? 'Referensi ini masuk ke kelompok ini.' : 'Referensi ini belum masuk kelompok.'}
            </p>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#F8F8FB] px-3 py-2.5">
              <span className="w-7 h-7 rounded-full bg-white text-[#111116] flex items-center justify-center shrink-0 shadow-sm">
                <GroupGlyph className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-semibold text-charcoal truncate">
                {group ? group.nama : 'Tanpa kelompok'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 h-10 rounded-full border border-[#D8D9E0] bg-white text-xs font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors"
          >
            <ArrowLeftIcon />
            Lihat semua referensi
          </button>
        </aside>
      </div>
    </main>
  );
}

/* ---------- Form ubah referensi ---------- */
function EditResourceForm({ resource, groups, onSave, onCancel }) {
  const [form, setForm] = useState({
    nama: resource.nama,
    deskripsi: resource.deskripsi || '',
    link_video: resource.link_video || '',
    group_id: resource.group_id ? String(resource.group_id) : '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const setField = (key) => (ev) => setForm((f) => ({ ...f, [key]: ev.target.value }));

  const submit = async (ev) => {
    ev.preventDefault();
    if (saving) return;
    const nama = form.nama.trim();
    const deskripsi = form.deskripsi.trim();
    if (!nama) {
      setError('Nama referensi wajib diisi.');
      return;
    }
    if (!deskripsi) {
      setError('Tulis singkat gunanya — biar nanti tidak lupa.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(resource.id, {
        nama,
        deskripsi,
        link_video: normalizeLink(form.link_video),
        group_id: form.group_id ? Number(form.group_id) : null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2.5">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="flex items-center bg-[#F8F8FB] border border-[#D8D9E0] rounded-full pl-2 pr-1 py-1">
          <span className="w-7 h-7 rounded-full bg-onyx text-white flex items-center justify-center shrink-0">
            <ArchiveGlyph className="w-3.5 h-3.5" />
          </span>
          <input
            type="text"
            value={form.nama}
            onChange={setField('nama')}
            placeholder="Nama library / alat"
            aria-label="Nama referensi"
            autoComplete="off"
            className="w-full bg-transparent outline-none px-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium"
          />
        </div>
        <select
          value={form.group_id}
          onChange={setField('group_id')}
          aria-label="Kelompok referensi"
          className="w-full bg-[#F8F8FB] border border-[#D8D9E0] rounded-full px-3.5 py-2.5 text-xs text-[#111116] font-medium outline-none focus:ring-2 focus:ring-onyx/20 cursor-pointer"
        >
          <option value="">Tanpa kelompok</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nama}
            </option>
          ))}
        </select>
      </div>

      <textarea
        value={form.deskripsi}
        onChange={setField('deskripsi')}
        rows={3}
        placeholder="Gunanya untuk apa?"
        aria-label="Deskripsi gunanya"
        className="w-full resize-none bg-[#F8F8FB] border border-[#D8D9E0] rounded-2xl px-3.5 py-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium outline-none focus:ring-2 focus:ring-onyx/20"
      />

      <div className="flex items-center bg-[#F8F8FB] border border-[#D8D9E0] rounded-full pl-2 pr-1 py-1">
        <span className="w-7 h-7 rounded-full bg-[#F2F3F8] text-[#5B5D6B] flex items-center justify-center shrink-0">
          <LinkIcon className="w-3.5 h-3.5" />
        </span>
        <input
          type="text"
          value={form.link_video}
          onChange={setField('link_video')}
          placeholder="Link video (opsional)"
          aria-label="Link video referensi"
          autoComplete="off"
          className="w-full bg-transparent outline-none px-2.5 text-xs text-[#111116] placeholder-[#777985] font-medium"
        />
      </div>

      {error && <p className="text-[11px] text-rose-500 font-medium px-1">{error}</p>}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={saving}
          className="h-9 px-4 rounded-full bg-[#B8F58A] hover:bg-[#a9f074] disabled:opacity-60 text-[11px] font-bold text-[#111116] transition-transform active:scale-95"
        >
          {saving ? 'Menyimpan…' : 'Simpan perubahan'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-4 rounded-full border border-[#D8D9E0] bg-white text-[11px] font-semibold text-charcoal hover:bg-[#F2F3F8] transition-colors"
        >
          Batal
        </button>
      </div>
    </form>
  );
}

/* ---------- Bagian kartu isi ---------- */
function SectionCard({ title, badge, delay = 0, children }) {
  return (
    <Reveal
      className="rounded-[22px] border border-[#EDEEF4] bg-white p-5 md:p-6 shadow-[0_2px_14px_rgba(17,17,22,0.03)]"
      delay={delay}
    >
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-sm font-bold text-charcoal">{title}</h2>
        {badge !== undefined && badge !== '' && (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted bg-[#F2F3F8] px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </div>
      {children}
    </Reveal>
  );
}

function FilterPill({ aktif, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={aktif}
      className={`h-7 px-3 rounded-full text-[11px] font-semibold transition-colors ${
        aktif ? 'bg-[#080812] text-white' : 'bg-[#F2F3F8] text-[#3D3D46] hover:bg-[#E8E9F0]'
      }`}
    >
      {children}
    </button>
  );
}

/* ---------- Ikon lokal ---------- */
function ArchiveGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <rect x="3.5" y="4.5" width="17" height="4" rx="1.2" />
      <path d="M5 8.5v10a1 1 0 001 1h12a1 1 0 001-1v-10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 12.5h5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GroupGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
      <path
        d="M3.75 7.5A1.5 1.5 0 015.25 6h3.4a1.5 1.5 0 011.2.6l.9 1.2a1.5 1.5 0 001.2.6h6.8a1.5 1.5 0 011.5 1.5v8.6a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5V7.5z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlayGlyph({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M8 5.5v13l11-6.5-11-6.5z" />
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
