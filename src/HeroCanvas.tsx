import { useEffect, useRef } from 'react';

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

const LEVELS = 18;
const LEVEL_MIN = 0.1;
const LEVEL_MAX = 1.02;
const MAJOR_EVERY = 4;
const LINE_RGB = '232, 232, 226';
const FRAME_MS = 1000 / 45;
const LEVEL_STEP = (LEVEL_MAX - LEVEL_MIN) / (LEVELS - 1);

const LEVEL_STYLES = Array.from({ length: LEVELS }, (_, k) => {
  const norm = k / (LEVELS - 1);
  const major = k % MAJOR_EVERY === 0;
  const alpha = 0.1 + 0.3 * norm + (major ? 0.1 : 0);

  return {
    strokeStyle: `rgba(${LINE_RGB}, ${alpha})`,
    lineWidth: major ? 1.3 : 0.8,
  };
});

// 辺のペアを [開始, 終了, 開始, 終了] の形式で保持
const SEG_TABLE: readonly (readonly number[])[] = [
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
    let visible = false;
    let disposed = false;

    let step = 12;
    let ui = 1;
    let nx = 0;
    let ny = 0;

    let field = new Float32Array(0);
    let geoR = new Float32Array(0);
    let geoA = new Float32Array(0);
    let colTerm = new Float32Array(0);

    let rectLeft = 0;
    let rectTop = 0;
    let rectRight = 0;
    let rectBottom = 0;

    let lastClientX = 0;
    let lastClientY = 0;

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

    const updateCanvasRect = () => {
      const rect = canvas.getBoundingClientRect();

      rectLeft = rect.left;
      rectTop = rect.top;
      rectRight = rect.right;
      rectBottom = rect.bottom;

      pointer.x = clamp(lastClientX - rectLeft, 0, width);
      pointer.y = clamp(lastClientY - rectTop, 0, height);

      pointer.active =
        lastClientX >= rectLeft &&
        lastClientX <= rectRight &&
        lastClientY >= rectTop &&
        lastClientY <= rectBottom;
    };

    const place = () => {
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

    const buildGeometry = () => {
      geoR = new Float32Array(nx * ny);
      geoA = new Float32Array(nx * ny);
      colTerm = new Float32Array(nx);

      for (let j = 0; j < ny; j++) {
        const y = (j * step - cy) / 0.92;
        const row = j * nx;

        for (let i = 0; i < nx; i++) {
          const dx = i * step - cx;
          const index = row + i;

          geoR[index] =
            Math.sqrt(dx * dx + y * y) / (radius * 1.25);

          geoA[index] = Math.atan2(y, dx);
        }
      }
    };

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

          const index = row + i;
          const a = geoA[index];

          const wobble =
            1 +
            0.14 * Math.sin(a * 3 + 0.6 + t * 0.2) +
            0.08 * Math.sin(a * 5 - 1.0 - t * 0.15);

          const d = geoR[index] / wobble;

          if (d < 3.2) {
            h += 0.8 * Math.exp(-d * d * 1.6);
          }

          if (pw > 0.001) {
            const px = i * step - smooth.x;
            const py = y - smooth.y;
            const q = px * px + py * py;

            if (q < pcut) {
              h += 0.22 * pw * Math.exp(-q / psq);
            }
          }

          field[index] = h;
        }
      }
    };

    const edge = (e: number) => {
      switch (e) {
        case 0: {
          const t =
            vTR === vTL ? 0.5 : (lvl - vTL) / (vTR - vTL);
          ex = qx0 + step * t;
          ey = qy0;
          break;
        }

        case 1: {
          const t =
            vBR === vTR ? 0.5 : (lvl - vTR) / (vBR - vTR);
          ex = qx1;
          ey = qy0 + step * t;
          break;
        }

        case 2: {
          const t =
            vBR === vBL ? 0.5 : (lvl - vBL) / (vBR - vBL);
          ex = qx0 + step * t;
          ey = qy1;
          break;
        }

        default: {
          const t =
            vBL === vTL ? 0.5 : (lvl - vTL) / (vBL - vTL);
          ex = qx0;
          ey = qy0 + step * t;
          break;
        }
      }
    };

    const paths = new Array<Path2D>(LEVELS);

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

      for (let k = 0; k < LEVELS; k++) {
        paths[k] = new Path2D();
      }

      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const index = j * nx + i;

          vTL = field[index];
          vTR = field[index + 1];
          vBR = field[index + nx + 1];
          vBL = field[index + nx];

          const lo = Math.min(vTL, vTR, vBR, vBL);
          const hi = Math.max(vTL, vTR, vBR, vBL);

          const kMin = Math.max(
            0,
            Math.ceil((lo - LEVEL_MIN) / LEVEL_STEP)
          );

          const kMax = Math.min(
            LEVELS - 1,
            Math.floor((hi - LEVEL_MIN) / LEVEL_STEP)
          );

          if (kMin > kMax) continue;

          qx0 = i * step;
          qy0 = j * step;
          qx1 = qx0 + step;
          qy1 = qy0 + step;

          for (let k = kMin; k <= kMax; k++) {
            lvl = LEVEL_MIN + k * LEVEL_STEP;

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
        const style = LEVEL_STYLES[k];

        ctx.lineWidth = style.lineWidth * ui;
        ctx.strokeStyle = style.strokeStyle;
        ctx.stroke(paths[k]);
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();

      const nextWidth = Math.max(1, rect.width);
      const nextHeight = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      const nextStep = clamp(
        Math.round(Math.max(nextWidth, nextHeight) / 120),
        10,
        22
      );

      const previousNx = nx;
      const previousNy = ny;
      const previousStep = step;
      const previousCx = cx;
      const previousCy = cy;
      const previousRadius = radius;

      width = nextWidth;
      height = nextHeight;

      ui = clamp(width / 1440, 0.8, 2);
      step = nextStep;

      nx = Math.ceil(width / step) + 1;
      ny = Math.ceil(height / step) + 1;

      if (field.length !== nx * ny) {
        field = new Float32Array(nx * ny);
      }

      place();
      updateCanvasRect();

      const geometryChanged =
        nx !== previousNx ||
        ny !== previousNy ||
        step !== previousStep ||
        cx !== previousCx ||
        cy !== previousCy ||
        radius !== previousRadius;

      if (geometryChanged) {
        buildGeometry();
      }

      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);

      if (
        canvas.width !== pixelWidth ||
        canvas.height !== pixelHeight
      ) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      last = 0;
      draw(0);
    };

    const start = () => {
      if (
        raf ||
        !visible ||
        reducedMotion ||
        document.hidden ||
        disposed
      ) {
        return;
      }

      last = 0;
      raf = requestAnimationFrame(render);
    };

    const stop = () => {
      if (!raf) return;

      cancelAnimationFrame(raf);
      raf = 0;
    };

    const render = (now: number) => {
      raf = requestAnimationFrame(render);

      if (last && now - last < FRAME_MS - 1) {
        return;
      }

      const dt = last
        ? Math.min(now - last, 100) / 1000
        : 1 / 30;

      last = now;
      draw(dt);
    };

    const onPointer = (event: PointerEvent) => {
      lastClientX = event.clientX;
      lastClientY = event.clientY;

      pointer.x = clamp(lastClientX - rectLeft, 0, width);
      pointer.y = clamp(lastClientY - rectTop, 0, height);

      pointer.active =
        lastClientX >= rectLeft &&
        lastClientX <= rectRight &&
        lastClientY >= rectTop &&
        lastClientY <= rectBottom;

      if (smooth.w < 0.001) {
        smooth.x = pointer.x;
        smooth.y = pointer.y;
      }
    };

    const clearPointer = () => {
      pointer.active = false;
    };

    const onScroll = () => {
      updateCanvasRect();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else if (visible) {
        start();
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      if (!entry) return;

      visible = entry.isIntersecting && !document.hidden;

      if (visible) {
        start();
      } else {
        stop();
      }
    });

    const observer = new ResizeObserver(resize);

    resize();

    io.observe(canvas);
    observer.observe(canvas);

    document.fonts?.ready.then(() => {
      if (!disposed) resize();
    });

    window.addEventListener('pointermove', onPointer, {
      passive: true,
    });
    window.addEventListener('scroll', onScroll, {
      passive: true,
    });
    window.addEventListener('blur', clearPointer);
    document.addEventListener(
      'visibilitychange',
      onVisibilityChange
    );

    return () => {
      disposed = true;

      stop();
      io.disconnect();
      observer.disconnect();

      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('blur', clearPointer);

      document.removeEventListener(
        'visibilitychange',
        onVisibilityChange
      );
    };
  }, []);

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
