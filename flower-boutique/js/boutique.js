/* Boutique workspace: menus, planting, selecting/dragging stems, adjust panel, vases, ribbons, finish */
(function(){
'use strict';
const SFB=window.SFB, AS=SFB.Assets, R=SFB.Render, A=SFB.Audio;
const $=id=>document.getElementById(id);
const B=SFB.Boutique={};
const CATS=[['roses','Roses'],['peonies','Peonies'],['statement','Statement Flowers'],['fillers','Fillers'],['greenery','Greenery']];
const RANK={green:0,trailing:1,spike:2,filler:3,spray:4,bloom:5};
const vase=()=>AS.vases[SFB.state.vaseId];
B.reservedCorner=(x,y)=>{ const u=(SFB.view&&SFB.view.u)||1, bb=document.getElementById('backBtn').getBoundingClientRect(); return x<Math.max(170*u,bb.right+16*u) && y<Math.max((SFB.view?SFB.view.barH:74)+40*u,bb.bottom+16*u); };

SFB.toast=function(msg,ms){ const t=$('toast'); t.textContent=msg; t.hidden=false; clearTimeout(t._h); t._h=setTimeout(()=>t.hidden=true,ms||2600); };

/* ---------- menus ---------- */
B.init=function(){
  $('matFlowers').src=AS.src('assets/flowers/f03.webp');
  document.querySelectorAll('.mat-btn').forEach(b=>b.addEventListener('click',()=>{ A.tap(); B.setMaterial(b.dataset.mat); }));
  const tabs=$('catTabs');
  CATS.forEach(([id,label])=>{ const b=document.createElement('button'); b.className='cat-tab'; b.dataset.cat=id; b.textContent=label; b.addEventListener('click',()=>{ A.tap(); SFB.ui.flowerCat=id; B.renderFlowers(); SFB.scheduleSave(); }); tabs.appendChild(b); });
  B.renderFlowers(); B.renderVases(); B.renderRibbons();
  $('decorateBtn').addEventListener('click',()=>{ A.tap(); SFB.Studio.open(); });
  $('removeRibbon').addEventListener('click',()=>{ if(!SFB.state.ribbon) return; SFB.state.ribbon=null; A.remove(); SFB.History.commit('ribbon'); });
  $('finishBtn').addEventListener('click',()=>B.finish());
  $('adjustBtn').addEventListener('click',()=>B.toggleAdjust());
  $('adjDone').addEventListener('click',()=>{ A.tap(); B.closeAdjust(); });
  bindAdjust();
  $('keepBtn').addEventListener('click',()=>{ A.tap(); B.leaveFinish(); });
  $('savePicBtn').addEventListener('click',()=>B.savePicture());
  $('picClose').addEventListener('click',()=>{ $('picModal').hidden=true; });
  B.bindCanvas(); B.bindThumbDrag();
  SFB.on('state',()=>{ B.refresh(); });
  B.setMaterial(SFB.ui.material||'flowers');
};
B.setMaterial=function(m){
  SFB.ui.material=m; SFB.ui.adjustOpen=false;
  document.querySelectorAll('.mat-btn').forEach(b=>b.classList.toggle('selected',b.dataset.mat===m));
  B.showPage(m); SFB.scheduleSave(); SFB.requestRender();
};
B.showPage=function(p){ document.querySelectorAll('.opt-page').forEach(e=>e.classList.toggle('active',e.dataset.page===p)); if(p!=='flowers') B.hideCue(); $('adjustBtn').classList.toggle('selected',p==='adjust'); };
B.renderFlowers=function(){
  document.querySelectorAll('.cat-tab').forEach(t=>t.classList.toggle('selected',t.dataset.cat===SFB.ui.flowerCat));
  const g=$('flowerGrid'); g.innerHTML=''; g.scrollTop=0;
  AS.flowers.filter(f=>f.cat===SFB.ui.flowerCat).forEach(f=>{
    const b=document.createElement('button'); b.className='thumb flower-thumb'; b.dataset.fid=f.id; b.setAttribute('aria-label',f.name);
    const im=document.createElement('img'); im.src=AS.src(f.file); im.alt=''; im.draggable=false;
    const s=document.createElement('span'); s.textContent=f.name; b.append(im,s); g.appendChild(b);
  });
};
B.vaseThumbSrc=function(id){
  const d=SFB.state.deco[id]; if(d&&d.items&&d.items.length){ if(!B._thumbCache) B._thumbCache={}; const key=d.items.length+':'+JSON.stringify(d.items[d.items.length-1]).length; const c=B._thumbCache[id]; if(c&&c.key===key) return c.url; const url=R.vaseComposite(id).toDataURL('image/png'); B._thumbCache[id]={key,url}; return url; }
  return AS.src(AS.vases[id].file);
};
B.renderVases=function(){
  const g=$('vaseGrid'); g.innerHTML='';
  AS.vases.forEach(v=>{
    const b=document.createElement('button'); b.className='thumb vase-thumb'; b.dataset.vid=v.id; b.setAttribute('aria-label',v.name+' vase');
    const im=document.createElement('img'); im.src=B.vaseThumbSrc(v.id); im.alt=''; im.draggable=false;
    const s=document.createElement('span'); s.textContent=v.name; const ck=document.createElement('i'); ck.className='check'; ck.textContent='✓';
    b.append(im,s,ck); b.addEventListener('click',()=>B.chooseVase(v.id)); g.appendChild(b);
  });
  B.refreshVaseSel();
};
B.refreshVaseSel=function(){ document.querySelectorAll('.vase-thumb').forEach(b=>{ const id=+b.dataset.vid; b.classList.toggle('selected',id===SFB.state.vaseId); const im=b.querySelector('img'); const src=B.vaseThumbSrc(id); if(im.src!==src) im.src=src; }); $('matVase').src=B.vaseThumbSrc(SFB.state.vaseId); };
B.renderRibbons=function(){
  const g=$('ribbonGrid'); g.innerHTML='';
  AS.bows.forEach(bw=>{
    const b=document.createElement('button'); b.className='thumb ribbon-thumb'; b.dataset.rid=bw.id; b.setAttribute('aria-label',bw.name+' ribbon');
    const im=document.createElement('img'); im.src=AS.src(bw.file); im.alt=''; im.draggable=false;
    const s=document.createElement('span'); s.textContent=bw.name; const ck=document.createElement('i'); ck.className='check'; ck.textContent='✓';
    b.append(im,s,ck); b.addEventListener('click',()=>B.chooseRibbon(bw.id)); g.appendChild(b);
  });
  B.refreshRibbonSel();
};
B.refreshRibbonSel=function(){ document.querySelectorAll('.ribbon-thumb').forEach(b=>b.classList.toggle('selected',b.dataset.rid===SFB.state.ribbon)); $('matRibbon').src=AS.src(AS.bowById[SFB.state.ribbon||'blush-satin'].file); };
B.refresh=function(){ B.refreshVaseSel(); B.refreshRibbonSel(); B.updateAdjust(); SFB.updateUndo(); SFB.requestRender(); };

/* ---------- vases & ribbons ---------- */
B.chooseVase=function(id){
  const st=SFB.state; if(st.vaseId===id){ A.ceramic(); return; }
  const oldV=vase(), newV=AS.vases[id];
  st.stems.forEach(s=>{ const gx=SFB.toGlobal(oldV,s.area,s.u); const r=SFB.fromGlobal(newV,gx); s.area=r[0]; s.u=r[1]; });
  st.vaseId=id; A.ceramic(); SFB.History.commit('vase');
  const L=SFB.view.L; R.burst(SFB.STAGE.CX,SFB.STAGE.BASE-newV.body[3]*SFB.KV*0.5,10,120);
};
B.chooseRibbon=function(id){
  SFB.state.ribbon=id; A.ribbon(); SFB.History.commit('ribbon');
  const v=vase(), o=R.vaseOrigin(v); R.burst(o[0]+v.bow.x*SFB.KV,o[1]+v.bow.y*SFB.KV,14,140);
};

/* ---------- planting ---------- */
function rank(f){ return RANK[f.kind]||5; }
function insertStem(stem){
  const st=SFB.state, f=AS.flowerById[stem.f]; const r=rank(f);
  let idx=st.stems.length;
  for(let i=st.stems.length-1;i>=0;i--){ const q=AS.flowerById[st.stems[i].f]; if(rank(q)<=r){ idx=i+1; break; } if(i===0) idx=0; }
  st.stems.splice(idx,0,stem);
}
B.autoStem=function(fid){
  const st=SFB.state, v=vase(), f=AS.flowerById[fid]; const n=st.stems.length;
  const seq=[0,-0.55,0.55,-0.28,0.3,-0.8,0.78,0.12,-0.14,-0.66,0.64,0.42,-0.42,0.9,-0.9,0.2,-0.22];
  let gx = n<seq.length ? seq[n]+SFB.rand(-0.07,0.07) : SFB.rand(-0.92,0.92);
  let area,u;
  if(v.areas.length>1){
    const counts=v.areas.map((a,i)=>st.stems.filter(s=>s.area===i).length);
    const order=v.areas.map((a,i)=>i).sort((a,b)=>counts[a]-counts[b]||((a+n)%v.areas.length)-((b+n)%v.areas.length));
    area=order[0]; u=SFB.rand(-0.5,0.5); gx=SFB.toGlobal(v,area,u);
  } else { const r=SFB.fromGlobal(v,gx); area=r[0]; u=r[1]; }
  const wide = v.areas.length===1 && (v.areas[0].maxx-v.areas[0].minx)>70;
  let tilt=gx*(wide?24:40)+SFB.rand(-5,5), h, w=SFB.rand(-0.6,0.5);
  const fall=1-0.5*Math.abs(gx);
  switch(f.kind){
    case 'spray': h=105*fall+SFB.rand(-5,20); break;
    case 'spike': h=135*fall+SFB.rand(0,30); tilt*=0.8; break;
    case 'filler': h=62*fall+SFB.rand(-8,20); tilt*=1.25; break;
    case 'green': h=18+SFB.rand(0,34); tilt=gx*(wide?48:62)+(gx>=0?10:-10); break;
    case 'trailing': { const side=(st.stems.filter(s=>AS.flowerById[s.f].kind==='trailing').length%2)?1:-1; if(v.areas.length===1){ const r=SFB.fromGlobal(v,side*0.85); area=r[0]; u=r[1]; } else { area=side<0?0:v.areas.length-1; u=side*0.6; } h=SFB.rand(34,52); tilt=side*(64+SFB.rand(0,8)); w=SFB.rand(0.1,0.6); break; }
    default: h=(n<2?72:58)*fall+SFB.rand(-12,12)-(n>8?10:0);
  }
  return { id:SFB.uid(), f:fid, area, u, v:w, h:SFB.clamp(h,0,320), tilt:SFB.clamp(tilt,-70,70), shimmer:false, flip:Math.random()<0.5 };
};
B.plant=function(fid,dropStage){
  const st=SFB.state; let stem;
  if(dropStage) stem=B.stemForDrop(fid,dropStage); else stem=B.autoStem(fid);
  insertStem(stem); SFB.ui.selected=null;
  st.seenIntro=true; B.hideCue();
  A.rustle(); SFB.History.commit('plant');
  const hp=R.headPoint(stem,vase()); R.burst(hp[0],hp[1],8,90);
  return stem;
};
function headOffset(f,fs){ return (f.anchor[1]-f.head[1])*fs; }
B.stemForDrop=function(fid,p){
  const v=vase(), f=AS.flowerById[fid], o=R.vaseOrigin(v), K=SFB.KV;
  const nx=(p[0]-o[0])/K, ny=(p[1]-o[1])/K;
  const area=SFB.nearestArea(v,nx,Math.max(ny,v.areas[0].cy));
  const loc=SFB.areaLocal(v,area,nx,v.areas[area].cy);
  const stem={ id:SFB.uid(), f:fid, area, u:loc[0], v:SFB.rand(-0.3,0.4), h:0, tilt:0, shimmer:false, flip:Math.random()<0.5 };
  aimStem(stem,p); return stem;
};
// set tilt & height so the bloom centre lands near stage point p
function aimStem(stem,p){
  const v=vase(), g=R.stemGeom(stem,v); const dx=p[0]-g.P[0], dy=g.P[1]-p[1];
  const ho=headOffset(g.f,g.fs);
  let tilt=Math.atan2(dx,Math.max(dy,1))*180/Math.PI; tilt=SFB.clamp(tilt,-70,70);
  const dist=Math.hypot(dx,Math.max(dy,0));
  stem.tilt=tilt; stem.h=SFB.clamp(dist-ho,0,320);
}

/* ---------- canvas interaction (select / drag stems) ---------- */
B.hitTest=function(sx,sy){
  const st=SFB.state, v=vase();
  const order=st.stems.slice().reverse();
  const trailing=order.filter(s=>AS.flowerById[s.f].kind==='trailing');
  for(const s of trailing.concat(order.filter(s=>!trailing.includes(s)))){ if(R.hitStem(s,v,sx,sy,6)) return s; }
  return null;
};
B.bindCanvas=function(){
  const cv=$('scene'); let drag=null;
  cv.addEventListener('pointerdown',e=>{
    A.init();
    if(SFB.ui.screen!=='boutique' || !e.isPrimary) return;
    if(B.reservedCorner(e.clientX,e.clientY)) return;
    const L=SFB.view.L, p=R.toStage(L,e.clientX,e.clientY);
    const s=B.hitTest(p[0],p[1]);
    if(!s){ if(SFB.ui.selected){ SFB.ui.selected=null; B.updateAdjust(); SFB.requestRender(); } return; }
    e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(_){}
    if(SFB.ui.selected!==s.id){ SFB.ui.selected=s.id; A.tap(); }
    B.updateAdjust(); SFB.requestRender();
    const v=vase(), g=R.stemGeom(s,v); const hp=R.headPoint(s,v);
    drag={id:e.pointerId, stem:s, sx:e.clientX, sy:e.clientY, p0:p, P0:g.P.slice(), H0:hp, grab:[p[0]-hp[0],p[1]-hp[1]], moved:false, area0:s.area};
  });
  cv.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id) return;
    if(!drag.moved && Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<7) return;
    drag.moved=true;
    const L=SFB.view.L, p=R.toStage(L,e.clientX,e.clientY), s=drag.stem, v=vase(), o=R.vaseOrigin(v), K=SFB.KV;
    const dx=p[0]-drag.p0[0];
    // slide the insertion point across the foam, then aim the bloom at the finger
    const nx=(drag.P0[0]+dx-o[0])/K, ny=(drag.P0[1]-o[1])/K;
    let area=SFB.nearestArea(v,nx,ny); if(v.areas.length===1) area=0;
    const loc=SFB.areaLocal(v,area,nx,0); s.area=area; s.u=loc[0];
    aimStem(s,[p[0]-drag.grab[0],p[1]-drag.grab[1]]);
    SFB.requestRender(); B.updateAdjust(true);
  });
  const end=e=>{ if(!drag||e.pointerId!==drag.id) return; if(drag.moved){ A.rustle(); SFB.History.commit('move'); } drag=null; };
  cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);
};

