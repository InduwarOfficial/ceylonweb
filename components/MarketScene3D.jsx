'use client';

import { useEffect, useRef } from 'react';

/* ==================================================================
   MarketScene3D — a cinematic, three dimensional candlestick wall,
   built from scratch on a 2D canvas (no libraries, no WebGL).

   • every candle is a real box: front, side and top faces are shaded
   • the camera drifts slowly, so the whole wall reads as 3D
   • the series crawls from right to left and each new candle grows
   • white candle = buy, near black candle = sell (as in the brief)
   ================================================================== */

const COUNT = 30;          // candles alive at once
const SPACING = 56;        // world units between candles
const BODY_W = 32;         // box width
const BODY_D = 32;         // box depth
const SPEED = 34;          // world units / second

export default function MarketScene3D() {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    let raf = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let visible = true;
    let last = 0;

    /* ---------------- price series ---------------- */
    let price = 0.46;
    const series = [];

    const makeCandle = () => {
      const o = price;
      const drift = (Math.random() - 0.47) * 0.17 + (0.5 - o) * 0.4;
      const c = Math.min(0.8, Math.max(0.22, o + drift));
      const pad = 0.02 + Math.random() * 0.05;
      series.push({
        o,
        c,
        hi: Math.min(0.97, Math.max(o, c) + pad),
        lo: Math.max(0.03, Math.min(o, c) - pad),
        born: performance.now()
      });
      price = c;
    };

    for (let i = 0; i < COUNT + 8; i += 1) {
      const c = series[series.length - 1];
      makeCandle();
      if (c) c.born = -1e9; // the starting wall is already grown
    }
    series.forEach((c, i) => {
      if (i < COUNT + 4) c.born = -1e9;
    });

    /* ---------------- projection ---------------- */
    let scroll = 0;
    let camYaw = 0.24;
    let camPitch = 0.26;
    let focal = 1400;
    let originX = 0;
    let originY = 0;
    let scaleY = 400;
    let camDist = 1600;
    let xShift = -620;

    const project = (x, y, z) => {
      const cy = Math.cos(camYaw);
      const sy = Math.sin(camYaw);
      const X = x * cy - z * sy;
      const Z = x * sy + z * cy;

      const cp = Math.cos(camPitch);
      const sp = Math.sin(camPitch);
      const Y = y * cp - Z * sp;
      const Z2 = y * sp + Z * cp;

      const depth = Z2 + camDist;
      const k = focal / depth;
      return { x: originX + X * k, y: originY - Y * k, z: depth, k };
    };

    const shade = (hex, f) => {
      const n = parseInt(hex.slice(1), 16);
      const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
      const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
      const b = Math.min(255, Math.round((n & 255) * f));
      return `rgb(${r},${g},${b})`;
    };

    const face = (pts, fill, stroke, alpha = 1) => {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    /* a box standing on the floor: base xy, height in world units */
    const box = (cx, cz, yBottom, yTop, halfW, halfD, top, side, front, glow) => {
      const yb = yBottom;
      const yt = yTop;
      const v = {
        // front (z = -halfD)
        f00: project(cx - halfW, yb, cz - halfD),
        f10: project(cx + halfW, yb, cz - halfD),
        f01: project(cx - halfW, yt, cz - halfD),
        f11: project(cx + halfW, yt, cz - halfD),
        // back
        b00: project(cx - halfW, yb, cz + halfD),
        b10: project(cx + halfW, yb, cz + halfD),
        b01: project(cx - halfW, yt, cz + halfD),
        b11: project(cx + halfW, yt, cz + halfD)
      };

      const rightVisible = camYaw < 0;
      const sidePts = rightVisible
        ? [v.f10, v.b10, v.b11, v.f11]
        : [v.f00, v.b00, v.b01, v.f01];

      face(sidePts, side);
      face([v.f00, v.f10, v.f11, v.f01], front);
      face([v.f01, v.f11, v.b11, v.b01], top, glow, 1);
    };

    /* ---------------- sizing ---------------- */
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const small = w < 700;
      camDist = small ? 640 : 1600;
      focal = small ? Math.max(560, w * 1.9) : Math.max(1400, w * 1.85);
      xShift = small ? -150 : -620;
      originX = w * (small ? 0.34 : 0.16);
      originY = h * (small ? 0.5 : 0.56);
      scaleY = h * (small ? 1.55 : 1.32);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !raf) {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      },
      { threshold: 0.02 }
    );
    io.observe(host);

    /* ---------------- drawing helpers ---------------- */
    const drawGrid = () => {
      const rows = 9;
      for (let r = 0; r <= rows; r += 1) {
        const y = -220 + (r / rows) * 640;
        const a = project(-2600, y, -600);
        const b = project(2600, y, -600);
        ctx.globalAlpha = 0.10 + (r % 3 === 0 ? 0.12 : 0);
        ctx.strokeStyle = '#2ff0c8';
        ctx.lineWidth = r % 3 === 0 ? 1.2 : 0.7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      for (let i = -7; i <= 7; i += 1) {
        const x = i * 340;
        const a = project(x, -230, -600);
        const b = project(x, 430, -600);
        ctx.globalAlpha = 0.055;
        ctx.strokeStyle = '#2ff0c8';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // two bright accent lines, like the reference clip
      [-60, 120].forEach((yy) => {
        const a = project(-3000, yy, -700);
        const b = project(3000, yy, -700);
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = '#37f5cf';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = 'rgba(55,245,207,0.7)';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.shadowBlur = 0;
      });
      ctx.globalAlpha = 1;
    };

    const drawLabels = (t) => {
      ctx.textAlign = 'left';
      series.forEach((c, i) => {
        if (i % 6 !== 2) return;
        const x = i * SPACING - scroll + xShift;
        const up = c.c >= c.o;
        const p = project(x + BODY_W * 0.9, (c.hi - 0.5) * scaleY, 0);
        const alpha = 0.55 + Math.sin(t * 0.0012 + i) * 0.2;
        ctx.globalAlpha = Math.max(0.18, alpha);
        ctx.fillStyle = up ? '#3ef2a4' : '#ff5a6a';
        ctx.font = '600 11px ui-sans-serif, -apple-system, Segoe UI, sans-serif';
        ctx.fillText(
          `${(1.0852 + (c.c - 0.5) * 0.06).toFixed(4)}  ${up ? '+' : '−'}${(Math.abs(c.c - c.o) * 100).toFixed(2)}%`,
          p.x,
          p.y
        );
      });
      ctx.globalAlpha = 1;
    };

    /* ---------------- frame ---------------- */
    const draw = (now) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;

      scroll += SPEED * dt;
      while (scroll >= SPACING) {
        scroll -= SPACING;
        series.shift();
        makeCandle();
      }

      // slow, cinematic camera drift
      camYaw = 0.24 + Math.sin(now * 0.00016) * 0.05;
      camPitch = 0.26 + Math.sin(now * 0.00011 + 1.4) * 0.02;

      ctx.clearRect(0, 0, w, h);

      // backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#02110f');
      bg.addColorStop(0.55, '#041a16');
      bg.addColorStop(1, '#020c0b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const halo = ctx.createRadialGradient(w * 0.52, h * 0.52, 0, w * 0.52, h * 0.52, w * 0.5);
      halo.addColorStop(0, 'rgba(24, 120, 100, 0.30)');
      halo.addColorStop(1, 'rgba(2, 12, 11, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      drawGrid();
      drawLabels(now);

      const items = series.map((c, i) => ({ c, i, depth: project(i * SPACING - scroll + xShift, 0, 0).z }));
      items.sort((a, b) => b.depth - a.depth);

      items.forEach(({ c, i }) => {
        const x = i * SPACING - scroll + xShift;
        const grow = c.born < 0 ? 1 : Math.min(1, (now - c.born) / 900);
        const ease = 1 - Math.pow(1 - grow, 3);
        const up = c.c >= c.o;

        const yOpen = ((c.o - 0.5) * scaleY);
        const yClose = ((c.c - 0.5) * scaleY) * ease + yOpen * (1 - ease);
        const yHi = ((c.hi - 0.5) * scaleY);
        const yLo = ((c.lo - 0.5) * scaleY);

        const bodyTop = Math.max(yOpen, yClose);
        const bodyBottom = Math.min(yOpen, yClose);

        // depth fade so the far edge melts into the dark
        const dist = Math.abs(project(x, 0, 0).z - 1500);
        const fade = Math.max(0.35, 1 - dist / 2400);

        // wick
        ctx.strokeStyle = up ? 'rgba(240,246,244,0.75)' : 'rgba(170,190,185,0.45)';
        ctx.lineWidth = 1.6;
        const wTop = project(x + BODY_W * 0.5, yHi, 0);
        const wBot = project(x + BODY_W * 0.5, yLo, 0);
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.moveTo(wTop.x, wTop.y);
        ctx.lineTo(wBot.x, wBot.y);
        ctx.stroke();
        ctx.globalAlpha = 1;

        const gap = Math.max(3, Math.abs(bodyTop - bodyBottom));

        if (up) {
          box(
            x, 0, bodyBottom, bodyBottom + gap, BODY_W / 2, BODY_D / 2,
            'rgba(255,255,255,0.95)', '#b9c3c0', '#eef3f1',
            up ? 'rgba(255,255,255,0.55)' : null
          );
        } else {
          box(
            x, 0, bodyBottom, bodyBottom + gap, BODY_W / 2, BODY_D / 2,
            'rgba(30,38,36,0.98)', '#0a1211', '#121a19',
            'rgba(120,150,143,0.35)'
          );
        }
      });

      // vignette
      const vg = ctx.createRadialGradient(w * 0.5, h * 0.45, h * 0.2, w * 0.5, h * 0.55, w * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,6,5,0.85)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);

      raf = 0;
      if (visible) raf = requestAnimationFrame(frame);
    };

    const frame = (now) => {
      if (!visible) {
        raf = 0;
        return;
      }
      draw(now);
    };

    last = performance.now();
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div className="market3d" ref={hostRef} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
