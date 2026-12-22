// The backing, engravings and graph clearance share the panoramic sill's geometry.
const TRACKS = {
  browse: { width: 668, stations: [.095, .238, .381, .637, .865] },
  season: { width: 956, stations: [.075, .177, .279, .468, .663, .845] },
};
const DEPTH = 62;
const HEIGHT = 100;

function traceTrack(port, track) {
  const L = window.Lutie;
  const left = (port.width - track.width) / 2;
  const sill = port.inner(26).filter(p => p.y > port.height / 2 && p.x >= left && p.x <= left + track.width).reverse();
  const arc = L.geometry.walker(sill, false);
  const top = Math.max(...sill.map(p => p.y)) - HEIGHT;
  const lower = [], lip = [];
  const steps = Math.ceil(arc.length / 4);
  for (let i = 0; i <= steps; i++) {
    const s = arc.length * i / steps;
    const p = arc.at(s);
    const t = Math.min(1, s / 32, (arc.length - s) / 32);
    const depth = DEPTH * t * t * (3 - 2 * t);
    lower.push({x: p.x, y: p.y});
    lip.push({x: p.x - p.nx * depth, y: p.y - p.ny * depth});
  }
  const local = p => ({x: p.x - left, y: p.y - top});
  const outline = [...lower, ...lip.slice().reverse()].map(local);
  const rail = L.ConsoleOptics.bakePlate({
    w: track.width, h: HEIGHT, ratio: 1.5, outer: L.geometry.toPath(outline),
    tint: ['rgba(4,24,37,.55)', 'rgba(6,32,46,.70)', 'rgba(14,48,61,.50)'],
    rimWidth: .6, scatterWidth: 2, scatterStrength: .15, edgeAbsorb: .2, edgeWidth: 9,
  });
  rail.className = 'optics-canvas web__rail';
  rail.setAttribute('aria-hidden', 'true');

  const stations = track.stations.map(fraction => {
    const p = arc.at(fraction * arc.length);
    return { x: p.x - left - p.nx * DEPTH / 2, y: p.y - top - p.ny * DEPTH / 2,
      angle: Math.atan2(-p.nx, p.ny) * 180 / Math.PI };
  });
  // Use the upper lip also for hit testing/clipping and for positioning labels before paint.
  const boundary = new Float32Array(port.width + 1).fill(Infinity);
  for (let i = 1; i < lip.length; i++) {
    const a = lip[i - 1], b = lip[i];
    for (let x = Math.ceil(a.x); x <= b.x; x++) {
      boundary[x] = a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
    }
  }
  const clip = L.geometry.toPath([{x: 0, y: 0}, {x: port.width, y: 0}, {x: port.width, y: port.height},
    {x: lip.at(-1).x, y: port.height}, ...lip.slice().reverse(), {x: lip[0].x, y: port.height}, {x: 0, y: port.height}]);
  return {width: track.width, top, rail, stations, boundary, clip};
}

// Both the canvas and the star names live in field. Cut the status glass from
// that same layer so its transparency reveals the water, even when zoomed.
function statusCutout(status, note) {
  if (!note.offsetWidth) return '';
  const x = status.offsetLeft + note.offsetLeft;
  const y = status.offsetTop + note.offsetTop;
  const right = x + note.offsetWidth;
  const bottom = y + note.offsetHeight;
  const r = Math.min(parseFloat(getComputedStyle(note).borderTopLeftRadius), note.offsetHeight / 2);
  return `M${x+r} ${y}H${right-r}a${r} ${r} 0 0 1 ${r} ${r}V${bottom-r}a${r} ${r} 0 0 1 -${r} ${r}` +
    `H${x+r}a${r} ${r} 0 0 1 -${r} -${r}V${y+r}a${r} ${r} 0 0 1 ${r} -${r}Z`;
}

export function createWebDock(foot, field, status, note) {
  const controls = [...foot.querySelectorAll('.web__count'), foot.querySelector('.web__record'),
    foot.querySelector('.web-budget'), foot.querySelector('.web__finish')];
  const cache = new Map();
  let port, current;
  let mode = 'browse';
  function clip() {
    if (!current) return;
    field.style.clipPath = `path(evenodd, '${current.clip}${statusCutout(status, note)}')`;
  }
  const observer = new ResizeObserver(clip);
  observer.observe(status);
  observer.observe(note);
  function place() {
    if (!port) return;
    if (!cache.has(mode)) cache.set(mode, traceTrack(port, TRACKS[mode]));
    const next = cache.get(mode);
    if (current === next) return;
    current?.rail.remove();
    current = next;
    foot.prepend(next.rail);
    foot.style.width = next.width + 'px';
    foot.style.top = next.top + 'px';
    clip();
    next.stations.forEach((p, i) => {
      const style = controls[i].style;
      style.left = p.x.toFixed(2) + 'px';
      style.top = p.y.toFixed(2) + 'px';
      style.setProperty('--dock-angle', p.angle.toFixed(2) + 'deg');
    });
  }
  return {
    fit(newPort) { port = newPort; cache.clear(); place(); },
    setSeason(closing) { mode = closing ? 'season' : 'browse'; place(); },
    limitAt(x) { return current?.boundary[Math.round(x)] ?? Infinity; },
  };
}
