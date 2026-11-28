const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const emblem = document.querySelector('.emblem');
const canvas = emblem.querySelector('canvas');
const context = canvas.getContext('2d');
const dialogue = document.querySelector('.dialogue');

if (context) {
  const sparks = Array.from({ length: 110 }, (_, index) => ({
    angle: index * 2.399963 + Math.random() * .2,
    radius: .29 + Math.random() * .12,
    speed: .12 + Math.random() * .36,
    size: .8 + Math.random() * 2
  }));
  const clamp = value => Math.max(0, Math.min(1, value));
  let frame = 0;
  let started = performance.now();
  let width = 0;
  let height = 0;

  function paint(now) {
    frame = 0;
    if (reducedMotion.matches || !width) return;
    const bounds = emblem.getBoundingClientRect();
    const start = bounds.top + scrollY;
    const progress = clamp((scrollY - Math.max(0, start - innerHeight * .56)) / (bounds.height * .85));
    const opening = clamp((now - started) / 1000);
    const drift = 1 - Math.pow(1 - progress, 2);
    emblem.style.setProperty('--turn', (55 * (1 - opening) ** 3 - drift * 54) + 'deg');
    emblem.style.setProperty('--tilt', (drift * -9) + 'deg');
    emblem.style.setProperty('--rise', (-drift * 22) + 'px');

    context.clearRect(0, 0, width, height);
    const scale = Math.min(width, height);
    const count = width < 480 ? 52 : sparks.length;
    for (const spark of sparks.slice(0, count)) {
      const radius = (spark.radius + drift * spark.speed) * scale;
      const x = width / 2 + Math.cos(spark.angle) * radius;
      const y = height / 2 + Math.sin(spark.angle) * radius - 18 * drift;
      context.globalAlpha = (.13 + Math.sin(progress * Math.PI) * .75) * opening;
      context.fillStyle = spark.size > 2 ? '#ffe3ad' : '#cc8e49';
      context.beginPath();
      context.arc(x, y, spark.size * (.55 + drift * .45), 0, 2 * Math.PI);
      context.fill();
    }
    if (opening < 1) schedule();
  }

  function schedule() {
    if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(paint);
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    schedule();
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) dialogue.classList.add('visible');
  }, { threshold: .25 });
  document.documentElement.classList.add('motion-ready');
  observer.observe(dialogue);
  new ResizeObserver(resize).observe(emblem);
  addEventListener('scroll', schedule, { passive: true });
  reducedMotion.addEventListener('change', () => {
    started = performance.now();
    resize();
  });
  resize();
}
