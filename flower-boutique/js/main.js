/* Boot, layout, render loop, screen switching, top bar */
(function(){
'use strict';
const SFB=window.SFB, AS=SFB.Assets, R=SFB.Render, A=SFB.Audio;
const $=id=>document.getElementById(id);
const app=$('app'), cv=$('scene'), ctx=cv.getContext('2d');
SFB.view={W:0,H:0,dpr:1,barH:74,L:null};
let dirty=true, last=performance.now();
SFB.requestRender=()=>{ dirty=true; };

function resize(){
  const V=SFB.view; V.W=window.innerWidth; V.H=window.innerHeight; V.dpr=Math.max(1,Math.min(window.devicePixelRatio||1,2,3840/V.W)); V.u=Math.max(1,Math.min(V.W/1440,V.H/810));
  cv.width=Math.round(V.W*V.dpr); cv.height=Math.round(V.H*V.dpr);
  V.barH=$('topbar').getBoundingClientRect().height||74;
  computeLayout(); dirty=true;
  if(!$('cue').hidden) SFB.Boutique.showCue();
}
function computeLayout(){
  const V=SFB.view; if(!AS.room) return;
  const done=()=>{ const g=R.chainGeom(V.L), key=[Math.round(g.x*10),Math.round(g.y1*10),g.k.toFixed(4),V.barH,V.dpr].join(); if(key!==V.chainKey){ V.chainKey=key; R.drawBarChain($('barChain'),V.L,V.barH); } };
  if(SFB.ui.screen==='finish'){ V.L=R.layout(V.W,V.H,'fit',{top:V.barH+8,left:0,right:0}); done(); return; }
  if(SFB.ui.screen==='studio'){ V.L=R.layout(V.W,V.H,'work',{top:V.barH+6,left:0,right:0}); done(); return; }
  const lp=$('materials').getBoundingClientRect(), rp=$('options').getBoundingClientRect();
  V.L=R.layout(V.W,V.H,'work',{top:V.barH+6,left:lp.right+6,right:V.W-rp.left+6}); done();
}
SFB.syncJelly=function(){ document.querySelectorAll('.jelly-title,.jelly-heading,.jelly-on-rose').forEach(e=>{ e.dataset.text=e.textContent; }); };
SFB.setScreen=function(s){
  SFB.ui.screen=s;
  app.classList.toggle('finish',s==='finish'); app.classList.toggle('studio',s==='studio');
  $('boutiqueUI').hidden=s!=='boutique'; $('studioUI').hidden=s!=='studio'; $('finishUI').hidden=s!=='finish'; $('deleteBtn').hidden=s!=='boutique'; $('historyGroup').hidden=s!=='boutique'; $('finishBtn').hidden=s!=='boutique';
  $('backLabel').textContent = s==='studio'?'Back to bouquet':'';
  $('title').textContent = s==='studio'?'Art Studio': s==='finish'?'Your Bouquet':'Mermaid Flower Shop';
  $('backBtn').setAttribute('aria-label', s==='studio'?'Back to bouquet': s==='finish'?'Keep arranging':'Back');
  SFB.syncJelly();
  if(s!=='boutique') SFB.Boutique.hideCue();
  if(s==='studio') SFB.Studio.refresh();
  SFB.History.floor = s==='studio'? SFB.History.floor : 0;
  computeLayout(); SFB.updateUndo(); SFB.scheduleSave(); dirty=true;
};
SFB.updateDelete=function(){ const b=$('deleteBtn'); const on=SFB.ui.screen==='boutique' && !!SFB.Boutique.selectedStem(); if(b.disabled===on){ b.disabled=!on; b.classList.toggle('ready',on); b.setAttribute('aria-label',on?'Delete selected flower':'Delete (tap a flower first)'); } };
SFB.updateUndo=function(){ SFB.updateDelete(); const cu=!SFB.History.canUndo(), cr=!SFB.History.canRedo(); $('undoBtn').disabled=cu; $('redoBtn').disabled=cr; $('bqUndoBtn').disabled=cu; $('bqRedoBtn').disabled=cr; };
function updateMute(){ const m=A.muted; $('muteBtn').classList.toggle('muted',m); $('muteBtn').setAttribute('aria-label',m?'Sound off':'Sound on'); $('muteBtn').setAttribute('aria-pressed',m?'true':'false'); }

function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now; R.time+=dt;
  const animating = R.particles.length>0 || (SFB.ui.selected && SFB.ui.screen==='boutique' && !SFB.reducedMotion) || (!SFB.reducedMotion && SFB.state.stems.some(s=>s.shimmer) && SFB.ui.screen!=='studio');
  if(R.particles.length) R.stepParticles(dt);
  if(dirty||animating){ dirty=false; draw(); }
  requestAnimationFrame(frame);
}
function draw(){
  const V=SFB.view, dpr=V.dpr; if(!V.L) computeLayout();
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height);
  R.drawRoom(ctx,V.L,dpr);
  if(SFB.ui.screen==='studio'){ SFB.Studio.draw(ctx,dpr); return; }
  if(SFB.ui.screen==='finish'){ computeLayout(); }
  const L=V.L; ctx.setTransform(dpr*L.stage.s,0,0,dpr*L.stage.s,dpr*L.stage.x,dpr*L.stage.y);
  SFB.updateDelete();
  R.drawBouquet(ctx,{selected:SFB.ui.screen==='boutique'?SFB.ui.selected:null});
  R.drawParticles(ctx);
  if(SFB.ui.screen==='finish' && SFB.FinishNote){
    const fa=$('finishUI').hidden?null:document.querySelector('.finish-actions');
    const fr=fa?fa.getBoundingClientRect():null;
    SFB.FinishNote.draw(ctx,V.W,V.H,L,{bottomTop:fr?fr.top:null});
  }
  // keep the reserved top-left corner free of scene effects
  ctx.setTransform(dpr,0,0,dpr,0,0);
}

