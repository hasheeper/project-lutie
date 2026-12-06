const params = new URLSearchParams(location.search);
const preview = params.get('preview');
const presence = document.documentElement.dataset.presencePreview;
if (presence) document.getElementById('stage').dataset.preview = preview;
if (preview === 'v3-spectrum') {
  import('./spectrum-preview.js');
} else {
  // Old, explicitly requested art/demo fixtures stay isolated from the player's V3 save.
  const v3Preview = ['v3-play', 'v3-showcase'].includes(preview);
  const oldFixture = !presence && !v3Preview && (preview || params.has('slice') || params.has('air') || params.get('demo') === '1');
  (oldFixture ? import('./entry.js') : import('./v3-play.js')).then(() => {
    window.Lutie.Map.ready = import('./map-model.js').catch(error => console.warn('Map model unavailable.', error));
  });
}
