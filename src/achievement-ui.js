import {CATEGORIES} from './achievement-catalog.js';
import {achievementRows,AchievementQueue} from './achievement-core.js';

const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,fn)=>{const e=el('button',text);e.type='button';e.onclick=fn;return e;};
const value=v=>Number.isInteger(v)?v.toLocaleString('ja-JP'):Math.floor(v*10)/10;
export function createAchievementUI({data,saveState,onOpen,onBack}) {
  const queue=new AchievementQueue(),toast=el('aside','','achievement-toast');toast.hidden=true;toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');toast.setAttribute('aria-atomic','true');document.body.append(toast);
  const dialog=el('dialog','','achievement-dialog');dialog.setAttribute('aria-labelledby','achievementTitle');document.body.append(dialog);
  let lastId=null,origin=null,category='',filter='all',query='';
  function close(){dialog.close();origin?.focus?.();}
  function back(){close();onBack?.();}
  dialog.addEventListener('cancel',e=>{e.preventDefault();back();});
  function render(){
    dialog.replaceChildren();const rows=achievementRows(data()),count=rows.filter(r=>r.unlocked).length;
    const header=el('header'),title=el('h2','旅の実績');title.id='achievementTitle';title.tabIndex=-1;
    const top=el('div','','achievement-heading');top.append(el('p','KUDOU / JOURNEY ARCHIVE','achievement-kicker'),button('手帳へ戻る',back));
    header.append(top,title,el('p',`${count} / 100 解除済み`,'achievement-count'));
    const overall=el('progress');overall.max=100;overall.value=count;overall.setAttribute('aria-label','全実績の解除数');header.append(overall);
    header.append(el('p','日常の一歩から、狙って決める連続技まで。F：グラップル · E長押し：形態選択 · Q：未割当','achievement-intro'));
    const status=saveState();header.append(el('p',status.saved?'この端末に保存済み':`未保存の進捗があります。${status.message} 手帳から保存を再試行できます。`,status.saved?'achievement-save':'achievement-warning'));
    const controls=el('div','','achievement-filters');
    const search=el('input');search.type='search';search.placeholder='実績名・条件で検索';search.value=query;search.setAttribute('aria-label','実績名・条件で検索');
    const categories=el('select');categories.setAttribute('aria-label','実績カテゴリ');for(const name of ['',...CATEGORIES]){const o=el('option',name||'すべてのカテゴリ');o.value=name;categories.append(o);}categories.value=category;
    const states=el('select');states.setAttribute('aria-label','解除状態');for(const [id,text]of [['all','すべての状態'],['locked','未解除'],['unlocked','解除済み']]){const o=el('option',text);o.value=id;states.append(o);}states.value=filter;
    controls.append(search,categories,states);header.append(controls);dialog.append(header);
    const result=el('p','','achievement-results');result.setAttribute('role','status');const list=el('ol','','achievement-list');dialog.append(result,list);
    function populate(){
      list.replaceChildren();const selected=rows.filter(r=>(!category||r.category===category)&&(filter==='all'||r.unlocked===(filter==='unlocked'))&&(!query||(r.name+' '+r.description).includes(query)));
      result.textContent=`${selected.length}件を表示`;
      for(const row of selected){
        const item=el('li','',row.unlocked?'achievement-row unlocked':'achievement-row');item.dataset.achievementId=row.id;
        const icon=el('span',row.unlocked?'✓':'◇','achievement-mark');icon.setAttribute('aria-hidden','true');
        const body=el('div'),meta=el('p',`${row.category} · ${row.difficulty}`,'achievement-meta');
        const heading=el('h3',row.name);heading.append(el('span',row.unlocked?'解除済み':'未解除','achievement-state'));
        body.append(meta,heading,el('p',row.description));
        const meter=el('progress');meter.max=row.target;meter.value=row.progress;meter.setAttribute('aria-label',row.name+'の進捗');body.append(meter);
        body.append(el('p',`${value(row.progress)} / ${value(row.target)} ${row.unit}${row.unlocked?' · 達成値 '+value(row.value)+' '+row.unit:''}${row.migrated?' · 以前の記録から引継ぎ':row.at?' · '+new Date(row.at).toLocaleDateString('ja-JP',{timeZone:'Asia/Tokyo'}):''}`,'achievement-progress'));
        item.append(icon,body);list.append(item);
      }
      if(!selected.length)list.append(el('li','該当する実績がありません。検索や絞り込みを変更してください。','achievement-empty'));
    }
    search.oninput=()=>{query=search.value.trim();populate();};categories.onchange=()=>{category=categories.value;populate();};states.onchange=()=>{filter=states.value;populate();};populate();
    if(data().achievementState?.legacyNames.length)dialog.append(el('p','旧版の追加記録：'+data().achievementState.legacyNames.join('・')));
    return title;
  }
  return {
    open(){origin=document.activeElement;onOpen?.();const title=render();if(!dialog.open)dialog.showModal();title.focus();dialog.scrollTop=0;},close,isOpen:()=>dialog.open,
    enqueue(rows,{saved=true}={}){queue.enqueue(rows.map(row=>({...row,saved})));},
    tick(dt,{visible=true}={}){if(!visible){toast.hidden=true;return;}const row=queue.tick(dt);toast.hidden=!row;if(row&&row.id!==lastId){lastId=row.id;toast.replaceChildren(el('span',row.saved?'実績解除':'実績解除 · 未保存','achievement-toast-label'),el('strong',row.name),el('span',row.category+' · '+row.difficulty));}},
    snapshot:()=>({unlocked:achievementRows(data()).filter(r=>r.unlocked).length,total:100,pending:queue.items.length,current:queue.current?.id||null,open:dialog.open}),
    dispose(){toast.remove();dialog.remove();},
  };
}
