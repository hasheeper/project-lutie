import { yearStamp } from './season-brief.js';
export function snapshotPrint(memory, { bySentence = false, captionLabel = '快照记忆' } = {}) {
  const L = window.Lutie;
  const figure = document.createElement('figure');
  figure.className = 'snapshot-print';
  const mount = document.createElement('div');
  mount.className = 'snapshot-print__photo';
  const camera = memory.location;
  const image = camera ? L.ConsoleMap.roomPhoto(camera.room ?? camera.dest ?? 'pool')
    : !memory.outing && L.ConsoleMap.roomPhoto(memory.room);
  if (image) mount.append(image);
  else mount.innerHTML = L.Icons.reticle(L.Icons.ui('door'), { seed: memory.outing?.dest || 'outing', tone: 'mint' });
  const serial = document.createElement('span');
  serial.textContent = yearStamp(memory.slice);
  mount.append(serial);
  const caption = document.createElement('figcaption');
  const label = document.createElement('small');
  label.textContent = captionLabel;
  const quote = document.createElement('blockquote');
  const phrases = bySentence
    ? memory.quote.split(/(?<=[。！？])/u)
    : ('「' + memory.quote + '」').split(/(?<=[，；：])/u);
  for (const phrase of phrases.filter(Boolean)) {
    const line = document.createElement('span');
    line.textContent = phrase;
    quote.append(line);
  }
  caption.append(label, quote);
  figure.append(mount, caption);
  return figure;
}
