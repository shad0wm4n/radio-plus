/* Radio+ TV 2.0. TV-only presentation on top of the original live Radio+ page.
 * Radio streams, Netlify metadata, favorites, and settings remain owned by the website.
 * DPAD navigates ONLY the high-level TV controls; no HTML range can capture focus. */
(function(){
 'use strict';
 if(window.RadioTvNav && window.RadioTvNav.version === '2.0')return;
 const $=id=>document.getElementById(id);
 const site=(selector)=>document.querySelector(selector);
 const parseFavs=()=>{try{const v=JSON.parse(localStorage.getItem('favs')||'[]');return Array.isArray(v)?v:[]}catch(e){return []}};
 const state={tab:null,focus:'list',index:0,stationIds:[],stations:[],lastSignature:'',lastArt:'',lastName:'',lastSong:'',lastStatus:'',lastPlaying:false,initialized:false};
 const clean=x=>(x||'').trim();
 const sourceTab=()=>site('.sidebar nav .nav.active')?.getAttribute('data-tab')||document.body.getAttribute('data-tab')||'all';
 const activeItems=()=>Array.from(document.querySelectorAll('#stationGrid .station[data-station-id]'));
 const stationRecords=()=>activeItems().map(el=>({
    id:el.getAttribute('data-station-id'),el,
    name:clean(el.querySelector('.station-title')?.textContent)||'Radijska postaja',
    desc:clean(el.querySelector('.station-desc')?.textContent),
    logo:el.querySelector('.art img')?.src||'',
    faved:el.classList.contains('has-fav'),
    playing:el.classList.contains('on')
 }));
 function validUrl(src){try{const u=new URL(src,document.baseURI);return /^https?:$/.test(u.protocol)?u.href:''}catch(e){return ''}}
 const safeText=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value};
 function el(tag,cl,txt){const n=document.createElement(tag);if(cl)n.className=cl;if(txt!==undefined)n.textContent=txt;return n}
 function build(){
  if($('rptv-root'))return;
  const style=el('style');style.id='rptv-css';style.textContent=`
    html,body{overflow:hidden!important}
    #rptv-root{position:fixed!important;inset:0!important;z-index:2147483640!important;
      font-family:system-ui,-apple-system,Roboto,Arial,sans-serif;color:#f9fbff;background:#0b1422;
      box-sizing:border-box;overflow:hidden;display:grid;grid-template-columns:minmax(330px,36%) 1fr;
      gap:clamp(20px,2.1vw,42px);padding:clamp(22px,3vw,54px);line-height:1.35;}
    #rptv-root *{box-sizing:border-box}
    #rptv-root .rptv-left{min-width:0;background:#142236;border:1px solid #2a3d54;
      border-radius:28px;padding:clamp(17px,2.25vw,38px);display:flex;flex-direction:column;
      align-items:center;min-height:0;gap:clamp(8px,1.3vh,16px)}
    #rptv-root .rptv-brand{align-self:flex-start;display:flex;align-items:center;gap:15px;
      font-size:clamp(19px,2.2vw,34px);font-weight:850;letter-spacing:-.03em}
    #rptv-root .rptv-brand-icon{width:44px;height:44px;border-radius:12px;background:#1f334a;
      display:grid;place-items:center;font-size:30px}
    #rptv-root .rptv-cover{width:min(90%,42vh,440px);aspect-ratio:1/1;border-radius:23px;
      background:#26364b;display:grid;place-items:center;overflow:hidden;position:relative;flex:0 1 auto;
      box-shadow:0 14px 36px #060e17a0}
    #rptv-root .rptv-cover>img{width:100%;height:100%;object-fit:cover;display:block}
    #rptv-root .rptv-cover-empty{font-size:clamp(65px,8vw,130px);color:#8095a8}
    #rptv-root .rptv-name{font-size:clamp(22px,2.1vw,33px);font-weight:850;
      text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
    #rptv-root .rptv-song{font-size:clamp(14px,1.55vw,24px);text-align:center;max-width:100%;
      min-height:2em;display:flex;flex-direction:column;justify-content:center;gap:3px}
    #rptv-root .rptv-song .rptv-artist{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #rptv-root .rptv-song .rptv-title{color:#bacbdd;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #rptv-root .rptv-status{font-size:clamp(12px,1.15vw,18px);font-weight:650;color:#d4aabc;
      text-align:center;min-height:1.6em}
    #rptv-root .rptv-control{display:flex;align-items:center;justify-content:center;gap:18px;
      min-width:150px;padding:12px 30px;border:2px solid #435b72;border-radius:999px;background:#22344b;
      font-weight:800;font-size:clamp(16px,1.55vw,24px)}
    #rptv-root .rptv-control .rptv-playicon{font-size:clamp(25px,2.5vw,40px)}
    #rptv-root .rptv-hint{margin-top:auto;color:#9eb0c4;font-size:clamp(12px,1.05vw,16px);text-align:center}
    #rptv-root .rptv-right{min-height:0;min-width:0;display:flex;flex-direction:column;gap:clamp(13px,1.8vh,25px)}
    #rptv-root .rptv-topline{display:flex;justify-content:space-between;align-items:center;gap:15px}
    #rptv-root .rptv-topline h1{font-size:clamp(24px,2.45vw,42px);margin:0;line-height:1.1}
    #rptv-root .rptv-count{font-size:clamp(12px,1.1vw,18px);color:#9cb1c8}
    #rptv-root .rptv-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    #rptv-root .rptv-tab{background:#1b2b40;color:#bacbdb;padding:clamp(10px,1.3vh,22px) 8px;
      text-align:center;border-radius:16px;border:2px solid #263d55;
      font-size:clamp(14px,1.2vw,20px);font-weight:750}
    #rptv-root .rptv-tab.active{background:#294763;color:white;border-color:#58758b}
    #rptv-root .rptv-tab.focused{outline:4px solid #f6f7fb;outline-offset:3px}
    #rptv-root .rptv-list{min-height:0;flex:1;display:grid;grid-template-rows:repeat(5,minmax(0,1fr));gap:clamp(10px,1.5vh,20px)}
    #rptv-root .rptv-station{display:flex;gap:clamp(14px,1.4vw,25px);align-items:center;
      min-height:0;min-width:0;padding:clamp(10px,1.1vh,18px) clamp(13px,1.6vw,27px);
      background:#1b2c41;border-radius:20px;border:2px solid #314459}
    #rptv-root .rptv-station.focused{border-color:#fff;box-shadow:0 0 0 4px #ffffff38;background:#2c445d}
    #rptv-root .rptv-station.playing{background:#253f53}
    #rptv-root .rptv-icon{height:clamp(44px,5.6vh,78px);width:clamp(44px,5.6vh,78px);
      background:#ecf0f3;border-radius:13px;overflow:hidden;display:grid;place-items:center;
      flex:none;font-size:24px;color:#21374e}
    #rptv-root .rptv-icon img{width:100%;height:100%;object-fit:contain}
    #rptv-root .rptv-label{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}
    #rptv-root .rptv-label strong{font-size:clamp(18px,1.7vw,29px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #rptv-root .rptv-label small{font-size:clamp(12px,1.15vw,19px);color:#b0c1d3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #rptv-root .rptv-indicator{font-size:clamp(21px,2vw,32px);width:46px;text-align:center;color:#d7e5ef}
    #rptv-root .rptv-footer{display:flex;justify-content:space-between;align-items:center;color:#9fb0c2;
      font-size:clamp(11px,1.05vw,17px);gap:15px}
    #rptv-root .rptv-player-focused{border-color:#fff!important;box-shadow:0 0 0 4px #ffffff38}
    @media(max-height:690px){#rptv-root{padding:16px;gap:16px}#rptv-root .rptv-left{padding:14px;gap:6px}
       #rptv-root .rptv-cover{width:min(82%,34vh,300px)}#rptv-root .rptv-brand-icon{width:30px;height:30px;font-size:18px}
       #rptv-root .rptv-hint{font-size:11px}#rptv-root .rptv-song{min-height:0}}
    @media(max-width:850px){#rptv-root{grid-template-columns:minmax(210px,39%) 1fr;gap:13px;padding:12px}
       #rptv-root .rptv-left{padding:12px}#rptv-root .rptv-icon{height:44px;width:44px}}
    `;
  document.head.append(style);
  const root=el('main');root.id='rptv-root';root.setAttribute('aria-label','Radio+ TV – poenostavljeni pogled');
  root.innerHTML=`<section class="rptv-left"><div class="rptv-brand"><span class="rptv-brand-icon">📻</span>Radio+ TV</div>
   <div class="rptv-cover" id="rptv-cover"><span class="rptv-cover-empty">♫</span></div>
   <div class="rptv-name" id="rptv-name">Izberi postajo</div>
   <div class="rptv-song" id="rptv-song"><span class="rptv-title">Poslušaj radijske postaje</span></div>
   <div class="rptv-status" id="rptv-status">Pripravljeno</div>
   <div class="rptv-control" id="rptv-player"><span class="rptv-playicon" id="rptv-playicon">▶</span><span id="rptv-playlabel">Predvajaj</span></div>
   <div class="rptv-hint">OK: predvajaj / pavza · Glasnost: tipki TV<br>Levo: predvajalnik · Desno: seznam</div></section>
   <section class="rptv-right"><div class="rptv-topline"><h1>Radijske postaje</h1><span id="rptv-count" class="rptv-count"></span></div>
   <nav class="rptv-tabs" id="rptv-tabs"><div class="rptv-tab" data-tvtab="fav">♥ Priljubljene</div>
   <div class="rptv-tab" data-tvtab="all">Vse postaje</div><div class="rptv-tab" data-tvtab="mine">Moje postaje</div></nav>
   <div class="rptv-list" id="rptv-list" aria-label="Seznam postaj"></div>
   <footer class="rptv-footer"><span id="rptv-page"></span><span>↑↓ postaja · OK poslušaj · MENU priljubljena</span></footer></section>`;
  document.body.append(root);
  // Prevent Android accessibility/focus from stepping through hundreds of web controls.
  root.querySelectorAll('*').forEach(n=>{if(n instanceof HTMLElement)n.tabIndex=-1});
 }
 function setTab(tab){
  const target=site('.sidebar nav [data-tab="'+tab+'"]');
  if(!target)return;
  state.tab=tab;state.index=0;state.stationIds=[];state.lastSignature='';
  try{localStorage.setItem('radio_tv_tab_20',tab)}catch(e){}
  target.click();setTimeout(refresh,120);
 }
 function redrawList(){
  const stations=state.stations;
  const list=$('rptv-list');if(!list)return;
  list.replaceChildren();
  const begin=Math.floor(state.index/5)*5;
  const batch=stations.slice(begin,begin+5);
  batch.forEach((s,i)=>{
   const card=el('div','rptv-station');card.dataset.tvId=s.id;
   if(s.playing)card.classList.add('playing');
   if(state.focus==='list'&&begin+i===state.index)card.classList.add('focused');
   const image=el('div','rptv-icon');if(validUrl(s.logo)){const im=new Image();im.alt='';im.src=s.logo;image.append(im)}else image.textContent='♫';
   const title=el('div','rptv-label');title.append(el('strong','',s.name),el('small','',s.desc||'Radio v živo'));
   const arrow=el('span','rptv-indicator',s.playing?'Ⅱ':'▶');
   card.append(image,title,arrow);list.append(card);
  });
  for(let i=batch.length;i<5;i++){const blank=el('div');blank.style.visibility='hidden';list.append(blank)}
  safeText($('rptv-page'),stations.length?((begin+1)+'–'+Math.min(begin+5,stations.length)+' / '+stations.length):'Ni najdenih postaj');
  safeText($('rptv-count'),stations.length+' postaj');
  document.querySelectorAll('#rptv-tabs .rptv-tab').forEach(x=>{
   x.classList.toggle('active',x.dataset.tvtab===state.tab);
   x.classList.toggle('focused',state.focus==='tabs'&&x.dataset.tvtab===state.tab)
  });
  $('rptv-player').classList.toggle('rptv-player-focused',state.focus==='player');
 }
 function refresh(){
  if(!$('rptv-root'))build();
  if(!state.tab){
   state.tab=sourceTab();
  }
  const actualTab=sourceTab();
  if(actualTab!==state.tab){state.tab=actualTab;state.index=0;state.lastSignature=''}
  const records=stationRecords();
  const ids=records.map(s=>s.id).join('|');
  const old=state.stationIds.join('|');
  state.stations=records;state.stationIds=records.map(s=>s.id);
  if(state.index>=records.length)state.index=Math.max(0,records.length-1);
  const sig=ids+'::'+records.map(s=>(s.playing?'1':'0')+(s.faved?'1':'0')).join('')+'::'+state.index+'::'+state.focus+'::'+state.tab;
  if(sig!==state.lastSignature||old!==ids){state.lastSignature=sig;redrawList()}
  const playerName=clean($('playerName')?.textContent)||'Izberi postajo';
  const artist=clean(site('#playerSong .song-artist370')?.textContent);
  const songTitle=clean(site('#playerSong .song-title370')?.textContent);
  const status=clean($('playerStatus')?.textContent)||'RADIO V ŽIVO';
  const playBtn=$('playerPlay');const playing=!!(playBtn&&playBtn.getAttribute('aria-label')==='Ustavi');
  const coverImg=site('#playerArt > .current-song-cover372')||site('#playerArt > img')||site('#playerArt img');
  const url=coverImg?validUrl(coverImg.currentSrc||coverImg.src):'';
  if(url!==state.lastArt){
   state.lastArt=url;
   const wrap=$('rptv-cover');wrap.replaceChildren();
   if(url){const img=new Image();img.alt='Naslovnica skladbe';img.onerror=()=>{if(state.lastArt===url){wrap.replaceChildren(el('span','rptv-cover-empty','♫'))}};img.src=url;wrap.append(img)}
   else wrap.append(el('span','rptv-cover-empty','♫'));
  }
  safeText($('rptv-name'),playerName);
  const songKey=artist+'|'+songTitle;
  if(songKey!==state.lastSong){state.lastSong=songKey;const song=$('rptv-song');song.replaceChildren();
   if(artist)song.append(el('span','rptv-artist',artist));
   song.append(el('span','rptv-title',songTitle||'Radio v živo'));
  }
  safeText($('rptv-status'),status);
  safeText($('rptv-playicon'),playing?'Ⅱ':'▶');
  safeText($('rptv-playlabel'),playing?'Pavza':'Predvajaj');
 }
 function move(dir){
  if(!state.initialized)return false;
  const len=state.stations.length;
  if(state.focus==='list'){
   if(dir==='up'){
    if(state.index>0)state.index--;
    else state.focus='tabs';
   }else if(dir==='down'&&state.index<len-1)state.index++;
   else if(dir==='left')state.focus='player';
  }else if(state.focus==='tabs'){
   const tabs=['fav','all','mine'];let i=tabs.indexOf(state.tab);
   if(dir==='left'&&i>0)setTab(tabs[i-1]);
   else if(dir==='right'&&i<tabs.length-1)setTab(tabs[i+1]);
   else if(dir==='down')state.focus='list';
   else if(dir==='up')state.focus='player';
  }else if(state.focus==='player'){
   if(dir==='right')state.focus='list';
   else if(dir==='down')state.focus='tabs';
  }
  state.lastSignature='';refresh();return true;
 }
 function select(){
  if(!state.initialized)return false;
  if(state.focus==='tabs'){setTab(state.tab);state.focus='list';return true}
  if(state.focus==='player'){if($('playerPlay')&&!$('playerPlay').disabled)$('playerPlay').click();return true}
  const rec=state.stations[state.index];if(!rec)return false;
  const control=rec.el.querySelector('.rightplay:not(.discovery-open)');
  if(control)control.click();else rec.el.querySelector('.station-title')?.click();
  setTimeout(refresh,250);return true;
 }
 function favorite(){
  if(state.focus!=='list')return false;
  const rec=state.stations[state.index];if(!rec)return false;
  const btn=rec.el.querySelector('.station-actions [aria-label*="priljubljen" i],.station-actions [title*="priljubljen" i]');
  if(btn){btn.click();setTimeout(refresh,250);return true}
  return false;
 }
 function back(){
  if(state.focus!=='list'){state.focus='list';state.lastSignature='';refresh();return true}
  return false;
 }
 function init(){
  if(state.initialized)return;
  build();state.initialized=true;
  let saved='all';try{saved=localStorage.getItem('radio_tv_tab_20')||'all'}catch(e){}
  if(!['fav','all','mine'].includes(saved))saved='all';
  let storedTab=null;try{storedTab=localStorage.getItem('radio_tv_tab_20')}catch(e){}
  if(!storedTab&&parseFavs().length)saved='fav';
  // For a fresh TV installation, show the full directory instead of an empty favorites tab.
  setTab(saved);
  setInterval(refresh,1400);refresh();
 }
 window.RadioTvNav={version:'2.0',init,move,select,favorite,back,home:()=>{state.focus='list';state.index=0;state.lastSignature='';refresh()}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,450),{once:true});
 else setTimeout(init,450);
})();
