/* Art Studio: finger-paint and stamp the current vase; Back returns straight to the bouquet */
(function(){
'use strict';
const SFB=window.SFB, AS=SFB.Assets, R=SFB.Render, A=SFB.Audio;
const $=id=>document.getElementById(id);
const S=SFB.Studio={ live:null };
S.COLORS=[['#f2a7b5','Blush pink'],['#e0667e','Rose'],['#c8a8e0','Lavender'],['#7d5a9e','Plum'],['#fbf1dc','Cream'],['#d9a94a','Gold'],['#f6b48f','Peach'],['#a8d8b9','Mint'],['#9cc8ec','Sky blue'],['#8d6e63','Brown']];
S.SIZES=[7,13,22,38];
S.STAMP_FRAC=[0.10,0.15,0.21,0.28];
S.BRUSHES=[['round','Round brush','b_round'],['fine','Fine line','b_fine'],['crayon','Crayon','b_crayon'],['watercolor','Watercolor','b_watercolor'],['glitter','Glitter','b_glitter']];
S.STAMPS=[['rose','Roses'],['butterfly','Butterflies'],['heart','Hearts'],['star','Gold stars']];
const img=(key)=>{ const i=document.createElement('img'); i.alt=''; i.draggable=false; i.src=AS.src('assets/studio/'+key+'.webp'); return i; };
function tintedBall(color){
  const ball=AS.img['assets/studio/clay_ball.png'], gloss=AS.img['assets/studio/clay_ball_gloss.png'];
  const c=document.createElement('canvas'); c.width=c.height=ball.width; const x=c.getContext('2d');
  x.drawImage(ball,0,0); x.globalCompositeOperation='multiply'; x.fillStyle=color; x.fillRect(0,0,c.width,c.height);
  x.globalCompositeOperation='destination-in'; x.drawImage(ball,0,0); x.globalCompositeOperation='source-over'; x.drawImage(gloss,0,0,c.width,c.height);
  return c.toDataURL('image/png');
}
S.init=function(){
  // pearl icons for the top-bar Undo / Redo / Clear (same art as the Art Mini Game)
  const setIco=(btn,key)=>{ const i=document.querySelector('#'+btn+' .pearl-ico'); i.src=AS.src('assets/studio/'+key+'.webp'); };
  setIco('undoBtn','undo'); setIco('redoBtn','redo'); setIco('trashBtn','trash');
  $('trashBtn').addEventListener('click',()=>{ const vid=SFB.state.vaseId, d=SFB.state.deco[vid]; if(!d||!d.items.length) return; d.items=[]; S.live=null; R.invalidate(vid); A.remove(); SFB.History.commit('clear-paint'); });
  const sw=$('swatches');
  S.COLORS.forEach(([c,n])=>{ const b=document.createElement('button'); b.className='swatch'; b.dataset.color=c; b.setAttribute('aria-label',n); const im=document.createElement('img'); im.alt=''; im.src=tintedBall(c); b.appendChild(im); b.addEventListener('click',()=>{ A.tap(); SFB.ui.color=c; if(SFB.ui.tool==='eraser') SFB.ui.tool='brush'; S.refresh(); }); sw.appendChild(b); });
  const br=$('brushes');
  S.BRUSHES.forEach(([k,n,ic])=>{ const b=document.createElement('button'); b.className='pearl-btn tool-pearl'; b.dataset.brush=k; b.setAttribute('aria-label',n); b.appendChild(img(ic)); b.addEventListener('click',()=>{ A.tap(); SFB.ui.brushType=k; SFB.ui.tool='brush'; S.refresh(); }); br.appendChild(b); });
  const er=document.createElement('button'); er.id='eraserBtn'; er.className='pearl-btn'; er.setAttribute('aria-label','Eraser'); er.appendChild(img('t_eraser')); er.addEventListener('click',()=>{ A.tap(); SFB.ui.tool=SFB.ui.tool==='eraser'?'brush':'eraser'; S.refresh(); }); br.appendChild(er);
  const sz=$('sizes');
  S.SIZES.forEach((v,i)=>{ const b=document.createElement('button'); b.className='brush'; b.dataset.size=i; b.setAttribute('aria-label',['Smallest','Small','Big','Biggest'][i]+' size'); b.appendChild(img('size_'+(i+1))); b.addEventListener('click',()=>{ A.tap(); SFB.ui.brush=i; S.refresh(); }); sz.appendChild(b); });
  $('stickersBtn').appendChild(img('stickers'));
  $('stickersBtn').addEventListener('click',()=>{ A.tap(); const t=$('stamps'); t.hidden=!t.hidden; if(!t.hidden){ SFB.ui.tool='stamp'; if(!SFB.ui.stamp) SFB.ui.stamp='rose'; } else if(SFB.ui.tool==='stamp') SFB.ui.tool='brush'; S.refresh(); });
  const stp=$('stamps');
  S.STAMPS.forEach(([k,n])=>{ const b=document.createElement('button'); b.className='stamp'; b.dataset.stamp=k; b.setAttribute('aria-label',n); const c=document.createElement('canvas'); c.width=c.height=116; const x=c.getContext('2d'); x.scale(2,2); R.drawStamp(x,{k,x:29,y:29,s:46,r:0,c:k==='butterfly'?'#c8a8e0':'#e0667e'}); b.appendChild(c); b.addEventListener('click',()=>{ A.tap(); SFB.ui.tool='stamp'; SFB.ui.stamp=k; S.refresh(); }); stp.appendChild(b); });
  S.bindCanvas(); S.refresh();
};
S.refresh=function(){
  const t=SFB.ui.tool;
  document.querySelectorAll('.swatch').forEach(b=>b.classList.toggle('selected',b.dataset.color===SFB.ui.color&&t!=='eraser'));
  document.querySelectorAll('.size-row .brush').forEach(b=>b.classList.toggle('selected',+b.dataset.size===SFB.ui.brush));
  document.querySelectorAll('.tool-pearl').forEach(b=>b.classList.toggle('selected',t==='brush'&&b.dataset.brush===(SFB.ui.brushType||'round')));
  $('eraserBtn').classList.toggle('selected',t==='eraser');
  $('stickersBtn').classList.toggle('selected',t==='stamp');
  document.querySelectorAll('.stamp').forEach(b=>b.classList.toggle('selected',t==='stamp'&&b.dataset.stamp===SFB.ui.stamp));
  $('stamps').hidden = t!=='stamp';
};
S.open=function(){
  SFB.ui.selected=null; SFB.ui.adjustOpen=false;
  SFB.saveNow();                       // persist the bouquet draft before the transition
  SFB.History.floor=SFB.History.index; // studio Undo only reaches back to its own strokes
  SFB.setScreen('studio'); A.ceramic();
};
S.close=function(){
  S.live=null; SFB.History.floor=0;
  R.invalidate(SFB.state.vaseId);
  SFB.setScreen('boutique'); A.tap();
  SFB.Boutique.refreshVaseSel(); SFB.Boutique.setMaterial('vase');
  SFB.saveNow();
};
S.layout=function(){
  const V=SFB.view, v=AS.vases[SFB.state.vaseId];
  const lp=document.querySelector('.studio-left').getBoundingClientRect(), rp=document.querySelector('.studio-right').getBoundingClientRect();
  const left=lp.right+16, right=rp.left-16, top=V.barH+20, bottom=V.H-24;
  const bw=v.body[2]-v.body[0], bh=v.body[3]-v.body[1];
  const sv=Math.min((right-left)/bw,(bottom-top)/bh)*0.92;
  const cx=(left+right)/2, cy=(top+bottom)/2;
  return { sv, vx:cx-((v.body[0]+v.body[2])/2)*sv, vy:cy-((v.body[1]+v.body[3])/2)*sv };
};
S.toVase=(x,y)=>{ const l=S.layout(); return [(x-l.vx)/l.sv,(y-l.vy)/l.sv]; };
S.toScreen=(nx,ny)=>{ const l=S.layout(); return [l.vx+nx*l.sv,l.vy+ny*l.sv]; };
function decoOf(vid){ const st=SFB.state; if(!st.deco[vid]) st.deco[vid]={items:[]}; return st.deco[vid]; }
S.bindCanvas=function(){
  const cv=$('scene'); let p=null;
  cv.addEventListener('pointerdown',e=>{
    if(SFB.ui.screen!=='studio'||!e.isPrimary) return;
    if(SFB.Boutique.reservedCorner(e.clientX,e.clientY)) return;
    A.init(); e.preventDefault();
    const vid=SFB.state.vaseId, n=S.toVase(e.clientX,e.clientY);
    if(SFB.ui.tool==='stamp'){
      const v=AS.vases[vid]; const sc=(v.body[2]-v.body[0]);
      const item={t:'st',k:SFB.ui.stamp,x:+n[0].toFixed(1),y:+n[1].toFixed(1),s:+SFB.clamp(sc*S.STAMP_FRAC[SFB.ui.brush],14,60).toFixed(1),r:+((Math.random()-0.5)*0.5).toFixed(2),c:SFB.ui.color};
      decoOf(vid).items.push(item); R.invalidate(vid); A.stamp(); SFB.History.commit('stamp');
      const sp=S.toScreen(n[0],n[1]); S.flash=[sp[0],sp[1],performance.now()]; SFB.requestRender();
      return;
    }
    try{ cv.setPointerCapture(e.pointerId); }catch(_){}
    const eraser=SFB.ui.tool==='eraser';
    S.live={t:'s',b:SFB.ui.brushType||'round',c:SFB.ui.color,w:S.SIZES[SFB.ui.brush]*(eraser?1.4:1),e:eraser,p:[+n[0].toFixed(1),+n[1].toFixed(1)]};
    p={id:e.pointerId}; A.paint(); SFB.requestRender();
  });
  cv.addEventListener('pointermove',e=>{
    if(!p||e.pointerId!==p.id||!S.live) return;
    const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    (evs.length?evs:[e]).forEach(ev=>{ const n=S.toVase(ev.clientX,ev.clientY); const q=S.live.p; const lx=q[q.length-2], ly=q[q.length-1]; if(Math.hypot(n[0]-lx,n[1]-ly)>=0.8) q.push(+n[0].toFixed(1),+n[1].toFixed(1)); });
    SFB.requestRender();
  });
  const end=e=>{ if(!p||e.pointerId!==p.id) return; p=null; if(!S.live) return; const vid=SFB.state.vaseId; decoOf(vid).items.push(S.live); S.live=null; R.invalidate(vid); SFB.History.commit('paint'); };
  cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);
};
S.draw=function(ctx,dpr){
  const V=SFB.view, st=SFB.state, v=AS.vases[st.vaseId], l=S.layout();
  // soft spotlight to focus the enlarged vase
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const g=ctx.createRadialGradient(V.W/2,V.H*0.55,40,V.W/2,V.H*0.55,Math.max(V.W,V.H)*0.6); g.addColorStop(0,'rgba(255,246,238,0.55)'); g.addColorStop(1,'rgba(170,90,85,0.35)');
  ctx.fillStyle=g; ctx.fillRect(0,0,V.W,V.H);
  const comp=R.vaseComposite(st.vaseId,S.live);
  ctx.setTransform(dpr*l.sv,0,0,dpr*l.sv,dpr*l.vx,dpr*l.vy);
  ctx.save(); ctx.shadowColor='rgba(110,50,45,0.28)'; ctx.shadowBlur=24/l.sv*1; ctx.shadowOffsetY=10/l.sv;
  ctx.drawImage(comp,0,0,v.w,v.h); ctx.restore();
  R.drawFoam(ctx,v);
  if(S.flash){ const t=(performance.now()-S.flash[2])/400; if(t<1){ ctx.setTransform(dpr,0,0,dpr,0,0); R.sparkle(ctx,S.flash[0],S.flash[1],28*(1-t)+8,1-t); SFB.requestRender(); } else S.flash=null; }
};
})();