/* ---------- drag from picker ---------- */
B.bindThumbDrag=function(){
  const grid=$('flowerGrid'), ghost=$('dragGhost'), gimg=ghost.querySelector('img');
  let d=null;
  grid.addEventListener('pointerdown',e=>{
    A.init();
    const t=e.target.closest('.flower-thumb'); if(!t||!e.isPrimary) return;
    d={id:e.pointerId, fid:t.dataset.fid, el:t, sx:e.clientX, sy:e.clientY, t0:performance.now(), dragging:false, type:e.pointerType, cancelled:false};
    clearTimeout(B._lp); B._lp=setTimeout(()=>{ if(d&&!d.dragging&&!d.cancelled) startDrag(d.sx,d.sy); },320);
  });
  function startDrag(x,y){ if(!d) return; d.dragging=true; try{ grid.setPointerCapture(d.id); }catch(_){} gimg.src=AS.src(AS.flowerById[d.fid].file); ghost.hidden=false; moveGhost(x,y); A.tap(); B.hideCue(); }
  function moveGhost(x,y){ ghost.style.transform=`translate(${x}px,${y}px)`; }
  grid.addEventListener('pointermove',e=>{
    if(!d||e.pointerId!==d.id) return;
    const dx=e.clientX-d.sx, dy=e.clientY-d.sy;
    if(!d.dragging){
      const dist=Math.hypot(dx,dy);
      if(d.type==='mouse' ? dist>8 : (Math.abs(dx)>10 && Math.abs(dx)>Math.abs(dy)*0.9)) startDrag(e.clientX,e.clientY);
      else if(dist>10){ d.cancelled=true; clearTimeout(B._lp); }
      if(!d.dragging) return;
    }
    e.preventDefault(); moveGhost(e.clientX,e.clientY);
  });
  // stop iOS from scrolling the list while a flower is being dragged
  grid.addEventListener('touchmove',e=>{ if(d&&d.dragging) e.preventDefault(); },{passive:false});
  const up=e=>{
    if(!d||e.pointerId!==d.id) return; clearTimeout(B._lp);
    const dd=d; d=null;
    if(dd.dragging){
      ghost.hidden=true;
      const el=document.elementFromPoint(e.clientX,e.clientY);
      if(e.type==='pointerup' && el===$('scene') && !B.reservedCorner(e.clientX,e.clientY)){
        B.plant(dd.fid,R.toStage(SFB.view.L,e.clientX,e.clientY));
      }
      return;
    }
    if(e.type==='pointerup' && !dd.cancelled && Math.hypot(e.clientX-dd.sx,e.clientY-dd.sy)<12){ A.tap(); B.plant(dd.fid); }
  };
  grid.addEventListener('pointerup',up); grid.addEventListener('pointercancel',up);
  grid.addEventListener('click',e=>{ e.preventDefault(); if(e.detail===0){ const t=e.target.closest('.flower-thumb'); if(t){ A.tap(); B.plant(t.dataset.fid); } } });
  grid.addEventListener('contextmenu',e=>e.preventDefault());
};

