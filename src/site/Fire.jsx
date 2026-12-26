// Fire behind the hero: a looping video of real flames with floating embers (free Pixabay
// footage, joined into one seamless loop). Its black background is removed with "screen" blending.
import { useEffect, useRef } from 'react';

export default function Fire() {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.pause();
      return undefined;
    }
    // play only while the top of the page is on screen
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <div className="s-fire" aria-hidden="true">
      <video ref={ref} className="s-fire__video" src="/hero/fire.mp4" autoPlay muted loop playsInline preload="auto" />
    </div>
  );
}
