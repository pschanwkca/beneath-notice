// every visible element: text cut off (scroll size bigger than the box, with the overflow hidden) or out past the screen
(() => {
  const W = innerWidth, H = innerHeight, out = [];
  const vis = el => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; for (let p = el.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .05) return false; if (p.hidden) return false; } return !el.hidden; };
  const name = el => (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') || el.tagName;
  for (const el of document.querySelectorAll('body *')) {
    if (el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.closest('svg')) continue;
    if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el), txt = (el.textContent || '').trim().slice(0, 40);
    const clipX = el.scrollWidth > el.clientWidth + 2 && (cs.overflowX === 'hidden' || cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis');
    const clipY = el.scrollHeight > el.clientHeight + 2 && (cs.overflowY === 'hidden' || cs.overflow === 'hidden') && !/auto|scroll/.test(cs.overflowY);
    const off = (r.right > W + 1 || r.bottom > H + 1 || r.left < -1 || r.top < -1) && cs.position !== 'static' ? 1 : 0;
    if ((clipX || clipY) && txt) out.push(['clip', name(el), txt, Math.round(el.scrollWidth) + 'x' + Math.round(el.scrollHeight), Math.round(el.clientWidth) + 'x' + Math.round(el.clientHeight)]);
    else if (off && txt && el.children.length < 4) out.push(['off', name(el), txt, [r.left, r.top, r.right, r.bottom].map(Math.round).join(',')]);
  }
  return out.slice(0, 40);
})()
