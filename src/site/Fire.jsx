// Fire behind the hero: a looping flame video (black background, blended with "screen" so only
// the flames show; free Pixabay video, recoloured) plus sparks rising on a canvas.
import { useEffect, useRef } from 'react';

export default function Fire() {
  const sparkRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    const sc = sparkRef.current;
    const fc = sc; // the box we measure
    const sx = sc.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0;
    let H = 0;
    let dpr = 1;
    const sparks = [];
    let raf = 0;
    let visible = true;

    const resize = () => {
      const r = fc.parentElement.getBoundingClientRect();
      W = r.width;
      H = r.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      sc.width = Math.round(W * dpr);
      sc.height = Math.round(H * dpr);
    };

    const spawnSpark = () => {
      const life = 90 + Math.random() * 120;
      sparks.push({
        x: Math.random() * W,
        y: H - Math.random() * H * 0.15,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(0.8 + Math.random() * 2.2),
        r: 0.8 + Math.random() * 1.8,
        life,
        max: life,
        ph: Math.random() * 6.28,
      });
    };

    let t = 0;
    const frame = () => {
      t += 1;
      if (Math.random() < W / 700) spawnSpark();

      // sparks
      sx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sx.clearRect(0, 0, W, H);
      sx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life -= 1;
        if (p.life <= 0 || p.y < -10) {
          sparks.splice(i, 1);
          continue;
        }
        const k = p.life / p.max;
        p.x += p.vx + Math.sin(t * 0.03 + p.ph) * 0.6;
        p.y += p.vy;
        const a = Math.min(1, k * 1.6);
        sx.fillStyle = `rgba(255,${150 + Math.round(80 * k)},70,${a})`;
        sx.shadowColor = 'rgba(255,120,40,0.9)';
        sx.shadowBlur = 8;
        sx.beginPath();
        sx.arc(p.x, p.y, p.r, 0, 6.283);
        sx.fill();
      }
      sx.shadowBlur = 0;

      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
      else raf = 0;
    };

    resize();
    if (reduce) {
      videoRef.current?.pause();
      return undefined;
    }
    const start = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      const v = videoRef.current;
      if (v) visible ? v.play().catch(() => {}) : v.pause();
      start();
    });
    io.observe(fc.parentElement);
    const ro = new ResizeObserver(resize);
    ro.observe(fc.parentElement);
    document.addEventListener('visibilitychange', start);
    start();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', start);
    };
  }, []);

  return (
    <div className="s-fire" aria-hidden="true">
      <video ref={videoRef} className="s-fire__video" src="/hero/fire.mp4" autoPlay muted loop playsInline preload="auto" />
      <canvas ref={sparkRef} className="s-fire__sparks" />
    </div>
  );
}
