const params = new URLSearchParams(location.search);
const preview = params.get('preview');
const presence = document.documentElement.dataset.presencePreview;
const stage = document.getElementById('stage');
if (presence) stage.dataset.preview = preview;
if (params.get('hosted') === '1') {
  stage.dataset.route = 'title';
  import('./runtime/hosted/bridge-client.js').then(async ({connectHosted}) => {
    const game = await connectHosted();
    const {installShell} = await import('./shell.js');
    await installShell(stage, new URLSearchParams(), game.entryIntent === 'resume' || (params.get('entry') === 'resume' && game.prologueSeen), game);
  }).catch(error => {
    const note = document.createElement('p');
    note.setAttribute('role','alert');
    note.textContent = '观察舱暂未连接。请从工作台重新打开。';
    document.body.replaceChildren(note);
    console.error(error);
  });
} else if (preview === 'nursery') {
  stage.replaceChildren();
  import('./nursery-preview.js').then(({ showNursery }) => showNursery(stage, params)).catch(error => {
    stage.textContent = '生态缸预览载入失败，请刷新重试。';
    console.error(error);
  });
} else if (preview === 'v3-spectrum') {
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