async function boot(){
  try{ await AS.load(p=>{ $('loadBar').style.width=Math.round(p*100)+'%'; }); }
  catch(err){ $('loader').innerHTML='<div class="glass-panel" style="padding:24px;max-width:560px;font-weight:800">Some game pictures could not load. Please open the game with start.command (see README).<br><small>'+err.message+'</small></div>'; return; }
  try{ await document.fonts.load('700 30px "Newsreader"'); await document.fonts.load('800 18px "Nunito"'); }catch(e){}
  $('pearlImg').src=AS.src('assets/ui/pearl-back.png');
  const returning=SFB.loadSaved();
  if(!SFB.Storage.ok){ $('storageNote').hidden=false; }
  SFB.onStorageFull=()=>SFB.toast('Your device storage is full, so the latest changes may not be kept.',4000);
  SFB.Boutique.init(); SFB.Studio.init();
  SFB.History.reset();
  // top bar
  $('deleteImg').src=AS.src('assets/studio/trash.webp');
  $('deleteBtn').addEventListener('click',()=>{ A.init(); SFB.Boutique.deleteSelected(); });
  const doUndo=()=>{ A.init(); if(SFB.History.undo()){ A.tap(); SFB.Boutique.updateAdjust(); SFB.updateUndo(); R.invalidate(); } };
  const doRedo=()=>{ A.init(); if(SFB.History.redo()){ A.tap(); SFB.Boutique.updateAdjust(); SFB.updateUndo(); R.invalidate(); } };
  $('undoBtn').addEventListener('click',doUndo); $('bqUndoBtn').addEventListener('click',doUndo);
  $('redoBtn').addEventListener('click',doRedo); $('bqRedoBtn').addEventListener('click',doRedo);
  $('bqUndoBtn').querySelector('img').src=AS.src('assets/studio/undo.webp');
  $('bqRedoBtn').querySelector('img').src=AS.src('assets/studio/redo.webp');
  $('muteBtn').addEventListener('click',()=>{ A.init(); A.setMuted(!A.muted); updateMute(); if(!A.muted) A.tap(); });
  $('backBtn').addEventListener('click',()=>{
    A.init();
    if(SFB.ui.screen==='studio') return SFB.Studio.close();
    if(SFB.ui.screen==='finish') return SFB.Boutique.leaveFinish();
    SFB.saveNow(); A.tap();
    const ret=new URLSearchParams(location.search).get('return')||window.SFB_RETURN_URL;
    if(ret){ location.href=ret; return; }
    SFB.toast('Your bouquet is saved. This pearl button returns to Shimmering Isles in the full game.',3600);
  });
  updateMute();
  document.addEventListener('pointerdown',()=>A.init(),{capture:true,passive:true});
  ['gesturestart','gesturechange'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault()));
  document.addEventListener('dblclick',e=>e.preventDefault());
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) SFB.saveNow(); });
  window.addEventListener('pagehide',()=>SFB.saveNow());
  window.addEventListener('resize',resize); window.addEventListener('orientationchange',()=>setTimeout(resize,200));
  app.classList.remove('loading');
  SFB.setScreen(SFB.ui.screen==='studio'?'studio':'boutique');
  if(SFB.ui.screen==='boutique') SFB.Boutique.setMaterial(SFB.ui.material||'flowers');
  resize();
  if(!returning || !SFB.state.seenIntro){ SFB.ui.material='flowers'; SFB.Boutique.setMaterial('flowers'); if(!SFB.state.stems.length) setTimeout(()=>SFB.Boutique.showCue(),250); }
  requestAnimationFrame(frame);
  SFB.ready=true;
}

/* test & debugging hooks (read-only helpers used by the automated playtests) */
SFB.debug={
  state:()=>JSON.parse(JSON.stringify(SFB.state)),
  ui:()=>JSON.parse(JSON.stringify(SFB.ui)),
  headScreen:id=>{ const s=SFB.state.stems.find(q=>q.id===id); const p=R.headPoint(s,AS.vases[SFB.state.vaseId]); return R.toScreen(SFB.view.L,p[0],p[1]); },
  insertScreen:id=>{ const s=SFB.state.stems.find(q=>q.id===id); const g=R.stemGeom(s,AS.vases[SFB.state.vaseId]); return R.toScreen(SFB.view.L,g.P[0],g.P[1]); },
  vaseToScreenStage:(nx,ny)=>{ const v=AS.vases[SFB.state.vaseId], o=R.vaseOrigin(v); return R.toScreen(SFB.view.L,o[0]+nx*SFB.KV,o[1]+ny*SFB.KV); },
  areaScreen:(ai,u,w)=>{ const v=AS.vases[SFB.state.vaseId], o=R.vaseOrigin(v), p=SFB.areaPoint(v,ai,u||0,w||0); return R.toScreen(SFB.view.L,o[0]+p[0]*SFB.KV,o[1]+p[1]*SFB.KV); },
  studioToScreen:(nx,ny)=>SFB.Studio.toScreen(nx,ny),
  vase:id=>{ const v=AS.vases[id===undefined?SFB.state.vaseId:id]; return {id:v.id,name:v.name,w:v.w,h:v.h,body:v.body,openings:v.openings,bow:v.bow}; },
  exportDataURL:()=>R.renderExport(1600,1200).toDataURL('image/png'),
  history:()=>({index:SFB.History.index,len:SFB.History.stack.length,floor:SFB.History.floor})
};
boot();
})();