/* ---------- adjust stem ---------- */
B.selectedStem=()=>SFB.state.stems.find(s=>s.id===SFB.ui.selected)||null;
B.toggleAdjust=function(){
  A.tap();
  if(SFB.ui.adjustOpen){ B.closeAdjust(); return; }
  if(!SFB.state.stems.length){ SFB.toast('Plant a flower first, then tap it to adjust it.'); return; }
  if(!B.selectedStem()) SFB.ui.selected=SFB.state.stems[SFB.state.stems.length-1].id;
  SFB.ui.adjustOpen=true; B.showPage('adjust'); B.updateAdjust(); SFB.requestRender();
};
B.closeAdjust=function(){ SFB.ui.adjustOpen=false; B.showPage(SFB.ui.material); };
B.updateAdjust=function(live){
  const s=B.selectedStem(); const body=document.querySelector('.adjust-body');
  $('adjustBtn').classList.toggle('inactive',!s);
  if(!SFB.ui.adjustOpen) return;
  body.classList.toggle('disabled',!s);
  body.querySelectorAll('input,button').forEach(el=>el.disabled=!s);
  if(!s){ $('adjName').textContent='Tap a flower in the vase'; return; }
  $('adjName').textContent=AS.flowerById[s.f].name;
  if(document.activeElement!==$('adjHeight')||live) $('adjHeight').value=Math.round(s.h);
  if(document.activeElement!==$('adjTilt')||live) $('adjTilt').value=Math.round(s.tilt);
  const t=$('shimmerToggle'); t.setAttribute('aria-checked',s.shimmer?'true':'false');
  const i=SFB.state.stems.indexOf(s); $('layerBack').disabled=i<=0; $('layerFront').disabled=i>=SFB.state.stems.length-1;
};
function bindAdjust(){
  const h=$('adjHeight'), t=$('adjTilt');
  h.addEventListener('input',()=>{ const s=B.selectedStem(); if(!s) return; s.h=+h.value; SFB.requestRender(); });
  t.addEventListener('input',()=>{ const s=B.selectedStem(); if(!s) return; s.tilt=+t.value; SFB.requestRender(); });
  h.addEventListener('change',()=>{ if(B.selectedStem()){ A.tap(); SFB.History.commit('height'); } });
  t.addEventListener('change',()=>{ if(B.selectedStem()){ A.tap(); SFB.History.commit('tilt'); } });
  const move=d=>{ const s=B.selectedStem(); if(!s) return; const v=vase();
    let gx=SFB.toGlobal(v,s.area,s.u)+d*0.18; gx=SFB.clamp(gx,-1,1);
    if(v.areas.length>1){ const r=SFB.fromGlobal(v,gx); s.area=r[0]; s.u=r[1]; } else s.u=SFB.clamp(s.u+d*0.22,-1,1);
    A.tap(); SFB.History.commit('position'); };
  $('posLeft').addEventListener('click',()=>move(-1)); $('posRight').addEventListener('click',()=>move(1));
  const layer=d=>{ const st=SFB.state, s=B.selectedStem(); if(!s) return; const i=st.stems.indexOf(s), j=i+d; if(j<0||j>=st.stems.length) return; st.stems.splice(i,1); st.stems.splice(j,0,s); A.tap(); SFB.History.commit('layer'); };
  $('layerBack').addEventListener('click',()=>layer(-1)); $('layerFront').addEventListener('click',()=>layer(1));
  $('shimmerToggle').addEventListener('click',()=>{ const s=B.selectedStem(); if(!s) return; s.shimmer=!s.shimmer; if(s.shimmer) A.sparkle(); else A.tap(); SFB.History.commit('shimmer'); });
  $('removeStem').addEventListener('click',()=>B.deleteSelected());
}

