import { motionDesign } from './motion.js';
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
    grid.dispatchEvent(new Event('filtered'));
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

const root = document.documentElement;
const hero = byId('top');
const isInk = () => root.dataset.theme === 'ink';
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width:740px),(max-width:900px) and (max-aspect-ratio:4/5)');
const motion = byId('motion');
const theme = byId('theme');
const canvas = byId('webgl');
const ink = byId('ink');
const poster = byId('poster');
const background = byId('landscape');
const titles = ['The Watcher', 'The Relay', 'The Passage'];
const sceneURLs = ['watcher', 'relay', 'passage'].map((slug) => '/studio/' + slug + '.webp');
const poses = [
  [-0.67, 0.315, 0.48],
  [0.3, 0.1, 0.25],
  [0.46, 0.18, 0.5],
];
const images = sceneURLs.map(() => new Image());
const fetched = [];
function loadScene(i) {
  if (!fetched[i]) {
    images[i].src = sceneURLs[i];
    fetched[i] = images[i].decode().catch(() => {
      fetched[i] = null;
      throw Error('Could not decode landscape');
    });
  }
  return fetched[i];
}
const state = {
  images,
  index: 0,
  target: 0,
  direction: 1,
  progress: 0,
  px: 0,
  py: 0,
  scroll: 0,
  time: 0,
  compact: compact.matches,
};
let still = prefersStill.matches || root.classList.contains('still');
let frame = 0,
  last = 0,
  visible = false,
  generation = 0,
  selected = 0,
  started = 0;
let painter,
  sculpture,
  pitch = 0,
  yaw = 0,
  dragging,
  slowFrames = 0,
  limit = 1800;
let mouseX = 0,
  mouseY = 0;
