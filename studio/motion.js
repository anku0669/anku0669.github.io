// Navigation keeps native anchors and scroll history. Animation is optional.
export function motionDesign({ hero, state, schedule, isStill }) {
  const root = document.documentElement;
  const easing = 'cubic-bezier(.18,.76,.15,1)';
  const intro = hero.querySelector('.intro');
  const meter = document.getElementById('progress');
  const links = [...document.querySelectorAll('#nav a[href^="#"]')];
  const sections = links.map((a) => document.querySelector(a.hash));
  const handles = new WeakMap();
  function animate(el, frames, duration = 760, delay = 0, ease = easing) {
    if (isStill() || !el?.animate) return;
    handles.get(el)?.cancel();
    const a = el.animate(frames, { duration, delay, fill: 'backwards', easing: ease });
    handles.set(el, a);
    return a;
  }
  function enter(el, delay = 0) {
    animate(
      el,
      [
        { opacity: 0, transform: 'translateY(36px)' },
        { opacity: 1, transform: 'none' },
      ],
      750,
      delay,
    );
  }
  function opening() {
    if (isStill()) return;
    hero.querySelectorAll('.line b').forEach((el, i) => {
      animate(
        el,
        [
          { clipPath: 'inset(0 -10% 120% -10%)', transform: 'translateY(88%) skewY(6deg)', opacity: 0 },
          { clipPath: 'inset(-25% -10% -20% -10%)', transform: 'none', opacity: 1 },
        ],
        1120,
        75 + i * 120,
      );
    });
    enter(hero.querySelector('.eyebrow'), 40);
    enter(hero.querySelector('.lede'), 310);
    enter(hero.querySelector('.cta'), 420);
    enter(hero.querySelector('.rail'), 500);
    animate(hero.querySelector('.world'), [{ transform: 'scale(1.11)' }, { transform: 'none' }], 2100);
    if (root.dataset.theme === 'alloy')
      animate(
        hero.querySelector('.visual'),
        [
          { transform: 'scale(.74) rotate(18deg)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        1250,
      );
  }
  if (!location.hash || location.hash === '#top') opening();
  let pending = false;
  function progress() {
    const y = Math.max(scrollY, 0);
    const part = Math.min(1, y / hero.offsetHeight);
    state.scroll = isStill() ? 0 : part;
    if (!isStill()) {
      intro.style.translate = '0 ' + Math.round(part * 112) + 'px';
      intro.style.opacity = Math.max(0.25, 1 - part * 1.25);
    } else {
      intro.style.translate = '';
      intro.style.opacity = '';
    }
    meter.style.transform = 'scaleX(' + y / Math.max(1, root.scrollHeight - innerHeight) + ')';
    let current = -1;
    sections.forEach((s, i) => {
      const rect = s.getBoundingClientRect();
      if (rect.top < innerHeight * 0.41 && rect.bottom > innerHeight * 0.41) current = i;
    });
    links.forEach((l, i) => {
      if (current === i) l.setAttribute('aria-current', 'location');
      else l.removeAttribute('aria-current');
    });
    if (part < 1 && !isStill()) schedule();
    pending = false;
  }
  function scroll() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(progress);
    }
  }
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('resize', scroll);
  new ResizeObserver(scroll).observe(document.body);
  root.addEventListener('motionchange', progress);
  progress();

  // Reveal once on entry. No class ever hides content before JS or during restoration.
  const stagger = new WeakMap();
  const reveals = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target;
        if (!entry.isIntersecting) continue;
        reveals.unobserve(el);
        if (isStill() || entry.boundingClientRect.bottom < 0 || el.matches(':focus-within')) continue;
        const delay = stagger.get(el) || 0;
        if (el.matches('h2')) {
          animate(
            el,
            [
              { clipPath: 'inset(-15% -8% 100% -8%)', transform: 'translateY(40px) skewY(3deg)' },
              { clipPath: 'inset(-15% -8% -15% -8%)', transform: 'none' },
            ],
            920,
            delay,
          );
        } else if (el.matches('.cover')) {
          animate(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 950, delay);
          animate(el.querySelector('img'), [{ scale: 1.18 }, { scale: 1 }], 1200, delay);
        } else enter(el, delay);
      }
    },
    { rootMargin: '0px 0px -4% 0px' },
  );
  document
    .querySelectorAll(
      '.chapter h2, .statement, .cover, .project h3, .stats div, .practice details, .timeline article, .cert-card, .writing a, #contact h2, #contact p, #contact .primary',
    )
    .forEach((el) => {
      if (el.matches('.stats div,.cert-card,.timeline article,.writing a,details')) {
        const i = Array.from(el.parentNode.children).indexOf(el);
        stagger.set(el, (i % 3) * 65);
      }
      if (el.closest('.project:nth-child(2)')) stagger.set(el, 105);
      reveals.observe(el);
    });
  const easeOut = 'cubic-bezier(.2,.7,.2,1)';
  for (const card of document.querySelectorAll('.cover')) {
    card.addEventListener('pointermove', (e) => {
      if (isStill() || e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(880px) rotateX(' + -9 * y + 'deg) rotateY(' + 10 * x + 'deg)';
      card.querySelector('img').style.translate = x * 18 + 'px ' + y * 18 + 'px';
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = card.querySelector('img').style.translate = '';
    });
  }
  for (const btn of document.querySelectorAll('.btn,.switcher .circle')) {
    btn.addEventListener('pointermove', (e) => {
      if (isStill() || e.pointerType !== 'mouse') return;
      const r = btn.getBoundingClientRect();
      btn.style.translate =
        ((e.clientX - r.left) / r.width - 0.5) * 11 + 'px ' + ((e.clientY - r.top) / r.height - 0.5) * 9 + 'px';
    });
    btn.addEventListener('pointerleave', () => (btn.style.translate = ''));
  }
  document.querySelectorAll('details').forEach((el) =>
    el.addEventListener('toggle', () => {
      if (el.open)
        animate(
          el.querySelector('p'),
          [
            { opacity: 0, transform: 'translateY(-9px)' },
            { opacity: 1, transform: 'none' },
          ],
          420,
          0,
          easeOut,
        );
      scroll();
    }),
  );
  document.getElementById('menu').addEventListener('click', () => {
    if (document.getElementById('mast').classList.contains('expanded')) {
      animate(
        document.getElementById('nav'),
        [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }],
        440,
      );
      document.querySelectorAll('#nav a').forEach((el, i) => enter(el, i * 42));
    }
  });
  for (const grid of document.querySelectorAll('.grid')) {
    grid.addEventListener('filtered', () => {
      Array.from(grid.children)
        .filter((x) => !x.hidden)
        .slice(0, 6)
        .forEach((x, i) => enter(x, 35 * i));
    });
  }

  // Two overlapping shutters hide the jump when navigating long sections.
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  curtain.innerHTML = '<i></i><i></i>';
  document.body.append(curtain);
  let token = 0;
  function clear() {
    ++token;
    curtain.querySelectorAll('i').forEach((e) => handles.get(e)?.cancel());
  }
  addEventListener('popstate', clear);
  addEventListener('pageshow', clear);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') clear();
  });
  document.addEventListener('click', async (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (
      !a ||
      !a.hash ||
      isStill() ||
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.shiftKey ||
      e.button !== 0 ||
      a.matches('.skip')
    )
      return;
    const destination = document.getElementById(a.hash.slice(1));
    if (!destination || !curtain.animate) return;
    const distance = destination.getBoundingClientRect().top;
    if (Math.abs(distance) < innerHeight * 0.6) return;
    e.preventDefault();
    clear();
    const mine = token,
      sign = distance < 0 ? -1 : 1;
    const panes = Array.from(curtain.children);
    const sweep = (from, to, duration, reverse) =>
      panes.map((pane, i) =>
        animate(
          pane,
          [{ transform: 'translateY(' + from + '%)' }, { transform: 'translateY(' + to + '%)' }],
          duration,
          (reverse ? 1 - i : i) * 62,
          'cubic-bezier(.68,0,.26,1)',
        ),
      );
    const cover = sweep(102 * sign, 0, 340, false);
    for (const anim of cover) anim.effect.updateTiming({ fill: 'both' });
    try {
      await Promise.all(cover.map((a) => a.finished));
    } catch {
      return;
    }
    if (mine !== token) return;
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    destination.scrollIntoView({ block: 'start', behavior: 'instant' });
    destination.tabIndex = -1;
    destination.focus({ preventScroll: true });
    progress();
    if (destination === hero) opening();
    if (isStill()) clear();
    else sweep(0, -102 * sign, 465, true);
  });
}
