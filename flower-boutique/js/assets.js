/* Asset loading + per-vase geometry (planting areas, foam, rim, paint mask, ribbon) */
(function(){
'use strict';
const SFB = window.SFB;
const AS = SFB.Assets = { img:{}, vases:[], flowers:[], bows:[], flowerById:{}, bowById:{} };
const BUNDLE = window.SFB_ASSETS || null;
SFB.KV = 1.15;   // stage units per native vase pixel
SFB.KF = 1.06;   // stage units per flower-sheet pixel

function loadImage(key){
  return new Promise((res,rej)=>{
    const im = new Image();
    im.onload=()=>res(im); im.onerror=()=>rej(new Error('image failed: '+key));
    im.src = (BUNDLE && BUNDLE.img[key]) || key;
  });
}
AS.src = key => (BUNDLE && BUNDLE.img[key]) || key;
async function loadJSON(name){
  if(BUNDLE && BUNDLE.data[name]) return BUNDLE.data[name];
  const r = await fetch('assets/data/'+name+'.json'); return r.json();
}
const STUDIO_KEYS=['undo','redo','trash','b_round','b_fine','b_crayon','b_watercolor','b_glitter','t_eraser','size_1','size_2','size_3','size_4','stickers'].map(k=>'assets/studio/'+k+'.webp').concat(['assets/studio/clay_ball.png','assets/studio/clay_ball_gloss.png']);
AS.load = async function(progress){
  AS.vases = await loadJSON('vases'); AS.flowers = await loadJSON('flowers'); AS.bows = await loadJSON('bows');
  const keys = ['assets/room/room.jpg','assets/room/room-finish.jpg','assets/ui/pearl-back.png','assets/ui/stamp-rose.png'].concat(STUDIO_KEYS)
    .concat(AS.vases.map(v=>v.file), AS.flowers.map(f=>f.file), AS.bows.map(b=>b.file));
  let done=0;
  await Promise.all(keys.map(k=>loadImage(k).then(im=>{ AS.img[k]=im; done++; progress && progress(done/keys.length); })));
  AS.flowers.forEach(f=>{ AS.flowerById[f.id]=f; f.img=AS.img[f.file]; f.mask=alphaMask(f.img,f.w,f.h); });
  AS.bows.forEach(b=>{ AS.bowById[b.id]=b; b.img=AS.img[b.file]; });
  AS.vases.forEach(v=>{ v.img=AS.img[v.file]; prepareVase(v); });
  AS.room = AS.img['assets/room/room.jpg'];
  AS.roomFinish = AS.img['assets/room/room-finish.jpg'];
  AS.stampRose = AS.img['assets/ui/stamp-rose.png'];
};
function alphaMask(img,w,h){
  const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d');
  x.drawImage(img,0,0,w,h); const d=x.getImageData(0,0,w,h).data; const m=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++) m[i]=d[i*4+3];
  return m;
}
AS.maskHit = function(f,ix,iy,r){
  r = r||0; const w=f.w,h=f.h;
  for(let dy=-r;dy<=r;dy+=Math.max(1,r)) for(let dx=-r;dx<=r;dx+=Math.max(1,r)){
    const x=Math.round(ix+dx), y=Math.round(iy+dy);
    if(x>=0&&y>=0&&x<w&&y<h && f.mask[y*w+x]>70) return true;
  }
  return false;
};

/* ---------- vase geometry (all in native vase pixels) ---------- */
function polyCentroid(p){ let x=0,y=0; p.forEach(q=>{x+=q[0];y+=q[1];}); return [x/p.length,y/p.length]; }
function pointInPoly(x,y,p){ let ins=false; for(let i=0,j=p.length-1;i<p.length;j=i++){ const xi=p[i][0],yi=p[i][1],xj=p[j][0],yj=p[j][1]; if(((yi>y)!==(yj>y)) && (x<(xj-xi)*(y-yi)/(yj-yi)+xi)) ins=!ins; } return ins; }
SFB.pointInPoly = pointInPoly;
function prepareVase(v){
  v.areas = v.openings.map(o=>{
    if(o.type==='ellipse') return Object.assign({},o,{hw:o.rx*0.8, minx:o.cx-o.rx, maxx:o.cx+o.rx, miny:o.cy-o.ry, maxy:o.cy+o.ry});
    const xs=o.pts.map(p=>p[0]), ys=o.pts.map(p=>p[1]); const c=polyCentroid(o.pts);
    const inset=o.pts.map(p=>[c[0]+(p[0]-c[0])*0.78, c[1]+(p[1]-c[1])*0.7]);
    return Object.assign({},o,{cx:c[0],cy:c[1],minx:Math.min(...xs),maxx:Math.max(...xs),miny:Math.min(...ys),maxy:Math.max(...ys),inset,hw:(Math.max(...xs)-Math.min(...xs))/2*0.86});
  });
  v.spanMin = Math.min(...v.areas.map(a=>a.cx-a.hw)); v.spanMax=Math.max(...v.areas.map(a=>a.cx+a.hw));
  // paint mask (2x): ceramic alpha minus openings/foam
  const S=2, c=document.createElement('canvas'); c.width=v.w*S; c.height=v.h*S; const x=c.getContext('2d');
  x.drawImage(v.img,0,0,c.width,c.height);
  x.globalCompositeOperation='source-in'; x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
  x.globalCompositeOperation='destination-out'; x.scale(S,S);
  v.areas.forEach(a=>{ x.beginPath(); SFB.openingPath(x,a,1.0,1.5); x.fill(); });
  v.paintMask=c;
  // boosted shading map so paint keeps the ceramic's curvature
  const sh=document.createElement('canvas'); sh.width=c.width; sh.height=c.height; const sx=sh.getContext('2d');
  sx.drawImage(v.img,0,0,sh.width,sh.height); const id=sx.getImageData(0,0,sh.width,sh.height), d=id.data;
  let lo=255,hi=0; for(let i=0;i<d.length;i+=4){ if(d[i+3]>200){ const L=(d[i]+d[i+1]+d[i+2])/3; if(L<lo) lo=L; if(L>hi) hi=L; } }
  lo=Math.max(lo,120); const span=Math.max(10,hi-lo);
  for(let i=0;i<d.length;i+=4){ const L=(d[i]+d[i+1]+d[i+2])/3; let t=SFB.clamp((L-lo)/span,0,1); t=0.38+0.68*Math.pow(t,1.1); const g=Math.min(255,Math.round(t*255)); d[i]=d[i+1]=d[i+2]=g; d[i+3]=255; }
  sx.putImageData(id,0,0); v.shade=sh;
}
// path of an opening; grow = extra px
SFB.openingPath = function(ctx,a,scale,grow){
  grow=grow||0; scale=scale||1;
  if(a.type==='ellipse'){ ctx.ellipse(a.cx,a.cy,a.rx*scale+grow,a.ry*scale+grow,0,0,Math.PI*2); }
  else { const c=[a.cx,a.cy]; a.pts.forEach((p,i)=>{ const dx=p[0]-c[0], dy=p[1]-c[1], L=Math.hypot(dx,dy)||1; const X=c[0]+dx*scale+dx/L*grow, Y=c[1]+dy*scale+dy/L*grow; i?ctx.lineTo(X,Y):ctx.moveTo(X,Y); }); ctx.closePath(); }
};
// planting point inside area ai for local coords u,v in [-1,1]
SFB.areaPoint = function(v,ai,u,w){
  const a=v.areas[ai]||v.areas[0];
  u=SFB.clamp(u,-1,1); w=SFB.clamp(w,-1,1);
  if(a.type==='ellipse'){
    const r=Math.hypot(u,w); if(r>1){ u/=r; w/=r; }
    return [a.cx+u*a.rx*0.78, a.cy+0.12*a.ry+w*a.ry*0.5];
  }
  const m=(a.maxx-a.minx)*0.07; const x=a.minx+m+(u+1)/2*(a.maxx-a.minx-2*m);
  const sp=polySpan(a.pts,x); const pad=Math.min(4,(sp[1]-sp[0])*0.3);
  return [x, SFB.lerp(sp[0]+pad+(sp[1]-sp[0])*0.15, sp[1]-pad, (w+1)/2)];
};
function polySpan(p,x){
  let lo=1e9,hi=-1e9;
  for(let i=0,j=p.length-1;i<p.length;j=i++){ const [x1,y1]=p[j],[x2,y2]=p[i]; if((x>=Math.min(x1,x2))&&(x<=Math.max(x1,x2))&&x1!==x2){ const y=y1+(y2-y1)*(x-x1)/(x2-x1); lo=Math.min(lo,y); hi=Math.max(hi,y); } }
  if(lo>hi){ const c=polyCentroid(p); return [c[1]-1,c[1]+1]; }
  return [lo,hi];
}
SFB.areaLocal = function(v,ai,x,y){
  const a=v.areas[ai];
  if(a.type==='ellipse') return [SFB.clamp((x-a.cx)/(a.rx*0.78),-1,1), SFB.clamp((y-a.cy-0.12*a.ry)/(a.ry*0.5),-1,1)];
  const m=(a.maxx-a.minx)*0.07; const u=SFB.clamp((x-a.minx-m)/(a.maxx-a.minx-2*m)*2-1,-1,1);
  const xx=a.minx+m+(u+1)/2*(a.maxx-a.minx-2*m); const sp=polySpan(a.pts,xx); const pad=Math.min(4,(sp[1]-sp[0])*0.3); const y0=sp[0]+pad+(sp[1]-sp[0])*0.15, y1=sp[1]-pad;
  return [u, SFB.clamp(((y-y0)/Math.max(1,y1-y0))*2-1,-1,1)];
};
SFB.toGlobal = function(v,ai,u){ const a=v.areas[ai]||v.areas[0]; const x=a.cx+SFB.clamp(u,-1,1)*a.hw; const span=Math.max(1,v.spanMax-v.spanMin); return SFB.clamp((x-v.spanMin)/span*2-1,-1,1); };
SFB.fromGlobal = function(v,gx){
  const x=v.spanMin+(gx+1)/2*(v.spanMax-v.spanMin);
  let best=0,bd=1e9; v.areas.forEach((a,i)=>{ const d = (x>=a.cx-a.hw && x<=a.cx+a.hw)?0:Math.min(Math.abs(x-(a.cx-a.hw)),Math.abs(x-(a.cx+a.hw))); if(d<bd-0.01){bd=d;best=i;} });
  const a=v.areas[best]; return [best, SFB.clamp((x-a.cx)/Math.max(1,a.hw),-1,1)];
};
SFB.nearestArea = function(v,x,y){
  let best=0,bd=1e9; v.areas.forEach((a,i)=>{ const p=SFB.areaPoint(v,i,0,0); const d=Math.hypot((x-p[0])*1,(y-p[1])*0.6); if(d<bd){bd=d;best=i;} }); return best;
};
})();