for (let i = 0; i < 14; i++) {
  const leaf = document.createElement('i');
  leaf.style.cssText =
    'width:' +
    (6 + (i % 6) * 2) +
    'px;aspect-ratio:1;left:' +
    (69 + ((i * 17) % 51)) +
    '%;top:' +
    (7 + ((i * 11) % 64)) +
    '%;--duration:' +
    (9 + ((i * 7) % 10)) +
    's;--phase:-' +
    i * 4.23 +
    's';
  byId('leaves').append(leaf);
}
function schedule() {
  if (visible && !document.hidden && !frame) frame = requestAnimationFrame(render);
}
function render(now) {
  frame = 0;
  if (!visible || document.hidden) return;
  const draw = isInk() ? painter : sculpture;
  if (!draw) return;
  if (last && !still && !started && now - last < 30 && !dragging) return schedule();
  const dt = last ? Math.min(now - last, 100) : 0;
  last = now;
  if (!still) {
    state.time += dt * 0.001;
    state.px += (mouseX - state.px) * 0.095;
    state.py += (mouseY - state.py) * 0.095;
    slowFrames = dt > 64 ? slowFrames + 1 : 0;
    if (slowFrames >= 5 && limit > 850 && isInk()) {
      limit = Math.max(850, Math.round(Math.min(limit, ink.width) * 0.8));
      slowFrames = 0;
      resize();
    }
  }
  if (isInk()) {
    if (started) {
      const q = still ? 1 : Math.min(1, (now - started) / 1100);
      state.progress = q * q * (3 - 2 * q);
      if (q >= 1) {
        state.index = state.target;
        state.progress = started = 0;
        background.src = sceneURLs[state.index];
      }
    }
    draw(state);
    ink.hidden = false;
  } else {
    const [x, y, z] = poses[selected];
    const t = state.time * 0.36;
    draw(
      selected,
      x + pitch + 0.16 * Math.sin(t),
      y + yaw + 0.21 * Math.sin(t * 0.72),
      z + 0.3 * Math.sin(t * 0.61),
    );
    canvas.hidden = false;
    poster.hidden = true;
  }
  if (!still) schedule();
}
function resize() {
  const c = isInk() ? ink : canvas;
  const { width: w, height: h } = c.parentElement.getBoundingClientRect();
  if (!w || !h) return;
  const scale = isInk()
    ? Math.min(limit / w, 1280 / h, devicePixelRatio || 1)
    : Math.min(1450 / w, Math.max(1.55, devicePixelRatio || 1));
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  state.compact = compact.matches;
  schedule();
}
function nameScene() {
  byId('number').textContent = '0' + (selected + 1);
  byId('scene-name').textContent = titles[selected];
  poster.alt = [
    'A twisted ring of fluted metal plates',
    'A trefoil knot of metal discs',
    'An orbit of graphite fins',
  ][selected];
}
async function select(delta) {
  selected = (selected + delta + 3) % 3;
  const id = ++generation;
  nameScene();
  if (!isInk()) {
    pitch = yaw = 0;
    poster.src = '/studio/form-' + selected + '.webp';
    if (!still)
      byId('art').animate(
        [
          { opacity: 0.4, transform: 'rotate(-16deg) scale(.65)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 780, easing: 'cubic-bezier(.15,.8,.18,1)' },
      );
    schedule();
    return;
  }
  if (!still)
    byId('scene-name').animate(
      [
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 600 },
    );
  try {
    await loadScene(selected);
  } catch {
    if (id === generation) {
      selected = state.index;
      nameScene();
    }
    return;
  }
  if (id !== generation) return;
  if (!painter || still) {
    state.index = state.target = selected;
    state.progress = started = 0;
    background.src = sceneURLs[selected];
    if (!painter && !still) background.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 550 });
  } else {
    if (state.progress > 0.5) state.index = state.target;
    state.target = selected;
    state.direction = delta;
    state.progress = 0;
    started = state.target === state.index ? 0 : performance.now();
  }
  schedule();
}
byId('prev').addEventListener('click', () => select(-1));
byId('next').addEventListener('click', () => select(1));
function syncMotion() {
  root.classList.toggle('still', still);
  motion.classList.toggle('play', still);
  motion.title = still ? 'Play motion' : 'Pause motion';
  motion.setAttribute('aria-label', motion.title);
  if (still) {
    document.getAnimations().forEach((a) => {
      if (a.effect?.getTiming().iterations !== Infinity && a.playbackRate) a.finish();
    });
    state.scroll = 0;
  }
  last = 0;
  root.dispatchEvent(new Event('motionchange'));
  schedule();
}
motion.hidden = false;
motion.addEventListener('click', () => {
  still = !still;
  try {
    localStorage.setItem('ab-motion', still ? 'off' : 'on');
  } catch {}
  syncMotion();
});
prefersStill.addEventListener('change', (e) => {
  if (e.matches) {
    still = true;
    syncMotion();
  }
});
function observeCanvas(c) {
  c.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    c.hidden = true;
    if (c === ink) {
      painter = null;
      background.src = sceneURLs[selected];
    } else {
      sculpture = null;
      poster.hidden = false;
    }
  });
  c.addEventListener('webglcontextrestored', () => {
    if (c === (isInk() ? ink : canvas)) initArt();
  });
}
observeCanvas(ink);
observeCanvas(canvas);
async function initArt() {
  generation++;
  started = 0;
  state.index = state.target = selected;
  state.progress = 0;
  nameScene();
  const label = isInk() ? 'Switch to Alloy theme' : 'Switch to Ink theme';
  theme.title = label;
  theme.setAttribute('aria-label', label);
  document.querySelector('meta[name="theme-color"]').content = isInk() ? '#f8ecd9' : '#090909';
  if (isInk()) {
    background.src = sceneURLs[selected];
    ink.hidden = true;
    try {
      const [mod] = await Promise.all([import('./landscape.js'), loadScene(selected)]);
      if (!isInk()) return;
      painter ??= mod.landscape(ink);
      if (!navigator.connection?.saveData)
        setTimeout(() => {
          for (let i = 0; i < 3; i++) loadScene(i).catch(() => {});
        }, 1800);
    } catch {
      painter = null;
    }
  } else {
    poster.src = '/studio/form-' + selected + '.webp';
    poster.hidden = false;
    canvas.hidden = true;
    try {
      const mod = await import('./form.js');
      if (isInk()) return;
      sculpture ??= mod.sculpture(canvas);
      canvas.tabIndex = 0;
    } catch {
      sculpture = null;
    }
  }
  resize();
}
theme.hidden = false;
theme.addEventListener('click', () => {
  function switchTheme() {
    root.dataset.theme = isInk() ? 'alloy' : 'ink';
    try {
      localStorage.setItem('ab-theme', root.dataset.theme);
    } catch {}
    return initArt();
  }
  if (still || !document.startViewTransition) return void switchTheme();
  const rect = theme.getBoundingClientRect();
  root.style.setProperty('--reveal-x', rect.left + rect.width * 0.5 + 'px');
  root.style.setProperty('--reveal-y', rect.top + rect.height * 0.5 + 'px');
  document.startViewTransition(switchTheme);
});
hero.addEventListener('pointermove', (e) => {
  if (!still && e.pointerType === 'mouse') {
    mouseX = (e.clientX / innerWidth - 0.5) * 2;
    mouseY = (e.clientY / innerHeight - 0.5) * 2;
  }
});
hero.addEventListener('pointerleave', () => {
  mouseX = mouseY = 0;
});
let touch;
hero.addEventListener(
  'touchstart',
  (e) => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true },
);
hero.addEventListener(
  'touchend',
  (e) => {
    if (!isInk() || !touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX,
      dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) select(dx < 0 ? 1 : -1);
    touch = null;
  },
  { passive: true },
);
hero.addEventListener('keydown', (e) => {
  if (!isInk() || !e.target.closest('.switcher')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    select(e.key === 'ArrowLeft' ? -1 : 1);
  }
});
const dragLabel = document.querySelector('.drag');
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
      pitch = yaw = 0;
      state.time = 0;
      break;
    default:
      return;
  }
  e.preventDefault();
  schedule();
});

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  hero.classList.toggle('offstage', !visible);
  last = 0;
  schedule();
}).observe(hero);
document.addEventListener('visibilitychange', () => {
  last = 0;
  schedule();
});
new ResizeObserver(resize).observe(ink.parentElement);
new ResizeObserver(resize).observe(canvas.parentElement);
syncMotion();
initArt();
motionDesign({ hero, state, schedule, isStill: () => still });
