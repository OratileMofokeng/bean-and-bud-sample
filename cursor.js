// The bean and bud cursor. Left half is a roasted bean, right half is a leaf, joined at the crease.
// Its tip is the exact click point. Over links it opens and the leaf takes over as the pointer.
// Mouse only: touch screens never see it, and text boxes keep the normal text cursor.
(() => {
  if (!matchMedia('(any-hover:hover) and (any-pointer:fine)').matches || matchMedia('(forced-colors:active)').matches) return;
  const root = document.documentElement;
  const LINK = 'a,button,label,summary,select,[role=button]';
  const GRAB = '.grab,#model,#shelf-grid,#dial,input[type=range]';
  const TEXT = 'input[type=text],input[type=tel],textarea';

  const css = document.createElement('style');
  css.textContent = `
  html.bbc,html.bbc *{cursor:none!important}
  html.bbc :is(${TEXT}){cursor:text!important}
  #bbc{position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none;will-change:transform;opacity:0;transition:opacity .15s}
  html.bbc #bbc.on{opacity:1}
  #bbc svg{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;filter:drop-shadow(0 2px 3px rgba(20,8,2,.45))}
  #bbc g{transition:transform .34s cubic-bezier(.3,1.5,.5,1)}
  #bbc .tilt{transform:rotate(-34deg)}
  #bbc .l,#bbc .r{transform-origin:0 34px}
  #bbc .leaf{transform-origin:0 33px;transform:scale(0)}
  #bbc[data-s=link] .l{transform:rotate(-50deg) scale(.82)}
  #bbc[data-s=link] .r{transform:rotate(50deg) scale(.82)}
  #bbc[data-s=link] .leaf{transform:scale(1)}
  #bbc[data-s=grab] .l{transform:translateX(-4.5px)}
  #bbc[data-s=grab] .r{transform:translateX(4.5px)}
  #bbc.down .tilt{transform:rotate(-34deg) scale(.86)}
  #bbc.down[data-s=grab] .l,#bbc.down[data-s=grab] .r{transform:none}
  #bbc[data-s=off] .tilt{opacity:.45}
  @media (prefers-reduced-motion:reduce){#bbc g,#bbc{transition:none}}`;
  document.head.append(css);

  const el = document.createElement('div'); el.id = 'bbc'; el.setAttribute('aria-hidden', 'true');
  const blade = (a, s) => `<g style="transform:rotate(${a}deg) scale(${s});transform-origin:0 33px"><path d="M0 0L2.6 6 2.4 6.6 4.2 12 3.8 12.6 4.6 18 4 18.6 3.6 24 0 33-3.6 24-4 18.6-4.6 18-3.8 12.6-4.2 12-2.4 6.6-2.6 6Z" fill="#b4dc6c" stroke="#1d3a14" stroke-width="1.1" stroke-linejoin="round"/><path d="M0 5V31" stroke="#f4ffd0" stroke-width="1"/></g>`;
  el.innerHTML = `<svg fill="none"><g class="tilt">
    <g class="l"><path d="M0 0C-4 3-11.5 9.500-11.5 18.500C-11.500 27.500-6 34 0 34C-4 23 4 11 0 0Z" fill="#8f4d22" stroke="#fbeedc" stroke-width="1.5" stroke-linejoin="round"/><path d="M-8.400 17C-8.200 12.500-6 8.800-3.800 6.800" stroke="#e7a468" stroke-width="1.700" stroke-linecap="round"/></g>
    <g class="r"><path d="M0 0L3.800 3.600 4.200 5.600 8.200 8.400 8.200 10.500 11.400 14.400 10.500 16.500 12.200 21 10.400 22.700 9.800 27.200 7.400 28 5.200 32 0 34C-4 23 4 11 0 0Z" fill="#5fa23c" stroke="#fbeedc" stroke-width="1.500" stroke-linejoin="round"/><path d="M2 12.500L6.300 10M1 18L8.200 15.300M-.6 24L7.600 21.400" stroke="#d5f29a" stroke-width="1.100" stroke-linecap="round"/></g>
    <g class="leaf">${blade(-66, .5)}${blade(66, .5)}${blade(-34, .74)}${blade(34, .74)}${blade(0, 1)}</g>
  </g></svg>`;
  document.body.append(el);

  let x = 0, y = 0, held = false, s = '';
  const read = t => {
    if (!t || !t.closest) return 'idle';
    if (t.closest(TEXT) || t.tagName === 'IFRAME') return 'text';
    const b = t.closest(LINK); if (b) return b.disabled ? 'off' : 'link';
    return t.closest(GRAB) ? 'grab' : 'idle';
  };
  const set = n => { if (n !== s) { s = n; el.dataset.s = n; el.classList.toggle('on', n !== 'text'); } };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY; el.style.transform = `translate3d(${x}px,${y}px,0)`;
    if (!root.classList.contains('bbc')) { root.classList.add('bbc'); el.classList.add('on'); }
    if (!held) { const n = read(e.target); set(n); el.classList.toggle('on', n !== 'text'); }
  }, { passive: true, capture: true });
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { held = true; el.classList.add('down'); } else root.classList.remove('bbc'); }, true);
  const up = () => { held = false; el.classList.remove('down'); if (root.classList.contains('bbc')) set(read(document.elementFromPoint(x, y))); };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); addEventListener('dragend', up, true); addEventListener('blur', up);
  let wait = 0; addEventListener('scroll', () => { if (!wait && !held && root.classList.contains('bbc')) wait = setTimeout(() => { wait = 0; if (!held) set(read(document.elementFromPoint(x, y))); }, 120); }, { passive: true, capture: true });
  root.addEventListener('mouseleave', () => el.classList.remove('on'));
})();
