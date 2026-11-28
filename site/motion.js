const emblem = document.querySelector('.emblem');
const image = emblem.querySelector('img');
const canvas = emblem.querySelector('canvas');
const dialogue = document.querySelector('.dialogue');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ctx = canvas.getContext('2d');

if (ctx) image.decode().then(start).catch(() => {});

function start() {
  const mask = document.createElement('canvas');
  mask.width = mask.height = 192;
  const sample = mask.getContext('2d');
  sample.drawImage(image, 0, 0, 192, 192);
  const pixels = sample.getImageData(0, 0, 192, 192).data;
  const palette = ['#7e423a', '#bc7449', '#e6ab61', '#ffdf9b', '#fff2d4'];
  const particles = [];
  for (let y = 0; y < 192; y += 2) {
    for (let x = 0; x < 192; x += 2) {
      const i = (y * 192 + x) * 4;
      if (pixels[i + 3] < 120 || pixels[i] < 50) continue;
      const tone = Math.min(4, Math.floor(pixels[i] / 52));
      particles.push({
        x: (x + Math.random() * 2) / 192 - .5,
        y: (y + Math.random() * 2) / 192 - .5,
        z: (Math.random() - .5) * .13,
        tone,
        phase: Math.random() * Math.PI * 2,
        speed: .35 + Math.random() * .65
      });
    }
  }
  if (!particles.length) return;
  particles.sort((a, b) => a.tone - b.tone);

  let bounds;
  let frame = 0;
  let visible = true;
  let started = performance.now();
  let pointerX = 0;
  let pointerY = 0;
  let rotationX = 0;
  let rotationY = 0;
  const clamp = value => Math.max(0, Math.min(1, value));

  function resize() {
    bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    request();
  }

  function request() {
    if (!frame && visible && !reduced.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if (reduced.matches || !visible || !bounds.width) return;
    const { width, height } = bounds;
    const box = emblem.getBoundingClientRect();
    const start = Math.max(0, box.top + scrollY - innerHeight * .53);
    const progress = clamp((scrollY - start) / (box.height * .85));
    const intro = clamp((now - started) / 1700);
    const ease = 1 - (1 - intro) ** 3;
    rotationX += (pointerY - rotationX) * .065;
    rotationY += (pointerX - rotationY) * .065;
    const turn = (1 - ease) * 1.15 - progress * .68 + rotationY;
    const tilt = rotationX;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);
    const spread = (1 - ease) * .62 + progress ** 1.15 * .95;
    const time = now * .001;
    const size = box.width;
    const stride = innerWidth < 760 ? 2 : 1;
    const resolved = clamp((intro - .72) / .24) * (1 - clamp(progress / .22));
    emblem.style.setProperty('--logo-opacity', resolved);
    emblem.style.setProperty('--turn', (turn * 180 / Math.PI) + 'deg');
    emblem.style.setProperty('--canvas-opacity', 1 - resolved * .92);
    ctx.clearRect(0, 0, width, height);

    let tone = -1;
    for (let i = 0; i < particles.length; i += stride) {
      const p = particles[i];
      if (p.tone !== tone) {
        tone = p.tone;
        ctx.fillStyle = palette[tone];
      }
      const dx = Math.cos(p.phase + spread) * spread * p.speed;
      const dy = Math.sin(p.phase + spread) * spread * p.speed;
      const x = p.x + dx;
      const y = p.y + dy + Math.sin(time * 1.6 + p.phase) * .003;
      const z = p.z + Math.sin(p.phase) * spread * .28;
      const depth = z * cos - x * sin;
      const perspective = 1 / (1 - depth * .48);
      const px = width / 2 + (x * cos + z * sin) * size * perspective;
      const py = height / 2 + (y * cosTilt - depth * sinTilt) * size * perspective;
      const radius = Math.max(.65, size / 300) * perspective * (.74 + p.speed * .45);
      ctx.globalAlpha = (.75 + Math.sin(time * 2 + p.phase) * .25) * (1 - progress * .32);
      ctx.beginPath();
      ctx.moveTo(px, py - radius);
      ctx.lineTo(px + radius, py + radius * .7);
      ctx.lineTo(px - radius, py + radius * .7);
      ctx.fill();
    }
    emblem.classList.add('constellation-ready');
    request();
  }

  emblem.addEventListener('pointermove', event => {
    const box = emblem.getBoundingClientRect();
    pointerX = ((event.clientX - box.left) / box.width - .5) * .55;
    pointerY = ((event.clientY - box.top) / box.height - .5) * -.48;
  });
  emblem.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  }, { rootMargin: '80px' }).observe(emblem);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) dialogue.classList.add('visible');
  }, { threshold: .25 }).observe(dialogue);
  new ResizeObserver(resize).observe(emblem);
  reduced.addEventListener('change', () => {
    started = performance.now();
    request();
  });
  document.addEventListener('visibilitychange', request);
  document.documentElement.classList.add('motion-ready');
  resize();
}
