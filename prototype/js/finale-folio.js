import { dialog, heading, folio, pages, mountGlass, scrollEdges, openSummaryDialog, closeSummaryDialog } from './run-folio.js';
import { coreCanvas, esc, glimmer, captionFor, playEnding, printCard, printCores, renderChronicle, stamp, titleOf, tube } from './ending-exhibit.js';
import { beginEndingScene, finalizeRun, previewEnding, startNextRun } from './runtime/game/engine-v3.js';
import { validSeal, localEndingOpening } from './runtime/game/endings.js';

const intentions = {none:'让潮水自行落定', farewell:'与她道别', keep:'留一盏灯', release:'送她去海边'};
const routes={farewell:'LETTING_GO',keep:'PRIVATE_GARDEN',release:'FOG_SEA'};

export function installFinale(game, { cradle = false, endingOpening, seasonFlow, hostedFlow } = {}) {
  const L = window.Lutie, primary = folio.querySelector('#restartRun');
  const register = folio.querySelector('.run-folio__register');
  const footer = folio.querySelector('footer');
  const back = document.createElement('button');
  back.type = 'button'; back.className = 'folio-back'; footer.prepend(back);
  let chapter = '', intent = 'none', chosen = [], slots = [null,null,null], held = null, shelf = 0;
  const pageSize = 5;

  function choice() { return {intent, nodeIds:chosen}; }
  function key(label,enabled = true) {
    primary.querySelector('span').textContent = label;
    primary.querySelector('span').insertAdjacentHTML('beforeend',L.Icons.ui('next'));
    primary.disabled = !enabled;
  }
  const numerals = ['I', 'II', 'III'];
  function cavities(ids, cores, interactive, inviting = false) {
    return '<div class="cradle-seats">'+ids.map((id,i) => {
      const core = cores.find(c => c.id === id), name = core?.name ?? '空槽';
      const cls = 'cradle-well' + (core ? ' is-filled' : '') + (core?.isMind ? ' is-mind' : '') + (inviting ? ' is-ready' : '');
      const body = '<i class="'+cls+'">'+(core ? coreCanvas(id) : '<em class="cradle-well__num">'+numerals[i]+'</em>')+'</i><span>'+esc(name)+'</span>';
      return interactive ? '<button type="button" class="cradle-seat'+(core?' is-filled':'')+'" data-slot="'+i+'" aria-label="槽位'+(i+1)+'，'+esc(name)+'">'+body+'</button>'
        : '<div class="cradle-seat'+(core?' is-filled':'')+'">'+body+'</div>';
    }).join('')+'</div>';
  }
  function paint(remember) {
    const view = game.get(), ending = view.finale?.ending;
    const cores = view.cabinet;
    if (!dialog.open) openSummaryDialog();
    folio.dataset.chapter = chapter;
    pages.inert = !!(hostedFlow && game.chamber.pendingEnding);
    register.textContent = stamp(view.runIndex)+'　·　观测 '+view.cycle+' 年　·　快照 '+view.snapshotCount+' 段';
    back.hidden = chapter === 'seal';
    if (chapter === 'seal') {
      heading.textContent = '清潮之后 · 凝晶';
      const candidates = view.finale.candidates.map(c => ({...c,spectrum:c.spectrum ?? view.nodes.find(n => n.id===c.id)?.spectrum}));
      const wild=chosen.length===1 && candidates.find(c=>c.id===chosen[0] && c.isWild);
      const natural=wild ? {title:wild.name,stageId:'UNCLASSIFIED'} : view.finale.natural;
      const mind = candidates.some(c => c.isMind && chosen.includes(c.id));
      const holder = mind ? [chosen[0]] : Array.from({length:3},(_,i)=>chosen[i]);
      pages.innerHTML = '<h2>留在以太里的概念</h2>'+cavities(holder,candidates,false)+
        '<p class="folio-note" aria-live="polite">'+(candidates.length ? '可留一颗心智，或一至三颗普通星。也可空封。' : '潮水已经平息。这一轮可以空封。')+'</p>'+
        (candidates.length ? '<div class="folio-picks">'+candidates.map(c => {
          const on = chosen.includes(c.id);
          const locked = !on && (mind || chosen.length===3 || c.isMind && chosen.length>0);
          return '<button type="button" class="folio-pick'+(c.isMind?' is-mind':'')+'" data-candidate="'+esc(c.id)+'" aria-pressed="'+on+'"'+(locked?' disabled':'')+'><i class="folio-pick__dot" aria-hidden="true"></i><span>'+esc(c.name)+'</span><small>'+(c.echo?'基底余韵':c.isMind?'心智':'主星')+'</small></button>';
        }).join('')+'</div>' : '')+
        '<h2>最后的意向</h2><div class="folio-intents">'+view.finale.intents.map(id=>
          '<button type="button" class="folio-intent" data-intent="'+esc(id)+'" aria-pressed="'+(id===intent)+'"><i class="folio-intent__dot" aria-hidden="true"></i><span>'+esc(intentions[id])+
            (id==='none'?' · '+esc(natural.title):'')+'<small>'+esc(captionFor(routes[id]??natural.stageId))+'</small></span></button>').join('')+'</div>';
      printCores(pages,candidates,game);
      const selected = candidates.filter(c => chosen.includes(c.id));
      const valid = view.finale.intents.includes(intent) && selected.length === chosen.length && validSeal(selected);
      key(pages.inert ? '继续尾声' : chosen.length ? '封存晶核' : '空封此轮',valid);
    } else if (chapter === 'record') {
      heading.textContent = ending.stage.title;
      back.textContent = '重温尾声';
      const caption=captionFor(ending.stage.stageId);
      pages.innerHTML = '<p class="ending-caption">'+(ending.stage.isWild?'未归档 · ':'')+esc(caption)+'</p>'+
        (ending.stage.keySnapshots.length?'<h2>留存的回声</h2><div class="ending-prints ending-prints--folio">'+ending.stage.keySnapshots.map(c=>printCard(c,ending,game)).join('')+'</div>':'')+
        renderChronicle(ending.runChronicle)+
        '<p class="folio-note">'+esc(ending.snapshotQuote ?? ending.beats.at(-1)?.text)+'</p>';
      if (ending.gmNote) {
        const note = document.createElement('p');
        note.className = 'folio-note'; note.textContent = ending.gmNote;
        pages.append(note);
      }
      key('开启下一次观察');
    } else {
      heading.textContent = '初生摇篮';
      register.textContent = stamp(view.runIndex+1);
      back.textContent = '返回归档';
      const picked = cores.find(c=>c.id===held);
      pages.innerHTML = '<h2>从静置柜取样</h2><div class="folio-tubes">'+cores.slice(shelf*pageSize,(shelf+1)*pageSize).map((c,k)=>{
        const seated = slots.includes(c.id);
        return '<button type="button" class="folio-tube-btn'+(seated?' is-seated':'')+(c.isMind?' is-mind':'')+'" draggable="true" data-core="'+esc(c.id)+'" aria-pressed="'+(held===c.id)+'">'+tube(c,k)+
        '<span>'+esc(c.name)+'</span><small>'+(seated?'已入槽':stamp(c.runIndex))+'</small></button>';
      }).join('')+'</div>'+
        (cores.length>pageSize ? '<div class="folio-pager"><button type="button" data-turn="-1" '+(!shelf?'disabled':'')+'>‹ 上一架</button><button type="button" data-turn="1" '+((shelf+1)*pageSize>=cores.length?'disabled':'')+'>下一架 ›</button></div>' : '')+
        '<h2>承晶槽</h2>'+cavities(slots,cores,true,Boolean(held))+'<p class="folio-note" aria-live="polite">'+
        (picked ? '将「'+esc(picked.name)+'」放入选定的槽位。' : cores.length ? '取一管，再点槽位放入。轻触已入槽的晶核可取回。' : '柜中尚无晶核。这一次，从空槽开始。')+'</p>';
      printCores(pages,cores,game);
      key('开始观察');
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
  function screenEnding(record) {
    if (L.Passage.busy()) return;
    closeSummaryDialog(); chapter='performance';
    if (!playEnding(record,game,null,()=>show('record'),'收起尾声')) show('record');
  }
  function place(i,id) {
    if (id && !game.get().cabinet.some(c=>c.id===id)) return;
    const previous=slots.indexOf(id);
    if (id && previous>=0) slots[previous]=slots[i];
    slots[i]=id; held=null;
    paint('[data-slot="'+i+'"]');
  }
  pages.addEventListener('click',e=>{
    const btn=e.target.closest('button'); if (!btn || btn.disabled) return;
    const d=btn.dataset;
    if (d.candidate) {
      chosen=chosen.includes(d.candidate)?chosen.filter(id=>id!==d.candidate):[...chosen,d.candidate];
      paint('[data-candidate="'+CSS.escape(d.candidate)+'"]');
    } else if (d.intent) { intent=d.intent; paint('[data-intent="'+CSS.escape(intent)+'"]'); }
    else if (d.core) { held=held===d.core?null:d.core; paint('[data-core="'+CSS.escape(d.core)+'"]'); }
    else if (d.slot!==undefined) place(Number(d.slot),held);
    else if (d.turn) { shelf+=Number(d.turn); paint('[data-core]'); }
  });
  pages.addEventListener('dragstart',e=>{
    const core=e.target.closest('[data-core]'); if(core) e.dataTransfer.setData('text/plain',core.dataset.core);
  });
  pages.addEventListener('dragover',e=>{ if(e.target.closest('[data-slot]')) e.preventDefault(); });
  pages.addEventListener('drop',e=>{
    const slot=e.target.closest('[data-slot]'); if(!slot) return;
    e.preventDefault(); const id=e.dataTransfer.getData('text/plain');
    if(id) place(Number(slot.dataset.slot),id);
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
      const view = game.update(s => endingOpening
        ? beginEndingScene(s, selection, createdAt, endingOpening(previewEnding(s, selection)))
        : seasonFlow ? beginEndingScene(s,selection,createdAt,localEndingOpening(previewEnding(s,selection)),{localEnding:true})
          : finalizeRun(s, selection, createdAt));
      const end = view.finale?.ending;
      if (end) screenEnding(end);
      else if (game.saveFailed) pages.querySelector('.folio-note').textContent='本机存储暂时无法写入。请检查存储空间后再次封存。';
    } else if (chapter==='record') show('cradle');
    else if (chapter==='cradle') {
      const birth=game.get().finale?.ending?.stage.stageId==='STILL_WATER';
      let next;
      if (game.hosted) {
        primary.disabled=true;
        try { await game.command('nextRun',{coreIds:slots.filter(Boolean)}); next=game.get(); }
        catch { const note=pages.querySelector('.folio-note'); if(note) note.textContent='暂未开启新一轮观测，请重试。'; return; }
        finally { primary.disabled=false; }
      } else next=game.update(s=>startNextRun(s,slots.filter(Boolean)));
      if (next.phase==='summary' && game.saveFailed) pages.querySelector('.folio-note').textContent='新一轮尚未写入。请检查本机存储空间后重试。';
      if (next.phase!=='summary') {L.Console.close(); if(birth) glimmer(); document.getElementById('mapEntry').focus({preventScroll:true});}
    }
  });
  back.addEventListener('click',()=>chapter==='cradle'?show('record'):screenEnding(game.get().finale.ending));
  dialog.addEventListener('cancel',e=>e.preventDefault());
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  function sync(v,prev,events) {
    if (v.phase!=='summary') {
      if (dialog.open) closeSummaryDialog();
      chapter=''; return;
    }
    const pending = hostedFlow ? game.chamber.pendingEnding : game.select(s => s.run.pendingEnding);
    if (pending) {
      intent=pending.choice.intent;
      chosen=pending.choice.nodeIds;
      if (hostedFlow && events?.some(e=>e.type==='replace')) queueMicrotask(resume);
      closeSummaryDialog(); chapter='pending'; return;
    }
    if (chapter === 'pending' && v.finale?.ending) { screenEnding(v.finale.ending); return; }
    if (prev?.phase==='summary' && chapter && chapter!=='pending') return;
    intent='none'; chosen=[]; slots=[null,null,null]; held=null; shelf=0;
    L.Console.close();
    show(v.finale.ending ? cradle ? 'cradle':'record' : 'seal');
  }
  function resume() {
    if (game.chamber.pendingEnding) return beginHostedEnding();
    return L.Theatre.begin();
  }
  game.onSessionReset(() => { chapter=''; });
  game.subscribe(sync); sync(game.get());
  return resume;
}
