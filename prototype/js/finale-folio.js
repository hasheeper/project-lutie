import { dialog, heading, folio, pages, mountGlass, scrollEdges, openSummaryDialog, closeSummaryDialog } from './run-folio.js';
import { coreCanvas, esc, glimmer, captionFor, playEnding, printCard, printCores, renderChronicle, stamp } from './ending-exhibit.js';
import { beginEndingScene, finalizeRun, previewEnding } from './runtime/game/engine-v3.js';
import { validSeal, localEndingOpening } from './runtime/game/endings.js';
import { endingArt, preloadArt } from './scene-backgrounds.js';

const intentions = {none:'让潮水自行落定', farewell:'与她道别', keep:'留一盏灯', release:'送她去海边'};
const routes={farewell:'LETTING_GO',keep:'PRIVATE_GARDEN',release:'FOG_SEA'};

export function installFinale(game, { nursery, cradle = false, endingOpening, seasonFlow, hostedFlow } = {}) {
  const L = window.Lutie, primary = folio.querySelector('#restartRun');
  const register = folio.querySelector('.run-folio__register');
  const footer = folio.querySelector('footer');
  const back = document.createElement('button');
  back.type = 'button'; back.className = 'folio-back'; footer.prepend(back);
  let chapter = '', intent = 'none', chosen = [];

  function choice() { return {intent, nodeIds:chosen}; }
  function key(label,enabled = true) {
    primary.querySelector('span').textContent = label;
    primary.querySelector('span').insertAdjacentHTML('beforeend',L.Icons.ui('next'));
    primary.disabled = !enabled;
  }
  const numerals = ['I', 'II', 'III'];
  function cavities(ids, cores) {
    return '<div class="cradle-seats">'+ids.map((id,i) => {
      const core = cores.find(c => c.id === id), name = core?.name ?? '空槽';
      const cls = 'cradle-well' + (core ? ' is-filled' : '') + (core?.isMind ? ' is-mind' : '');
      const body = '<i class="'+cls+'">'+(core ? coreCanvas(id) : '<em class="cradle-well__num">'+numerals[i]+'</em>')+'</i><span>'+esc(name)+'</span>';
      return '<div class="cradle-seat'+(core?' is-filled':'')+'">'+body+'</div>';
    }).join('')+'</div>';
  }
  function paint(remember) {
    const view = game.get(), ending = view.finale?.ending;
    if (!dialog.open) openSummaryDialog();
    folio.dataset.chapter = chapter;
    primary.classList.toggle('title-btn', chapter === 'record');
    primary.classList.toggle('title-btn--primary', chapter === 'record');
    pages.inert = !!(hostedFlow && game.chamber.pendingEnding);
    register.textContent = stamp(view.runIndex)+'　·　观测 '+view.cycle+' 年　·　手记 '+view.snapshotCount+' 篇';
    back.hidden = chapter === 'seal';
    if (chapter === 'seal') {
      heading.textContent = '清潮之后 · 凝晶';
      const candidates = view.finale.candidates.map(c => ({...c,spectrum:c.spectrum ?? view.nodes.find(n => n.id===c.id)?.spectrum}));
      const wild=chosen.length===1 && candidates.find(c=>c.id===chosen[0] && c.isWild);
      const natural=wild ? {title:wild.name,stageId:'UNCLASSIFIED'} : view.finale.natural;
      const mind = candidates.some(c => c.isMind && chosen.includes(c.id));
      const holder = mind ? [chosen[0]] : Array.from({length:3},(_,i)=>chosen[i]);
      pages.innerHTML = '<h2>留在以太里的概念</h2>'+cavities(holder,candidates)+
        '<p class="folio-note" aria-live="polite">'+(candidates.length ? '可留一颗心智，或一至三颗普通星。也可空封。' : '潮水已经平息。这一轮可以空封。')+'</p>'+
        (candidates.length ? '<div class="folio-picks">'+candidates.map(c => {
          const on = chosen.includes(c.id);
          const locked = !on && (mind || chosen.length===3 || c.isMind && chosen.length>0);
          return '<button type="button" class="folio-pick" data-candidate="'+esc(c.id)+'" aria-pressed="'+on+'"'+(locked?' disabled':'')+'>'+coreCanvas(c.id)+'<span>'+esc(c.name)+'</span><small>'+(c.echo?'基底余韵':c.isMind?'心智':'主星')+'</small></button>';
        }).join('')+'</div>' : '')+
        '<h2>最后的意向</h2><div class="folio-intents">'+view.finale.intents.map(id=>
          '<button type="button" class="folio-intent" data-intent="'+esc(id)+'" aria-pressed="'+(id===intent)+'"><i class="folio-intent__dot" aria-hidden="true"></i><span>'+esc(intentions[id])+
            (id==='none'?' · '+esc(natural.title):'')+'<small>'+esc(captionFor(routes[id]??natural.stageId))+'</small></span></button>').join('')+'</div>';
      printCores(pages,candidates,game);
      const selected = candidates.filter(c => chosen.includes(c.id));
      const valid = view.finale.intents.includes(intent) && selected.length === chosen.length && validSeal(selected);
      key(pages.inert ? '继续尾声' : chosen.length ? '封存晶核' : '空封此轮',valid);
    } else if (chapter === 'record') {
      void nursery.prepare();
      heading.textContent = ending.stage.title;
      back.innerHTML = L.Icons.ui('back') + '重温尾声';
      const caption=captionFor(ending.stage.stageId);
      const quote = ending.snapshotQuote ?? ending.beats.at(-1)?.text;
      const quoted = ending.runChronicle?.entries.at(-1)?.story.includes(quote);
      pages.innerHTML = '<p class="ending-caption">'+(ending.stage.isWild?'未归档 · ':'')+esc(caption)+'</p>'+
        (ending.stage.keySnapshots.length?'<h2>留存的回声</h2><div class="ending-prints ending-prints--folio">'+ending.stage.keySnapshots.map(c=>printCard(c,ending,game)).join('')+'</div>':'')+
        renderChronicle(ending.runChronicle)+
        (quoted ? '' : '<p class="folio-note">'+esc(quote)+'</p>');
      if (ending.gmNote) {
        const note = document.createElement('p');
        note.className = 'folio-note'; note.textContent = ending.gmNote;
        pages.append(note);
      }
      key('开启下一次观察');
    }
    mountGlass(); scrollEdges();
    if (remember) pages.querySelector(remember)?.focus({preventScroll:true});
    else { pages.scrollTop=0; heading.focus({preventScroll:true}); }
  }
  function show(page) { chapter=page; paint(); }
  async function beginHostedEnding() {
    if (hostedFlow.busy) return;
    const epoch = game.sessionEpoch;
    primary.disabled = true;
    closeSummaryDialog();
    chapter = 'pending';
    await hostedFlow.openEnding(choice());
    if (epoch === game.sessionEpoch && chapter === 'pending') show('seal');
  }
  function record() {
    show('record');
  }

  function lookBack() {
    if (!game.get().nurseryTank) return record();
    chapter = 'dormant';
    nursery.open('dormant', { onExit: record });
  }

  function screenEnding(ending, first = false) {
    const epoch = game.sessionEpoch;
    closeSummaryDialog(); chapter='performance';
    const finish = () => {
      if (epoch !== game.sessionEpoch || chapter !== 'performance') return;
      if (first) lookBack();
      else record();
    };
    if (!playEnding(ending, game, null, finish, '收起尾声')) finish();
  }

  function nextObservation() {
    if (!game.get().finale?.ending) return;
    chapter = 'nursery';
    nursery.open('ngplus', { onReady: closeSummaryDialog, onBack: record });
  }
  pages.addEventListener('click',e=>{
    if (L.Passage.busy()) return;
    const btn=e.target.closest('button'); if (!btn || btn.disabled) return;
    const d=btn.dataset;
    if (d.candidate) {
      chosen=chosen.includes(d.candidate)?chosen.filter(id=>id!==d.candidate):[...chosen,d.candidate];
      paint('[data-candidate="'+CSS.escape(d.candidate)+'"]');
    } else if (d.intent) { intent=d.intent; paint('[data-intent="'+CSS.escape(intent)+'"]'); }
  });
  primary.addEventListener('click',async ()=>{
    if (primary.disabled || L.Passage.busy()) return;
    if (chapter==='seal') {
      if (hostedFlow) return beginHostedEnding();
      const selection = choice(), createdAt = Date.now();
      if (seasonFlow?.online()) {
        closeSummaryDialog();
        chapter = 'pending';
        void seasonFlow.beginEnding(selection,createdAt);
        return;
      }
      if (endingOpening || seasonFlow) {
        const epoch = game.sessionEpoch;
        const sheet = game.select(s => previewEnding(s, selection));
        await L.Passage.cross('slice', () => {
          if (epoch !== game.sessionEpoch || chapter !== 'seal') return;
          const opening = endingOpening ? endingOpening(sheet) : localEndingOpening(sheet);
          game.update(s => beginEndingScene(s, selection, createdAt, opening, endingOpening ? undefined : { localEnding: true }));
        }, { ready: preloadArt(endingArt[sheet?.visualTheme]), instant: L.reducedMotion });
      } else {
        // A direct seal hands off to the replay's own passage.
        const view = game.update(s => finalizeRun(s, selection, createdAt));
        if (view.finale?.ending) screenEnding(view.finale.ending, true);
      }
      if (game.saveFailed && chapter === 'seal') pages.querySelector('.folio-note').textContent='本机存储暂时无法写入。请检查存储空间后再次封存。';
    } else if (chapter === 'record') nextObservation();
  });
  back.addEventListener('click', () => {
    if (chapter === 'record' && !L.Passage.busy()) screenEnding(game.get().finale.ending);
  });
  dialog.addEventListener('cancel',e=>e.preventDefault());
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  function sync(v,prev,events) {
    if (v.phase!=='summary') {
      if (dialog.open) closeSummaryDialog();
      if (prev?.finale?.ending && v.runIndex === prev.runIndex + 1 && v.nurseryTank) {
        L.Console.close();
        if (v.nurseryTank.skipped && prev.finale.ending.stage.stageId === 'STILL_WATER') glimmer();
        document.getElementById('mapEntry').focus({preventScroll:true});
      }
      chapter = v.scene?.ending ? 'live' : '';
      return;
    }
    if (v.nurseryTank && !v.finale?.ending) void nursery.prepare();
    const pending = hostedFlow ? game.chamber.pendingEnding : game.select(s => s.run.pendingEnding);
    if (pending) {
      intent=pending.choice.intent;
      chosen=pending.choice.nodeIds;
      if (hostedFlow && events?.some(e=>e.type==='replace')) queueMicrotask(resume);
      closeSummaryDialog(); chapter='pending'; return;
    }
    // An interactive ending already played in the theatre. A direct seal
    // has a newly archived performance that still needs to play once.
    if (chapter === 'live' && v.finale?.ending) return lookBack();
    if (chapter === 'pending' && v.finale?.ending) return screenEnding(v.finale.ending, true);
    if (prev?.phase==='summary' && chapter && chapter!=='pending') return;
    intent='none'; chosen=[];
    L.Console.close();
    if (cradle && !prev && v.finale.ending) nextObservation();
    else show(v.finale.ending ? 'record' : 'seal');
  }
  function resume() {
    if (game.chamber.pendingEnding) return beginHostedEnding();
    return L.Theatre.begin();
  }
  game.onSessionReset(() => { chapter=''; });
  game.subscribe(sync); sync(game.get());
  return { resume, nextObservation };
}