// delete ONLY the selected stem (never falls back to the newest one)
B.deleteSelected=function(){
  const st=SFB.state, s=B.selectedStem(); if(SFB.ui.screen!=='boutique' || !s) return false;
  const hp=R.headPoint(s,vase()); st.stems.splice(st.stems.indexOf(s),1); SFB.ui.selected=null;
  A.poof(); R.burst(hp[0],hp[1],14,110); SFB.History.commit('delete');
  B.updateAdjust(); SFB.updateDelete(); SFB.saveNow&&SFB.saveNow(); SFB.requestRender(); return true;
};

/* ---------- first-run cue ---------- */
B.showCue=function(){
  const c=$('cue'); c.textContent='Tap a flower to plant it.'; c.hidden=false;
  requestAnimationFrame(()=>{ const first=document.querySelector('.flower-thumb'); const pr=$('options').getBoundingClientRect(); const r=first?first.getBoundingClientRect():pr; c.style.left=(pr.left-c.offsetWidth-22)+'px'; c.style.top=(r.top+r.height/2-c.offsetHeight/2)+'px'; });
};
B.hideCue=function(){ $('cue').hidden=true; };

/* ---------- finish ---------- */
B.finish=function(){
  A.init(); SFB.ui.selected=null; SFB.ui.adjustOpen=false; B.showPage(SFB.ui.material);
  SFB.saveNow();
  SFB.setScreen('finish');
  A.musicBox(); setTimeout(()=>A.sparkle(),250);
  const L=SFB.view.L; const bb=R.bouquetBounds();
  if(!SFB.reducedMotion){ for(let i=0;i<5;i++) setTimeout(()=>R.burst(SFB.lerp(bb[0],bb[2],Math.random()),SFB.lerp(bb[1],bb[1]+(bb[3]-bb[1])*0.6,Math.random()),12,160,['rgba(255,236,170,0.9)','rgba(255,200,210,0.9)','rgba(255,255,255,0.9)']),i*160); }
  else R.burst((bb[0]+bb[2])/2,(bb[1]+bb[3])/2,1,0);
  // prepare the picture now so "Save picture" can share instantly on iPad
  setTimeout(()=>{ B._exportCanvas=R.renderExport(1600,1200); B._exportBlob=null; B._exportCanvas.toBlob(b=>{ B._exportBlob=b; },'image/png'); },60);
};
B.leaveFinish=function(){ SFB.setScreen('boutique'); };
B.savePicture=async function(){
  A.tap();
  const c=B._exportCanvas||R.renderExport(1600,1200); B._exportCanvas=c;
  const url=c.toDataURL('image/png');
  $('picPreview').src=url; $('picDownload').href=url;
  const blob=B._exportBlob;
  const touch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
  if(touch && blob && navigator.canShare){
    try{ const file=new File([blob],'mermaid-bouquet.png',{type:'image/png'}); if(navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:'My Shimmering Bouquet'}); $('picMsg').textContent='Your bouquet picture is ready.'; $('picModal').hidden=false; return; } }catch(err){ /* fall through to preview */ }
  }
  if(!touch){ const a=document.createElement('a'); a.href=url; a.download='mermaid-bouquet.png'; document.body.appendChild(a); a.click(); a.remove(); $('picMsg').textContent='Saved "mermaid-bouquet.png" to your Downloads folder.'; }
  else $('picMsg').textContent='Press and hold the picture, then choose "Save to Photos".';
  $('picModal').hidden=false;
};
})();
