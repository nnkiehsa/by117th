// Fill this in when the film is finished: a YouTube id ('dQw4w9WgXcQ')
// or a video file path ('assets/film.mp4'). Empty keeps the "still editing" frame.
const FILM = '';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

setUpEmblem();
setUpLoops();
setUpFilm();
setUpNav();
setUpReveals();

// The school emblem hangs in the sky over the gate, then settles into the bar at the top.
// Uses CSS scroll-driven animation on the compositor thread where supported (smooth on
// Safari without main-thread layout thrash), with a zero-read cached rAF fallback.
function setUpEmblem() {
  const root = document.documentElement;
  const emblem = document.querySelector('.emblem');
  const start = document.querySelector('.hero .emblem-slot');
  const corner = document.querySelector('.brand-corner');
  const bar = document.querySelector('.bar');
  const wide = matchMedia('(min-width: 761px)');
  const supportsScrollTimeline =
    typeof CSS !== 'undefined' &&
    CSS.supports('animation-timeline', 'scroll()') &&
    CSS.supports('animation-range', '0px 100px');

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;

  let m = { x0: 0, y0: 0, x1: 0, y1: 0, s1: 0.2, dist: 400 };
  let useCss = false;
  let wasSolid = null;
  let raf = 0;

  const updateBar = () => {
    const y = scrollY;
    const solid = y >= m.dist || (wide.matches && y > 8);
    if (solid !== wasSolid) {
      wasSolid = solid;
      bar.classList.toggle('solid', solid);
    }
  };

  const paintFallback = () => {
    raf = 0;
    updateBar();
    if (useCss) return;
    const t = reduced.matches ? (scrollY >= m.dist * 0.5 ? 1 : 0) : ease(clamp(scrollY / m.dist));
    const x = mix(m.x0, m.x1, t);
    const y = mix(m.y0, m.y1, t);
    const s = mix(1, m.s1, t);
    emblem.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
  };

  const measure = () => {
    const from = start.getBoundingClientRect();
    const to = corner.getBoundingClientRect();
    const w = Math.max(1, from.width);
    const dist = Math.max(120, Math.round(innerHeight * 0.55));
    m = {
      x0: from.left,
      y0: from.top + scrollY,
      x1: to.left,
      y1: to.top,
      s1: to.width / w,
      dist,
    };
    emblem.style.width = `${w}px`;
    useCss = supportsScrollTimeline && !reduced.matches;
    root.classList.toggle('has-scroll-emblem', useCss);
    if (useCss) {
      emblem.style.transform = '';
      emblem.style.setProperty('--ex0', `${m.x0}px`);
      emblem.style.setProperty('--ey0', `${m.y0}px`);
      emblem.style.setProperty('--ex1', `${m.x1}px`);
      emblem.style.setProperty('--ey1', `${m.y1}px`);
      emblem.style.setProperty('--es1', String(m.s1));
      emblem.style.setProperty('--edist', `${m.dist}px`);
      updateBar();
    } else {
      paintFallback();
    }
  };

  const onScroll = () => {
    if (useCss) {
      updateBar();
    } else if (!raf) {
      raf = requestAnimationFrame(paintFallback);
    }
  };

  root.classList.add('has-emblem');
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', measure, { passive: true });
  addEventListener('load', measure);
  reduced.addEventListener('change', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
}

// Inline clips are silent and have no controls. They play only while on screen,
// and stay on their poster frame for people who ask for less motion.
function setUpLoops() {
  const loops = [...document.querySelectorAll('video[loop]')];
  const visible = new Set();
  const sync = () => {
    for (const video of loops) {
      if (visible.has(video) && !reduced.matches) video.play().catch(() => {});
      else video.pause();
    }
  };
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    }
    sync();
  }, { rootMargin: '15% 0px' });
  loops.forEach((video) => observer.observe(video));
  reduced.addEventListener('change', sync);
}

function setUpFilm() {
  if (!FILM) return;
  const frame = document.querySelector('.film');
  const isFile = /\.(mp4|webm)$/i.test(FILM);
  const player = document.createElement(isFile ? 'video' : 'iframe');
  if (isFile) {
    Object.assign(player, { src: FILM, controls: true, playsInline: true, preload: 'metadata' });
    player.poster = frame.querySelector('img').src;
  } else {
    player.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(FILM)}`;
    player.title = '南科實中招生影片';
    player.allow = 'fullscreen; picture-in-picture; encrypted-media';
    player.allowFullscreen = true;
  }
  frame.replaceChildren(player);
}

// Underlines the section being read in the bar.
function setUpNav() {
  const links = new Map([...document.querySelectorAll('.bar nav a')].map((a) => [document.querySelector(a.hash), a]));
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) links.get(target).setAttribute('aria-current', 'true');
      else links.get(target).removeAttribute('aria-current');
    }
  }, { rootMargin: '-40% 0px -59% 0px' });
  links.forEach((_, section) => observer.observe(section));
}

// Titles are written in character by character, photographs are uncovered, copy rises and
// figures count up, once each. The hidden states live in CSS behind html.motion and
// prefers-reduced-motion.
function setUpReveals() {
  const groups = {
    cover: '.pan',
    rise: '.day .text > *, .path > div, .elite .rate, .elite .text, .elite dl > div, .contest .text > *, .events figcaption, .people .text > *, .clubs p, .rates li, .depts > div, .after > p, .join p, .join .go',
  };
  const titles = [...document.querySelectorAll('h2, .elite h3')];
  for (const title of titles) {
    const text = title.textContent;
    title.setAttribute('aria-label', text);
    title.replaceChildren(...[...text].map((char, i) => {
      const glyph = document.createElement('span');
      glyph.className = 'glyph';
      glyph.ariaHidden = 'true';
      glyph.textContent = char;
      glyph.style.setProperty('--i', i);
      return glyph;
    }));
  }
  const targets = [...titles];
  for (const [name, selector] of Object.entries(groups)) {
    for (const element of document.querySelectorAll(selector)) {
      element.classList.add(name);
      targets.push(element);
    }
  }
  document.documentElement.classList.add('motion');

  const observer = new IntersectionObserver((entries) => {
    // things that arrive together follow one another; each kind keeps its own count
    const order = { cover: 0, rise: 0 };
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      const kind = Object.keys(groups).find((name) => target.classList.contains(name));
      if (kind) target.style.setProperty('--i', Math.min(order[kind]++, 5));
      target.classList.add('in');
      if (!reduced.matches && target.matches('.rate, .rates li')) countUp(target.querySelector('strong').firstChild);
      observer.unobserve(target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  targets.forEach((element) => observer.observe(element));
}

function countUp(node) {
  const final = node.data;
  const digits = (final.split('.')[1] || '').length;
  const began = performance.now();
  const step = (now) => {
    const t = Math.min(1, Math.max(0, now - began) / 1500);
    node.data = t < 1 ? (final * (1 - (1 - t) ** 4)).toFixed(digits) : final;
    if (t < 1) requestAnimationFrame(step);
  };
  step(began);
}
