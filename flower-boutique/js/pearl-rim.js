/* Pearl-string borders: places pearls cut from the Pearl Back button art around rounded buttons. */
(function(){
'use strict';
const SFB=window.SFB;
const SEL='#finishBtn,#adjustBtn,.mat-btn,.cat-tab,#decorateBtn,#keepBtn,#savePicBtn,#removeRibbon,#removeStem,#adjDone,#picDownload,#picClose';
let bead=null, beadReady=false;
function loadBead(){ bead=new Image(); bead.onload=()=>{beadReady=true; refresh();}; bead.src=SFB.Assets.src('assets/ui/pearl-bead.png'); }
function u(){ return (SFB.view&&SFB.view.u)||1; }
function pathPoints(x0,y0,x1,y1,r,step){
  const w=x1-x0,h=y1-y0; r=Math.min(r,w/2,h/2);
  const Lt=w-2*r, Ls=h-2*r, arc=Math.PI*r/2, cx=(x0+x1)/2;
  const seq=[['top0',Lt/2],['arc',arc,x1-r,y0+r,-90],['right',Ls],['arc',arc,x1-r,y1-r,0],['bottom',Lt],['arc',arc,x0+r,y1-r,90],['left',Ls],['arc',arc,x0+r,y0+r,180],['top1',Lt/2]];
  const total=seq.reduce((a,s)=>a+s[1],0);
  const n=Math.max(4,Math.round(total/step)), st=total/n, pts=[];
  for(let i=0;i<n;i++){
    let s=i*st+st/2;
    for(const seg of seq){
      if(s<=seg[1]+1e-9){
        const k=seg[0], f=seg[1]?s/seg[1]:0;
        if(k==='top0') pts.push([cx+s,y0]);
        else if(k==='right') pts.push([x1,y0+r+s]);
        else if(k==='bottom') pts.push([x1-r-s,y1]);
        else if(k==='left') pts.push([x0,y1-r-s]);
        else if(k==='top1') pts.push([x0+r+s,y0]);
        else { const a=(seg[4]+90*f)*Math.PI/180; pts.push([seg[2]+r*Math.cos(a),seg[3]+r*Math.sin(a)]); }
        break;
      }
      s-=seg[1];
    }
  }
  return pts;
}
function draw(el){
  const cs=getComputedStyle(el);
  let cv=el.querySelector(':scope > canvas.pearl-ring');
  if(cs.display==='none' || el.offsetWidth===0 || el.offsetHeight===0){ if(cv) cv.style.display='none'; return; }
  if(!cv){ cv=document.createElement('canvas'); cv.className='pearl-ring'; cv.setAttribute('aria-hidden','true'); el.classList.add('pearl-rim'); el.appendChild(cv); }
  cv.style.display='block';
  const w=el.offsetWidth, h=el.offsetHeight, U=u();
  const pd=Math.max(7,Math.min(15*U,h*0.24));      // pearl diameter
  const pad=Math.ceil(pd*0.75)+2;
  const dpr=Math.min(window.devicePixelRatio||1,3);
  cv.style.left=(-pad)+'px'; cv.style.top=(-pad)+'px'; cv.style.width=(w+2*pad)+'px'; cv.style.height=(h+2*pad)+'px';
  const W=Math.round((w+2*pad)*dpr), H=Math.round((h+2*pad)*dpr);
  if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
  const ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w+2*pad,h+2*pad);
  if(!beadReady) return;
  let r=parseFloat(cs.borderTopLeftRadius)||0; r=Math.min(r,w/2,h/2);
  // pearls centred slightly outside the edge, like the Back button rim
  // the Back button's pearls sit just inside its outer rim, so centre the pearls ~30% of a pearl inside the edge
  const o=-pd*0.30;
  const pts=pathPoints(pad-o,pad-o,pad+w+o,pad+h+o,Math.max(2,r+o),pd*0.84);
  const sz=pd*1.08;
  for(const [x,y] of pts) ctx.drawImage(bead,x-sz/2,y-sz/2,sz,sz);
}
function refresh(){ document.querySelectorAll(SEL).forEach(draw); }
SFB.PearlRim={refresh};
let t=null; const later=()=>{ clearTimeout(t); t=setTimeout(refresh,60); };
window.addEventListener('resize',later);
if(window.ResizeObserver){ const ro=new ResizeObserver(later); document.querySelectorAll(SEL).forEach(e=>ro.observe(e)); 
  // newly created buttons (category tabs) get observed when refreshed
  SFB.PearlRim.observe=el=>ro.observe(el);
}
if(window.MutationObserver){ new MutationObserver(later).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style']}); }
loadBead();
})();
