import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Partikel disusun jadi buku terbuka 3D yang mengambang miring. Klik = buyar, 10 detik kemudian menyatu lagi.
const SCATTER_MS = 5000;
const RETURN_MS = 5000;

export default function ParticleBook({ className = '', ...rest }) {
  const wrapRef = useRef(null);
  const scatterRef = useRef(() => {});
  const hitRef = useRef(() => false);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearAlpha(0);
    renderer.domElement.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    // Pandangan dari atas-depan, seperti melihat buku rebah di atas meja.
    const viewDir = new THREE.Vector3(0.4, 2.0, 2.6).normalize();
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(38 / 2));

    const book = new THREE.Group();
    scene.add(book);

    // ===== Buku rebah terbuka: halaman melengkung, tumpukan lembar, sampul di bawah =====
    const COUNT = 8284;
    const TOP_N = 2600; // partikel isi per halaman paling atas
    const LINE_COUNT = 11; // baris "tulisan" per halaman
    const LINE_N = 32;
    const LEAVES = 5; // lembaran halaman di bawah halaman atas
    const LEAF_N = 130; // tepi per lembaran per sisi
    const COVER_N = 220; // tepi sampul per sisi
    const SPINE_N = 320;
    const W = 1.05; // lebar satu halaman dari punggung
    const D = 1.3; // kedalaman halaman

    const home = new Float32Array(COUNT * 3);
    const scatter = new Float32Array(COUNT * 3);
    const current = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const speed = new Float32Array(COUNT);

    const C = {
      ink: new THREE.Color('#1b1b25'),
      navy: new THREE.Color('#2a2f66'),
      blue: new THREE.Color('#3558ff'),
      violet: new THREE.Color('#7c3aed'),
      sky: new THREE.Color('#0ea5e9'),
      teal: new THREE.Color('#14b8a6'),
      pink: new THREE.Color('#ec4899'),
      orange: new THREE.Color('#f97316'),
      lime: new THREE.Color('#b8f58a'),
    };

    const pickColor = (kind) => {
      const r = Math.random();
      if (kind === 'line') {
        return r < 0.6 ? C.ink : r < 0.85 ? C.navy : r < 0.96 ? C.violet : C.lime;
      }
      if (kind === 'edge') {
        return r < 0.42 ? C.navy : r < 0.64 ? C.ink : r < 0.82 ? C.violet : r < 0.93 ? C.blue : C.lime;
      }
      return r < 0.26
        ? C.blue
        : r < 0.46
          ? C.violet
          : r < 0.62
            ? C.sky
            : r < 0.77
              ? C.teal
              : r < 0.88
                ? C.pink
                : r < 0.94
                  ? C.orange
                  : r < 0.975
                    ? C.lime
                    : C.navy;
    };

    let n = 0;
    const add = (x, y, z, kind = 'page') => {
      if (n >= COUNT) return;
      const i3 = n * 3;
      home[i3] = x;
      home[i3 + 1] = y;
      home[i3 + 2] = z;
      current[i3] = x;
      current[i3 + 1] = y;
      current[i3 + 2] = z;
      const c = pickColor(kind);
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
      speed[n] = 0.04 + Math.random() * 0.05;
      n += 1;
    };

    // Halaman rebah: x = ke kiri/kanan dari punggung, z = ke depan/belakang, y = tebal lengkung.
    const pageY = (u) => 0.075 * Math.sin(Math.PI * Math.min(u / W, 1));

    for (let side = -1; side <= 1; side += 2) {
      // Isi halaman paling atas
      for (let i = 0; i < TOP_N; i += 1) {
        const u = Math.sqrt(Math.random()) * W;
        const v = (Math.random() - 0.5) * D;
        add(side * u, pageY(u), v, 'page');
      }
      // Baris tulisan di halaman atas
      for (let l = 0; l < LINE_COUNT; l += 1) {
        const v = -0.5 + (l / (LINE_COUNT - 1)) * 1.0 + (Math.random() - 0.5) * 0.008;
        for (let i = 0; i < LINE_N; i += 1) {
          const u = (0.14 + Math.random() * 0.72) * W;
          add(side * u, pageY(u) + 0.007, v, 'line');
        }
      }
      // Tepi halaman atas (depan, belakang, luar)
      for (let i = 0; i < 60; i += 1) {
        const u = Math.random() * W;
        add(side * u, pageY(u) + 0.008, D / 2, 'edge');
        add(side * Math.random() * W, pageY(Math.random() * W) + 0.008, -D / 2, 'edge');
      }
      for (let i = 0; i < 40; i += 1) {
        add(side * W, pageY(W) + 0.008, (Math.random() - 0.5) * D, 'edge');
      }
      // Lembaran halaman di bawahnya: hanya tepi yang tampak
      for (let leaf = 1; leaf <= LEAVES; leaf += 1) {
        const w = W - 0.02 * leaf;
        const yOff = -0.013 * leaf;
        for (let i = 0; i < LEAF_N; i += 1) {
          const r = Math.random();
          if (r < 0.42) {
            const u = Math.random() * w;
            add(side * u, pageY(u) + yOff, D / 2, 'edge');
          } else if (r < 0.84) {
            const u = Math.random() * w;
            add(side * u, pageY(u) + yOff, -D / 2, 'edge');
          } else {
            add(side * w, pageY(w) + yOff, (Math.random() - 0.5) * D, 'edge');
          }
        }
      }
      // Sampul keras di bawah semua halaman
      const cw = W + 0.07;
      const cd = D / 2 + 0.045;
      const cy = -0.095;
      for (let i = 0; i < COVER_N; i += 1) {
        const r = Math.random();
        const y = cy + (Math.random() - 0.5) * 0.012;
        if (r < 0.4) {
          add(side * Math.random() * cw, y, cd, 'edge');
        } else if (r < 0.8) {
          add(side * Math.random() * cw, y, -cd, 'edge');
        } else {
          add(side * cw, y, (Math.random() - 0.5) * (cd * 2), 'edge');
        }
      }
    }

    // Punggung buku menjembatani sampul dan halaman
    for (let i = 0; i < SPINE_N; i += 1) {
      add(
        (Math.random() - 0.5) * 0.055,
        -0.105 + Math.random() * 0.13,
        (Math.random() - 0.5) * (D + 0.09),
        'edge',
      );
    }

    const makeScatter = () => {
      for (let i = 0; i < COUNT; i += 1) {
        const i3 = i * 3;
        const hx = home[i3];
        const hy = home[i3 + 1];
        const hz = home[i3 + 2];
        const len = Math.hypot(hx, hy, hz) || 1;
        scatter[i3] = (Math.random() - 0.5) * 4.0 + (hx / len) * 0.8;
        scatter[i3 + 1] = (Math.random() - 0.5) * 2.4 + (hy / len) * 0.8 + 0.15;
        scatter[i3 + 2] = (Math.random() - 0.5) * 2.4 + (hz / len) * 0.8;
      }
    };
    makeScatter();

    const geometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(current, 3);
    geometry.setAttribute('position', posAttr);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Titik bundar padat (bukan kotak bawaan PointsMaterial).
    const sprite = document.createElement('canvas');
    sprite.width = 64;
    sprite.height = 64;
    const ctx = sprite.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.68, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const dot = new THREE.CanvasTexture(sprite);

    const material = new THREE.PointsMaterial({
      size: 0.012,
      map: dot,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.05,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    book.add(points);

    // Kotak tak terlihat seukuran buku: hanya area ini yang bisa diklik.
    const hitGeo = new THREE.BoxGeometry(2 * (W + 0.07), 0.2, D + 0.09);
    const hitMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = -0.01;
    book.add(hitMesh);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    hitRef.current = (clientX, clientY) => {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObject(hitMesh, false).length > 0;
    };

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Layar sempit = kamera mundur, supaya buku tetap utuh di tengah.
      const dist = Math.max(4.1, 4.3 / Math.max(camera.aspect, 0.35));
      camera.position.copy(viewDir).multiplyScalar(dist);
      camera.lookAt(0, -0.02, 0);
      camera.updateProjectionMatrix();
      // Ukuran titik enak dilihat dari kanvas kecil sampai fullscreen.
      const targetPx = Math.min(5.2, Math.max(1.9, h / 170)) * pixelRatio;
      material.size = (targetPx * 2 * dist * tanHalfFov) / (h * pixelRatio);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const state = { phase: 'idle', since: 0 };
    let raf = 0;
    let last = performance.now();
    const start = last;

    const scatterNow = () => {
      makeScatter();
      state.phase = 'scatter';
      state.since = performance.now();
    };
    scatterRef.current = scatterNow;

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (state.phase === 'scatter' && now - state.since > SCATTER_MS) {
        state.phase = 'return';
        state.since = now;
      } else if (state.phase === 'return' && now - state.since > RETURN_MS) {
        state.phase = 'idle';
      }

      const target = state.phase === 'scatter' ? scatter : home;
      for (let i = 0; i < COUNT; i += 1) {
        const i3 = i * 3;
        const s = state.phase === 'return' ? speed[i] * 0.5 : speed[i];
        const k = 1 - Math.pow(1 - s, dt * 60);
        current[i3] += (target[i3] - current[i3]) * k;
        current[i3 + 1] += (target[i3 + 1] - current[i3 + 1]) * k;
        current[i3 + 2] += (target[i3 + 2] - current[i3 + 2]) * k;
      }
      posAttr.needsUpdate = true;

      if (!reduceMotion) {
        const t = (now - start) / 1000;
        // Buku mengambang: miring diagonal, bergoyang pelan, naik-turun.
        book.rotation.x = 0.14 + Math.sin(t * 0.27) * 0.04;
        book.rotation.y = 0.32 + Math.sin(t * 0.35) * 0.1;
        book.rotation.z = -0.42 + Math.sin(t * 0.3) * 0.05;
        book.position.y = 0.05 + Math.sin(t * 0.6) * 0.06;
      } else {
        book.rotation.set(0.14, 0.32, -0.42);
        book.position.y = 0.05;
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.remove(book);
      geometry.dispose();
      material.dispose();
      hitGeo.dispose();
      hitMat.dispose();
      dot.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === wrap) wrap.removeChild(renderer.domElement);
      scatterRef.current = () => {};
      hitRef.current = () => false;
    };
  }, []);

  const onKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      scatterRef.current();
    }
  };

  return (
    <div
      ref={wrapRef}
      role="button"
      tabIndex={0}
      aria-label="Buku partikel. Klik untuk menyebarkan, menyatu lagi setelah 5 detik."
      title="Klik untuk menyebarkan partikel"
      onClick={(event) => {
        if (hitRef.current(event.clientX, event.clientY)) scatterRef.current();
      }}
      onPointerMove={(event) => {
        event.currentTarget.style.cursor = hitRef.current(event.clientX, event.clientY)
          ? 'pointer'
          : 'default';
      }}
      onKeyDown={onKeyDown}
      className={`relative select-none ${className}`}
      {...rest}
    />
  );
}
