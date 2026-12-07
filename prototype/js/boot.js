const params = new URLSearchParams(location.search);
const preview = params.get('preview');
const presence = document.documentElement.dataset.presencePreview;
const stage = document.getElementById('stage');
if (presence) stage.dataset.preview = preview;
if (preview === 'v3-spectrum') {
  stage.dataset.route = 'play';
  import('./spectrum-preview.js');
} else {
  // Old, explicitly requested art/demo fixtures stay isolated from the player's V3 save.
  const v3Preview = ['v3-play', 'v3-showcase'].includes(preview);
  const oldFixture = !presence && !v3Preview && (preview || params.has('slice') || params.has('air') || params.get('demo') === '1');
  if (oldFixture) {
    stage.dataset.route = 'play';
    import('./entry.js').then(() => {
      window.Lutie.Map.ready = import('./map-model.js').catch(error => console.warn('Map model unavailable.', error));
    });
  } else {
    const direct = params.has('preview') || ['skipTitle', 'numbers', 'debug'].some(key => params.get(key) === '1') || location.hash === '#/play';
    stage.dataset.route = direct ? 'play' : 'title';
    import('./shell.js').then(({ installShell }) => installShell(stage, params, direct));
  }
}
