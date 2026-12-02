import { useEffect, useRef } from 'react';

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

const LEVELS = 18;
const LEVEL_MIN = 0.1;
const LEVEL_MAX = 1.02;
const MAJOR_EVERY = 4;
const LINE_RGB = '232, 232, 226';

// 辺のペアを [開始, 終了, 開始, 終了] の平坦な配列で持つ(ホットループで配列を作らない)
const SEG_TABLE: number[][] = [
  [],
  [3, 2],
  [2, 1],
  [3, 1],
  [0, 1],
  [0, 3, 2, 1],
  [0, 2],
  [0, 3],
  [0, 3],
  [0, 2],
  [0, 1, 3, 2],
  [0, 1],
  [3, 1],
  [2, 1],
  [3, 2],
  [],
];

// 描画は30fpsで十分(動きが非常にゆっくりなため)
const FRAME_MS = 1000 / 30;

export default function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = 0;
    let height = 0;
    let cx = 0;
    let cy = 0;
    let radius = 0;
    let raf = 0;
    let last = 0;
    let time = 40;
    let visible = true;

    let step = 12;
    let ui = 1;
    let nx = 0;
    let ny = 0;
    let field = new Float32Array(0);
    let geoR = new Float32Array(0); // 山頂からの正規化距離(リサイズ時のみ計算)
    let geoA = new Float32Array(0); // 山頂からの角度(リサイズ時のみ計算)
    let colTerm = new Float32Array(0); // 列ごとの項(毎フレーム)

    // 等高線の補間で使う作業用の変数(オブジェクトを作らないため外に置く)
    let ex = 0;
    let ey = 0;
    let qx0 = 0;
    let qy0 = 0;
    let qx1 = 0;
    let qy1 = 0;
    let vTL = 0;
    let vTR = 0;
    let vBR = 0;
    let vBL = 0;
    let lvl = 0;

    const pointer = { x: 0, y: 0, active: false };
    const smooth = { x: 0, y: 0, w: 0 };

    const place = () => {
      // CSS側の並び方(横並び/縦積み)をそのまま読み取る
      const bottomEl = document.querySelector('.hero-bottom');
      const stacked = bottomEl
        ? getComputedStyle(bottomEl).flexDirection === 'column'
        : width <= 768;
      const desktop = !stacked;
      const rect = canvas.getBoundingClientRect();
      const margin = Math.max(10, height * 0.022);

      const header = document.querySelector('.header');
      let top = header
        ? header.getBoundingClientRect().bottom - rect.top + margin
        : margin;

      let bottom = height - margin;

      const aside = document.querySelector('.hero-aside');
      if (aside) {
        const r = aside.getBoundingClientRect();
        if (r.height > 0) {
          bottom = Math.min(bottom, r.top - rect.top - margin);
        }
      }

      let left = margin;

      const text = document.querySelector('.hero-text');
      if (text) {
        const r = text.getBoundingClientRect();
        if (r.height > 0) {
          if (desktop) {
            left = Math.max(left, r.right - rect.left + margin);
          } else {
            top = Math.max(top, r.bottom - rect.top + margin);
          }
        }
      }

      const right = width - margin;

      radius = Math.max(
        24,
        Math.min(
          (right - left) * 0.4,
          (bottom - top) * 0.4,
          desktop ? height * 0.29 : width * 0.39
        )
      );

      cx = (left + right) / 2;
      cy = (top + bottom) / 2;
    };

    // 毎フレーム変わらない値(距離と角度)を先に計算しておく
    const buildGeometry = () => {
      geoR = new Float32Array(nx * ny);
      geoA = new Float32Array(nx * ny);
      colTerm = new Float32Array(nx);

      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const dx = i * step - cx;
          const dy = (j * step - cy) / 0.92;
          geoR[j * nx + i] = Math.sqrt(dx * dx + dy * dy) / (radius * 1.25);
          geoA[j * nx + i] = Math.atan2(dy, dx);
        }
      }
    };

    // 地形の高さを全格子点について計算する
    const computeField = (t: number, scale: number) => {
      const inv = step / scale;
      const pw = smooth.w;
      const ps = radius * 0.55;
      const psq = ps * ps;
      const pcut = psq * 9;

      for (let i = 0; i < nx; i++) {
        colTerm[i] = Math.sin(i * inv * 3.7 - t * 0.13) * 0.9;
      }

      for (let j = 0; j < ny; j++) {
        const v = j * inv;
        const rowTerm = Math.sin(v * 2.3 + t * 0.11) * 1.4;
        const row = j * nx;
        const y = j * step;

        for (let i = 0; i < nx; i++) {
          const u = i * inv;
          const n =
            Math.sin(u * 3.1 + rowTerm + t * 0.07) * 0.5 +
            Math.sin(v * 4.3 - u * 1.7 + t * 0.09 + 1.3) * 0.3 +
            Math.sin((u + v) * 6.1 + colTerm[i]) * 0.2;
          let h = (0.5 + 0.5 * n) * 0.42;

          const a = geoA[row + i];
          const wobble =
            1 +
            0.14 * Math.sin(a * 3 + 0.6 + t * 0.2) +
            0.08 * Math.sin(a * 5 - 1.0 - t * 0.15);
          const d = geoR[row + i] / wobble;
          if (d < 3.2) h += 0.8 * Math.exp(-d * d * 1.6);

          if (pw > 0.001) {
            const px = i * step - smooth.x;
            const py = y - smooth.y;
            const q = px * px + py * py;
            if (q < pcut) h += 0.22 * pw * Math.exp(-q / psq);
          }

          field[row + i] = h;
        }
      }
    };

    const lerpT = (l: number, a: number, b: number) =>
      b === a ? 0.5 : (l - a) / (b - a);

    const edge = (e: number) => {
      switch (e) {
        case 0:
          ex = qx0 + step * lerpT(lvl, vTL, vTR);
          ey = qy0;
          break;
        case 1:
          ex = qx1;
          ey = qy0 + step * lerpT(lvl, vTR, vBR);
          break;
        case 2:
          ex = qx0 + step * lerpT(lvl, vBL, vBR);
          ey = qy1;
          break;
        default:
          ex = qx0;
          ey = qy0 + step * lerpT(lvl, vTL, vBL);
      }
    };

    const draw = (dt: number) => {
      if (!reducedMotion) {
        time += dt;
        const k = 1 - Math.exp(-dt * 5);
        smooth.x += (pointer.x - smooth.x) * k;
        smooth.y += (pointer.y - smooth.y) * k;
        smooth.w += ((pointer.active ? 1 : 0) - smooth.w) * k;
      }

      ctx.clearRect(0, 0, width, height);

      computeField(time, Math.min(width, height) * 1.1);

      const dl = (LEVEL_MAX - LEVEL_MIN) / (LEVELS - 1);
      const paths: Path2D[] = [];
      for (let k = 0; k < LEVELS; k++) {
        paths.push(new Path2D());
      }

      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          vTL = field[j * nx + i];
          vTR = field[j * nx + i + 1];
          vBR = field[(j + 1) * nx + i + 1];
          vBL = field[(j + 1) * nx + i];

          const lo = Math.min(vTL, vTR, vBR, vBL);
          const hi = Math.max(vTL, vTR, vBR, vBL);
          const kMin = Math.max(0, Math.ceil((lo - LEVEL_MIN) / dl));
          const kMax = Math.min(LEVELS - 1, Math.floor((hi - LEVEL_MIN) / dl));
          if (kMin > kMax) continue;

          qx0 = i * step;
          qy0 = j * step;
          qx1 = qx0 + step;
          qy1 = qy0 + step;

          for (let k = kMin; k <= kMax; k++) {
            lvl = LEVEL_MIN + k * dl;
            const idx =
              (vTL >= lvl ? 8 : 0) |
              (vTR >= lvl ? 4 : 0) |
              (vBR >= lvl ? 2 : 0) |
              (vBL >= lvl ? 1 : 0);
            const segs = SEG_TABLE[idx];

            for (let s = 0; s < segs.length; s += 2) {
              edge(segs[s]);
              const ax = ex;
              const ay = ey;
              edge(segs[s + 1]);
              paths[k].moveTo(ax, ay);
              paths[k].lineTo(ex, ey);
            }
          }
        }
      }

      ctx.lineCap = 'butt';

      for (let k = 0; k < LEVELS; k++) {
        const norm = k / (LEVELS - 1);
        const major = k % MAJOR_EVERY === 0;
        const alpha = 0.1 + 0.3 * norm + (major ? 0.1 : 0);

        ctx.lineWidth = (major ? 1.3 : 0.8) * ui;

        ctx.strokeStyle = `rgba(${LINE_RGB}, ${alpha})`;
        ctx.stroke(paths[k]);
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      ui = clamp(width / 1440, 0.8, 2);
      step = clamp(Math.round(Math.max(width, height) / 120), 10, 22);
      nx = Math.ceil(width / step) + 1;
      ny = Math.ceil(height / step) + 1;
      field = new Float32Array(nx * ny);

      place();
      buildGeometry();

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      draw(0);
    };

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      if (last && now - last < FRAME_MS - 1) return;

      const dt = last ? Math.min(now - last, 100) / 1000 : 1 / 30;
      last = now;
      draw(dt);
    };

    const start = () => {
      if (raf || !visible || reducedMotion) return;
      last = 0;
      raf = requestAnimationFrame(render);
    };

    const stop = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = clamp(event.clientX - rect.left, 0, rect.width);
      pointer.y = clamp(event.clientY - rect.top, 0, rect.height);
      pointer.active =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (smooth.w < 0.001) {
        smooth.x = pointer.x;
        smooth.y = pointer.y;
      }
    };

    const clearPointer = () => {
      pointer.active = false;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });

    const observer = new ResizeObserver(resize);

    resize();

    io.observe(canvas);
    observer.observe(canvas);

    document.fonts?.ready.then(resize);

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('blur', clearPointer);

    start();

    return () => {
      stop();
      io.disconnect();
      observer.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('blur', clearPointer);
    };
  }, []);

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
