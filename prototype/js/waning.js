import {esc} from './ending-exhibit.js';

export function tideStatus(view,t) {
  if (!t) return '';
  if (view.pending===t.id) return '本场结束后生效';
  if (t.guarded) return '已护持 · 本潮安全';
  if (t.frozen) return view.canAct ? view.slice===42 ? '最后唤醒机会' : '已霜封 · 本季可唤醒' : '已霜封';
  if (!view.canAct && view.slice===42) return '终潮已过';
  if (t.risk<=1) return view.slice===42 || (!view.canAct && view.slice===41) ? '终潮将熄' : t.willFade ? '本潮将熄' : '结霜预警';
  return t.risk===2 ? '将受潮' : '本潮安稳';
}

export function tideTip(view,t) {
  if (t.frozen) return view.canAct
    ? '错过这次，'+t.name+'会在'+(view.slice===42?'终潮':'本潮')+'消散。'
    : '下一季可唤醒，逾期会随潮水消散。';
  if (t.knot) return t.anchored ? '续护只保本潮。直面时，可以挽留或解锚放生。' : '带去水边，陪她一起面对。';
  if (t.guarded) return '这颗星已经护住了。';
  if (!view.canAct) return view.slice===42?'终潮已过。':'换季后可以重新选择。';
  if (t.anchored) return view.guardUsed?'本季已续护过一次。':'不占用本季相处的时间。';
  return '带去水边，完成本场后立锚。';
}

export function tideTray(view, selected, items, room) {
  const available=['pool','wetdeck','office'].includes(room);
  const anchors=view.targets.filter(t=>t.anchored);
  const possible=view.targets.filter(t=>!t.anchored || t.knot);
  const button=(t,guard)=>{
    const on=!guard && selected?.id===t.id;
    const label=guard ? t.guarded?'已护住':view.guardUsed?'已用完':t.frozen?'唤醒':'续护' : t.knot?'直面':on?'已选':'携念';
    const detail=t.knot && guard ? '已立锚 · 心结未解' : tideStatus(view,t);
    return '<button type="button" class="tide-line" data-'+(guard?'guard':'thought')+'="'+esc(t.id)+'"'+
      (guard ? view.guardUsed?' disabled':'' : ' aria-pressed="'+on+'"')+'>'+
      '<span><b>'+esc(t.name)+'</b><small>'+esc(detail)+'</small></span>'+
      '<span class="tide-values">盾 '+t.shield+' · 附 '+t.attached+'</span><em>'+label+'</em></button>';
  };
  const relics=view.items.map(i=>{
    const item=items.find(m=>m.id===i.itemId);
    const target=view.targets.find(t=>t.id===i.nodeId);
    return '<button class="tide-line" data-relic-id="'+esc(i.itemId)+'" type="button"'+
      (target?' aria-pressed="'+(window.Lutie.Rooms.selectedItem()===i.itemId)+'"':' disabled')+'>'+
      '<span><b>'+esc(item?.name)+'</b><small>'+esc(i.reason || (i.indirect?'顺延至 ':'牵挂 · ')+target.name)+'</small></span>'+
      (target?'<em>'+(target.knot?'直面':'携物')+'</em>':'')+'</button>';
  });
  return '<div class="tide-tray">'+
    '<div class="tide-head">已立锚<span>场外续护　'+(view.guardUsed?'0':'1')+' / 1</span></div>'+
    (anchors.length?'<div class="tide-list tide-list--guard">'+anchors.map(t=>button(t,true)).join('')+'</div>':
      '<p>携念相处一次，往后可在这里续护。</p>')+
    (available?'<div class="tide-head">带去水边<span>任选其一</span></div>'+
      '<div class="tide-list">'+possible.map(t=>button(t,false)).join('')+relics.join('')+'</div>':
      '<p>前往主水池、浅水台或开放的观察室携念。</p>')+'</div>';
}

