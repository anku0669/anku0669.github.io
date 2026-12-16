const byId = (id) => document.getElementById(id);
const menu = byId('menu');
const header = byId('mast');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 6);
addEventListener('scroll', onScroll, { passive: true });
onScroll();
function showMenu(open) {
  header.classList.toggle('expanded', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', (e) => {
  showMenu(!header.classList.contains('expanded'));
  if (e.detail === 0 && header.classList.contains('expanded')) {
    byId('nav').querySelector('a').focus();
  }
});
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) showMenu(false);
});
header.addEventListener('focusout', (e) => {
  if (!header.contains(e.relatedTarget)) showMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && header.classList.contains('expanded')) {
    showMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 890px)').addEventListener('change', () => showMenu(false));

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
function tick() {
  const now = new Date();
  byId('ist').textContent = clock.format(now) + ' IST';
  byId('ist').dateTime = now.toISOString();
}
tick();
setInterval(() => {
  if (!document.hidden) tick();
}, 1000);

function directory(id, limit, name) {
  const grid = byId(id + '-grid');
  const entries = Array.from(grid.children);
  const query = byId(id + '-search');
  const category = byId(id + '-cat');
  const sort = byId(id + '-sort');
  const more = byId(id + '-more');
  const reset = byId(id + '-reset');
  const label = more.querySelector('span');
  const all = label.textContent;
  let expanded = false;
  function refresh() {
    const needle = query.value.toLowerCase().trim();
    const filtering = Boolean(needle || category.value || sort?.value);
    const matches = entries.filter((item) => {
      const cat = item.dataset.category || item.dataset.certCategory;
      return (
        (!category.value || cat === category.value) &&
        (item.textContent + ' ' + cat).toLowerCase().includes(needle)
      );
    });
    const visible = new Set(expanded || filtering ? matches : matches.slice(0, limit));
    entries.forEach((item) => (item.hidden = !visible.has(item)));
    more.hidden = filtering || matches.length <= limit;
    more.setAttribute('aria-expanded', String(expanded));
    label.textContent = expanded ? 'Show fewer' : all;
    reset.hidden = !filtering;
    byId(id + '-count').textContent = matches.length
      ? visible.size + ' of ' + entries.length
      : 'No matching ' + name;
  }
  function order() {
    const list = entries.slice();
    if (sort?.value) {
      const key = (e) => e.querySelector(sort.value).textContent;
      list.sort((a, b) => key(a).localeCompare(key(b)));
    }
    grid.append(...list);
    refresh();
  }
  sort?.addEventListener('change', order);
  category.addEventListener('change', refresh);
  query.addEventListener('input', refresh);
  reset.addEventListener('click', () => {
    query.value = category.value = '';
    if (sort) sort.value = '';
    expanded = false;
    order();
    query.focus();
  });
  more.addEventListener('click', () => {
    expanded = !expanded;
    refresh();
    const target = expanded ? entries[limit] : grid;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  });
  refresh();
}
directory('project', 2, 'projects');
directory('cert', 3, 'credentials');
byId('print').addEventListener('click', () => window.print());
document.documentElement.classList.add('enhanced');

// A static first frame also serves as the no-WebGL and context-loss fallback.
const canvas = byId('webgl');
const poster = byId('poster');
const motion = byId('motion');
const dragLabel = document.querySelector('.drag');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const poses = [
  [-0.67, 0.315, 0.48],
  [0.3, 0.1, 0.25],
  [0.46, 0.18, 0.5],
];
const descriptions = [
  'A twisted ring of fluted metal plates with glowing orange seams',
  'A trefoil knot made of interlocking metal discs',
  'An orbit of twisting graphite fins with copper edges',
];
let paused = reduce.matches;
try {
  if (localStorage.getItem('ab-motion') === 'off') paused = true;
} catch {}
let shape = 0,
  elapsed = 0,
  frame = 0,
  last = 0,
  draw,
  dragging,
  visible = false;
let zoom = 1,
  pitch = 0,
  yaw = 0,
  offsetX = 0,
  offsetY = 0;
let pixelLimit = 1450,
  slowFrames = 0;
function schedule() {
  if (draw && !frame && visible && !document.hidden) frame = requestAnimationFrame(render);
}
function render(time) {
  frame = 0;
  if (!visible || document.hidden || !draw) return;
  if (last && !paused && !dragging && time - last < 30) return schedule();
  const dt = Math.min(100, time - last || 0);
  if (!paused && !dragging && last) {
    elapsed += dt * 0.00036;
    // Lower the backing resolution if consecutive frames exceed the budget.
    slowFrames = dt > 55 ? slowFrames + 1 : 0;
    if (slowFrames >= 14 && canvas.width > 700) {
      pixelLimit = Math.max(700, Math.floor(canvas.width * 0.78));
      slowFrames = 0;
      resize();
    }
  }
  last = time;
  const [x, y, z] = poses[shape];
  const shift = Math.sin(elapsed);
  const amplitude = Math.min(1, elapsed);
  const ease = paused ? 1 : 0.13;
  offsetX += (pitch - offsetX) * ease;
  offsetY += (yaw - offsetY) * ease;
  zoom += (1 - zoom) * ease;
  draw(
    shape,
    x + offsetX + shift * 0.16,
    y + offsetY + Math.sin(elapsed * 0.72) * 0.21,
    z + Math.sin(elapsed * 0.61) * 0.3,
    zoom - 0.012 * amplitude * Math.sin(elapsed * 0.95),
  );
  if (canvas.hidden) {
    canvas.hidden = false;
    canvas.tabIndex = 0;
    poster.hidden = true;
  }
  if (!paused && (!dragging || Math.abs(pitch - offsetX) + Math.abs(yaw - offsetY) > 0.001)) schedule();
}
function resize() {
  const side = Math.max(
    1,
    Math.min(pixelLimit, Math.round(byId('art').clientWidth * Math.min(2.2, Math.max(1.55, devicePixelRatio)))),
  );
  if (canvas.width !== side) canvas.width = canvas.height = side;
  schedule();
}
function reset() {
  elapsed = pitch = yaw = offsetX = offsetY = last = 0;
  schedule();
}
function select(delta) {
  shape = (shape + delta + poses.length) % poses.length;
  byId('number').textContent = '0' + (shape + 1);
  poster.src = '/studio/form-' + shape + '.webp';
  poster.alt = descriptions[shape];
  zoom = paused ? 1 : 0.88;
  reset();
}
byId('prev').addEventListener('click', () => select(-1));
byId('next').addEventListener('click', () => select(1));
function syncMotion() {
  const label = paused ? 'Play motion' : 'Pause motion';
  motion.classList.toggle('play', paused);
  motion.setAttribute('aria-label', label);
  motion.title = label;
  last = 0;
  schedule();
}
motion.addEventListener('click', () => {
  paused = !paused;
  try {
    localStorage.setItem('ab-motion', paused ? 'off' : 'on');
  } catch {}
  syncMotion();
});
reduce.addEventListener('change', (e) => {
  if (e.matches) {
    paused = true;
    syncMotion();
  }
});
canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  dragging = { x: e.clientX, y: e.clientY, pitch, yaw };
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging && e.pointerType === 'mouse') {
    const dx = e.offsetX + 18 + (e.offsetX > canvas.clientWidth * 0.72 ? -154 : 0);
    dragLabel.style.transform = 'translate(' + dx + 'px,' + (e.offsetY + 18) + 'px)';
  }
  if (!dragging || !e.isPrimary) return;
  pitch = dragging.pitch + (e.clientY - dragging.y) * 0.009;
  yaw = dragging.yaw - (e.clientX - dragging.x) * 0.009;
  schedule();
});
canvas.addEventListener('lostpointercapture', () => {
  dragging = null;
  schedule();
});
canvas.addEventListener('keydown', (e) => {
  switch (e.key) {
    case 'ArrowUp':
      pitch -= 0.18;
      break;
    case 'ArrowDown':
      pitch += 0.18;
      break;
    case 'ArrowLeft':
      yaw += 0.18;
      break;
    case 'ArrowRight':
      yaw -= 0.18;
      break;
    case 'Home':
      reset();
      break;
    default:
      return;
  }
  e.preventDefault();
  schedule();
});
function fallback() {
  draw = null;
  canvas.hidden = motion.hidden = true;
  poster.hidden = false;
}
async function initialize() {
  try {
    const { sculpture } = await import('./form.js');
    draw = sculpture(canvas);
    if (!draw) return fallback();
    motion.hidden = false;
    resize();
    syncMotion();
  } catch {
    fallback();
  }
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  last = 0;
  schedule();
}).observe(canvas.parentElement);
document.addEventListener('visibilitychange', () => {
  last = 0;
  schedule();
});
new ResizeObserver(resize).observe(canvas.parentElement);
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  fallback();
});
canvas.addEventListener('webglcontextrestored', initialize);
initialize();
