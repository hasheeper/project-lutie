export const dialog = document.getElementById('runSummary');
export const heading = document.getElementById('summaryHeading');
export const folio = dialog.querySelector('.run-folio');
export const pages = folio.querySelector('.run-folio__pages');
const L = window.Lutie;
let locked = [];

export function openSummaryDialog() {
  if (dialog.open) return;
  const stage = dialog.parentElement;
  if (stage) {
    locked = Array.from(stage.children).filter(el => el !== dialog && el.id !== 'actionConfirm' && !el.inert);
    locked.forEach(el => { el.inert = true; });
  }
  dialog.show();
  L.Glass.mountAll(folio);
}

export function closeSummaryDialog() {
  if (!dialog.open) return;
  dialog.close();
  locked.forEach(el => { el.inert = false; });
  locked = [];
}

// Trace the shoulder, bevel and key light from the same cut as the console wings.
// Bake at the displayed size so the bevel also keeps its thickness on a narrow pane.
let plateWidth = 0, plateHeight = 0;
export function mountGlass() {
  if (!dialog.open) return;
  const previous = folio.querySelector(':scope > .optics-canvas');
  // The final record is printed directly over the last shot.
  if (folio.dataset.chapter === 'record') {
    previous?.remove();
    return;
  }
  const w = folio.offsetWidth, h = folio.offsetHeight;
  if (!w || !h || (previous && w === plateWidth && h === plateHeight)) return;
  const outer = `M 61 12 C ${w*.34} 3 ${w*.63} 9 ${w-98} 12
    Q ${w-24} 14 ${w-14} 66 C ${w-1} ${h*.32} ${w-11} ${h*.71} ${w-30} ${h-73}
    Q ${w-40} ${h-24} ${w-91} ${h-17} C ${w*.64} ${h-5} ${w*.29} ${h-7} 64 ${h-15}
    Q 24 ${h-19} 18 ${h-54} C 6 ${h*.73} 7 ${h*.34} 14 67 Q 18 19 61 12 Z`;
  const plate = L.ConsoleOptics.bakePlate({
    w, h, ratio: Math.min(window.devicePixelRatio || 1, 2), outer,
    tint: ['rgba(25,58,68,.91)', 'rgba(11,37,48,.92)', 'rgba(8,28,38,.93)'],
    uniformBevel: { inset: 6, thickness: .8, alphaTop: .29, alphaMid: .08, alphaBot: .20 },
    edgeWidth: 17, edgeAbsorb: .48, innerEdgeLight: .11, sheenAlpha: .065,
    shadow: [18, 3, 8, .38], rimWidth: 1.2, scatterWidth: 3, scatterStrength: .58,
    hotspots: [
      { x: 65, y: 12, r: 143, width: 1.9, glow: .22 },
      { x: w-89, y: h-17, r: 69, width: 1.2, alpha: .52 },
    ],
    drawInterior(ctx) {
      // A shallow molded sill underneath the restart key. The lip dies into the lower shoulder.
      const lip = new Path2D(`M ${w*.24} ${h-29} C ${w*.50} ${h-32} ${w*.59} ${h-75} ${w-154} ${h-79}
        Q ${w-95} ${h-83} ${w-40} ${h-100} Q ${w-44} ${h-43} ${w-89} ${h-31}
        C ${w*.66} ${h-17} ${w*.45} ${h-19} ${w*.24} ${h-29} Z`);
      const depth = ctx.createLinearGradient(w*.25, h-29, w-40, h-76);
      depth.addColorStop(0, 'rgba(2,18,25,0)');
      depth.addColorStop(.55, 'rgba(2,18,25,.14)');
      depth.addColorStop(1, 'rgba(2,18,25,.28)');
      ctx.fillStyle = depth;
      ctx.fill(lip);
      ctx.strokeStyle = depth;
      ctx.lineWidth = 1.4;
      ctx.stroke(lip);
    },
  });
  plate.className = 'optics-canvas';
  plate.setAttribute('aria-hidden', 'true');
  previous?.remove();
  folio.prepend(plate);
  plateWidth = w;
  plateHeight = h;
}
export function scrollEdges() {
  if (!dialog.open) return;
  const end = pages.scrollHeight - pages.clientHeight;
  pages.tabIndex = end > 1 ? 0 : -1;
  pages.toggleAttribute('data-above', pages.scrollTop > 1);
  pages.toggleAttribute('data-below', end - pages.scrollTop > 1);
}
new ResizeObserver(mountGlass).observe(folio);
new ResizeObserver(scrollEdges).observe(pages);
pages.addEventListener('scroll', scrollEdges, { passive: true });

const specimen = '<svg class="run-folio__specimen" viewBox="0 0 46 52"><use href="#lutieSpecimenLines"/></svg>';
folio.querySelector('.run-folio__seal').innerHTML = L.Icons.reticle(specimen, { seed: 'lutie', tone: 'mint' });
folio.querySelector('#restartRun span').insertAdjacentHTML('beforeend', L.Icons.ui('next'));
