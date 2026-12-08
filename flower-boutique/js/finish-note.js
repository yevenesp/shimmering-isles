/* Finished-view gift note + small-print credit.
   ---------------------------------------------------------------------------
   The note's LOOK lives in NOTE_STYLES below. To swap in another note design,
   add/replace one entry (a function that paints the card + text inside the box
   x,y,w,h) and set SFB.FinishNote.style to its name. Placement (where the card
   sits, how big it is) is shared by all styles and lives in placeNote().
   Everything is drawn on the scene canvas, so the saved picture gets the same
   note and credit as the finished view. */
(function(){
'use strict';
const SFB = window.SFB;
const R = SFB.Render, AS = SFB.Assets;
const FN = SFB.FinishNote = {
  text: 'A special hand-picked bouquet made just for you!',
  credit: "Shimmering Isles' Mermaid Flower Shop",
  style: 'cream-gold',
};

function rr(ctx,x,y,w,h,r){ r=Math.min(r,w/2,h/2); ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

/* wrap text into lines that fit maxW */
function wrap(ctx,text,maxW){
  const words=text.split(' '); const lines=[]; let cur='';
  words.forEach(wd=>{ const t=cur?cur+' '+wd:wd; if(ctx.measureText(t).width<=maxW || !cur) cur=t; else { lines.push(cur); cur=wd; } });
  if(cur) lines.push(cur);
  return lines;
}
/* fit font size so the wrapped text fits the box; returns {size, lines} */
function fitText(ctx,text,font,maxW,maxH,maxSize,lh){
  let size=maxSize;
  for(; size>8; size-=1){
    ctx.font=font(size); const lines=wrap(ctx,text,maxW);
    const widest=Math.max(...lines.map(l=>ctx.measureText(l).width));
    if(widest<=maxW && lines.length*size*lh<=maxH) return {size,lines};
  }
  ctx.font=font(size); return {size,lines:wrap(ctx,text,maxW)};
}

/* ---------- note styles (one function per design) ---------- */
const NOTE_STYLES = {
  /* cream gift card with a double gold frame and soft shadow; elegant serif message */
  'cream-gold': function(ctx,x,y,w,h,u){
    const r=Math.min(w,h)*0.11;
    ctx.save();
    ctx.shadowColor='rgba(110,50,45,0.30)'; ctx.shadowBlur=26*u; ctx.shadowOffsetY=12*u;
    const g=ctx.createLinearGradient(0,y,0,y+h); g.addColorStop(0,'#fffdf7'); g.addColorStop(0.55,'#fff6ea'); g.addColorStop(1,'#fbeada');
    ctx.fillStyle=g; rr(ctx,x,y,w,h,r); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.lineWidth=Math.max(1.5,3.2*u); ctx.strokeStyle='#d6aa60'; rr(ctx,x,y,w,h,r); ctx.stroke();
    const i=Math.max(5,11*u);
    ctx.lineWidth=Math.max(1,1.4*u); ctx.strokeStyle='rgba(214,170,96,0.75)'; rr(ctx,x+i,y+i,w-2*i,h-2*i,Math.max(2,r-i*0.6)); ctx.stroke();
    ctx.restore();
    // message
    const padX=w*0.11, padY=h*0.16;
    ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle';
    const font=s=>`500 ${s}px "Newsreader", Georgia, serif`;
    const fit=fitText(ctx,FN.text,font,w-2*padX,h-2*padY,Math.round(h*0.2),1.22);
    ctx.font=font(fit.size); ctx.fillStyle='#7a3e34';
    const lh=fit.size*1.22, total=lh*fit.lines.length; let ty=y+h/2-total/2+lh/2;
    fit.lines.forEach(l=>{ ctx.fillText(l,x+w/2,ty); ty+=lh; });
    ctx.restore();
  },
};
FN.styles = NOTE_STYLES;

/* ---------- placement (shared) ---------- */
function screenRectOfStage(L,b){ const a=R.toScreen(L,b[0],b[1]), c=R.toScreen(L,b[2],b[3]); return [a[0],a[1],c[0],c[1]]; }
function vaseRect(L){
  const v=AS.vases[SFB.state.vaseId], o=R.vaseOrigin(v), K=SFB.KV;
  return screenRectOfStage(L,[o[0]+v.body[0]*K,o[1]+v.body[1]*K,o[0]+v.body[2]*K,o[1]+v.body[3]*K]);
}
/* returns {x,y,w,h} for the note card, on the room image's right side, beside the vase, clear of the bouquet */
function placeNote(W,H,L,avoid){
  const bq=screenRectOfStage(L,R.bouquetBounds());
  const vr=vaseRect(L);
  const u=Math.max(1,Math.min(W/1440,H/810));
  const margin=Math.max(14,26*u);
  let w=Math.min(W*0.25, 380*u), h=w*0.56;
  const gap=Math.max(12,22*u);
  // right side space beside the bouquet / vase
  const rightLimit=Math.max(bq[2],vr[2])+gap;
  const availR=W-margin-rightLimit;
  let side='right';
  if(availR < w){
    const availL=Math.min(bq[0],vr[0])-gap-margin;
    if(availL>availR){ side='left'; w=Math.min(w,availL); } else w=Math.min(w,availR);
  }
  w=Math.max(w,120); h=w*0.56;
  // vertical: centred on the vase body, but above the bottom buttons / credit
  let cy=(vr[1]+vr[3])/2 + (vr[3]-vr[1])*0.05;
  const bottomLimit=(avoid&&avoid.bottomTop!=null?avoid.bottomTop:H-Math.max(30,50*u))-gap;
  if(cy+h/2>bottomLimit) cy=bottomLimit-h/2;
  let x = side==='right' ? W-margin-w : margin;
  return {x, y:cy-h/2, w, h, u};
}

FN.draw = function(ctx,W,H,L,avoid){
  const n=placeNote(W,H,L,avoid);
  ctx.save(); ctx.setTransform(1,0,0,1,0,0);
  (NOTE_STYLES[FN.style]||NOTE_STYLES['cream-gold'])(ctx,n.x,n.y,n.w,n.h,n.u);
  ctx.restore();
  FN.drawCredit(ctx,W,H,n.u);
  return n;
};
/* small print, centred at the very bottom, in the Adjust stem button's font (Nunito 800) */
FN.drawCredit = function(ctx,W,H,u){
  u=u||Math.max(1,Math.min(W/1440,H/810));
  const size=Math.max(12,Math.round(17*u));
  ctx.save(); ctx.setTransform(1,0,0,1,0,0);
  ctx.font=`800 ${size}px "Nunito","Avenir Next","Helvetica Neue",Arial,sans-serif`;
  ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  ctx.fillStyle='rgba(91,58,50,0.85)';
  ctx.shadowColor='rgba(255,250,244,0.7)'; ctx.shadowBlur=3*u;
  ctx.fillText(FN.credit, W/2, H-Math.max(6,9*u)-size*0.22);
  ctx.restore();
};
})();
