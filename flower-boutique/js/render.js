/* Scene renderer: room, vase (+decoration), foam, stems, front rim, ribbon, effects.
   The same code draws the boutique, the finished portrait and the exported PNG. */
(function(){
'use strict';
const SFB = window.SFB, AS = SFB.Assets;
const R = SFB.Render = { comp:{}, compKey:{}, particles:[], time:0 };
SFB.STAGE = { W:1000, BASE:820, CX:500 };
const TAU=Math.PI*2;

/* ---------- decoration ---------- */
R.GOLD='#d9a94a';
R.drawStamp = function(ctx,st){
  ctx.save(); ctx.translate(st.x,st.y); ctx.rotate(st.r||0); const s=st.s;
  if(st.k==='heart'){
    ctx.beginPath(); ctx.moveTo(0,s*0.35);
    ctx.bezierCurveTo(-s*0.9,-s*0.2,-s*0.45,-s*0.85,0,-s*0.38);
    ctx.bezierCurveTo(s*0.45,-s*0.85,s*0.9,-s*0.2,0,s*0.35); ctx.closePath();
    ctx.fillStyle=st.c; ctx.fill();
  } else if(st.k==='star'){
    const g=ctx.createLinearGradient(0,-s/2,0,s/2); g.addColorStop(0,'#fff0b0'); g.addColorStop(0.5,'#e0b252'); g.addColorStop(1,'#b8862e');
    ctx.beginPath(); for(let i=0;i<10;i++){ const r=i%2?s*0.22:s*0.52, a=-Math.PI/2+i*Math.PI/5; ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);} ctx.closePath();
    ctx.fillStyle=g; ctx.fill();
  } else if(st.k==='butterfly'){
    ctx.fillStyle=st.c;
    [[-1],[1]].forEach(([d])=>{
      ctx.beginPath(); ctx.ellipse(d*s*0.24,-s*0.14,s*0.26,s*0.2,d*-0.5,0,TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(d*s*0.18,s*0.16,s*0.17,s*0.14,d*0.5,0,TAU); ctx.fill();
    });
    ctx.fillStyle='rgba(255,255,255,0.55)';
    [[-1],[1]].forEach(([d])=>{ ctx.beginPath(); ctx.arc(d*s*0.26,-s*0.16,s*0.06,0,TAU); ctx.fill(); });
    ctx.strokeStyle='#6b4a3a'; ctx.lineWidth=Math.max(1,s*0.07); ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(0,-s*0.22); ctx.lineTo(0,s*0.28); ctx.stroke();
    ctx.lineWidth=Math.max(0.6,s*0.03); ctx.beginPath(); ctx.moveTo(0,-s*0.22); ctx.quadraticCurveTo(-s*0.08,-s*0.4,-s*0.16,-s*0.44); ctx.moveTo(0,-s*0.22); ctx.quadraticCurveTo(s*0.08,-s*0.4,s*0.16,-s*0.44); ctx.stroke();
  } else if(st.k==='rose' && AS.stampRose){
    const im=AS.stampRose, w=s*1.1, h=w*im.height/im.width; ctx.drawImage(im,-w/2,-h/2,w,h);
  }
  ctx.restore();
};
function rng32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function strokeSmooth(ctx,p){
  ctx.beginPath(); ctx.moveTo(p[0],p[1]);
  for(let i=2;i<p.length-2;i+=2){ const mx=(p[i]+p[i+2])/2, my=(p[i+1]+p[i+3])/2; ctx.quadraticCurveTo(p[i],p[i+1],mx,my); }
  ctx.lineTo(p[p.length-2],p[p.length-1]); ctx.stroke();
}
// walk the polyline at fixed spacing (prefix-stable, so live strokes do not flicker)
function alongPath(p,step,fn){
  let carry=0, n=0; fn(p[0],p[1],n++);
  for(let i=2;i<p.length;i+=2){ const x0=p[i-2],y0=p[i-1],dx=p[i]-x0,dy=p[i+1]-y0,L=Math.hypot(dx,dy); if(!L) continue; let t=step-carry; while(t<=L){ fn(x0+dx*t/L,y0+dy*t/L,n++); t+=step; } carry=L-(t-step); }
}
R.drawStrokeItem = function(ctx,it){
  const p=it.p, w=it.w, kind=it.e?'round':(it.b||'round');
  ctx.strokeStyle=it.c; ctx.fillStyle=it.c; ctx.lineCap='round'; ctx.lineJoin='round';
  if(kind==='watercolor'){
    ctx.save(); ctx.globalAlpha=0.17; [1.35,1,0.62].forEach(f=>{ ctx.lineWidth=w*f; if(p.length<=2){ ctx.beginPath(); ctx.arc(p[0],p[1],w*f/2,0,TAU); ctx.fill(); } else strokeSmooth(ctx,p); }); ctx.restore(); return;
  }
  if(kind==='crayon' || kind==='glitter'){
    const rnd=rng32((Math.abs(p[0]*131+p[1]*313)|0)+7), step=Math.max(1.2,w*(kind==='crayon'?0.09:0.3));
    ctx.save();
    alongPath(p,step,(x,y)=>{
      if(kind==='crayon'){ for(let k=0;k<16;k++){ const a=rnd()*TAU, r=Math.sqrt(rnd())*w*0.5; ctx.globalAlpha=0.6+rnd()*0.4; ctx.beginPath(); ctx.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,w*(0.035+rnd()*0.05),0,TAU); ctx.fill(); } }
      else { for(let k=0;k<3;k++){ const a=rnd()*TAU, r=Math.sqrt(rnd())*w*0.62; const px=x+Math.cos(a)*r, py=y+Math.sin(a)*r, rr=w*(0.03+rnd()*0.05);
          ctx.globalAlpha=0.9; ctx.beginPath(); ctx.arc(px,py,rr,0,TAU); ctx.fill();
          if(rnd()<0.28){ ctx.globalAlpha=0.95; ctx.fillStyle='#fffbe8'; const q=rr*2.4; ctx.beginPath(); ctx.moveTo(px,py-q); ctx.lineTo(px+q*0.28,py); ctx.lineTo(px,py+q); ctx.lineTo(px-q*0.28,py); ctx.closePath(); ctx.moveTo(px-q,py); ctx.lineTo(px,py+q*0.28); ctx.lineTo(px+q,py); ctx.lineTo(px,py-q*0.28); ctx.closePath(); ctx.fill(); ctx.fillStyle=it.c; } } }
    });
    ctx.restore(); return;
  }
  ctx.lineWidth = kind==='fine' ? Math.max(1.6,w*0.28) : w;
  if(p.length<=2){ ctx.beginPath(); ctx.arc(p[0],p[1],ctx.lineWidth/2,0,TAU); ctx.fill(); } else strokeSmooth(ctx,p);
};
R.drawDecoItems = function(ctx,items,live){
  const all = live? items.concat([live]) : items;
  all.forEach(it=>{
    if(it.t==='s'){ ctx.globalCompositeOperation = it.e?'destination-out':'source-over'; R.drawStrokeItem(ctx,it); }
    else if(it.t==='st'){ ctx.globalCompositeOperation='source-over'; R.drawStamp(ctx,it); }
  });
  ctx.globalCompositeOperation='source-over';
};
R.invalidate = function(vid){ if(vid===undefined){ R.comp={}; R.compKey={}; } else { delete R.comp[vid]; delete R.compKey[vid]; } };
// vase composite (2x native) = ceramic + clipped decoration with preserved shading
R.vaseComposite = function(vid, live){
  const v=AS.vases[vid]; const deco=SFB.state.deco[vid]; const items=(deco&&deco.items)||[];
  const key = items.length+':'+(items.length?JSON.stringify(items[items.length-1]).length:0)+':'+(live?Math.random():'');
  if(!live && R.comp[vid] && R.compKey[vid]===key) return R.comp[vid];
  const S=2, W=v.w*S, H=v.h*S;
  let c=R.comp[vid]; if(!c){ c=document.createElement('canvas'); c.width=W; c.height=H; }
  const x=c.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='source-over'; x.globalAlpha=1; x.clearRect(0,0,W,H);
  x.drawImage(v.img,0,0,W,H);
  if(items.length || live){
    const d=R._deco||(R._deco=document.createElement('canvas')); d.width=W; d.height=H;
    const dx=d.getContext('2d'); dx.setTransform(S,0,0,S,0,0); dx.clearRect(0,0,v.w,v.h);
    R.drawDecoItems(dx,items,live);
    dx.setTransform(1,0,0,1,0,0); dx.globalCompositeOperation='destination-in'; dx.drawImage(v.paintMask,0,0); dx.globalCompositeOperation='source-over';
    const T=R._decoT||(R._decoT=document.createElement('canvas')); T.width=W; T.height=H; const tx=T.getContext('2d');
    tx.drawImage(d,0,0); tx.globalCompositeOperation='multiply'; tx.drawImage(v.shade,0,0);
    // gentle glaze highlight from the original ceramic so paint reads as part of the curved surface
    tx.globalCompositeOperation='soft-light'; tx.globalAlpha=0.3; tx.drawImage(v.img,0,0,W,H); tx.globalAlpha=1;
    tx.globalCompositeOperation='destination-in'; tx.drawImage(d,0,0); tx.globalCompositeOperation='source-over';
    x.drawImage(T,0,0);
    x.globalCompositeOperation='destination-in'; x.drawImage(v.img,0,0,W,H);
    x.globalCompositeOperation='source-over';
  }
  R.comp[vid]=c; R.compKey[vid]=key; return c;
};

/* ---------- foam ---------- */
let foamPat=null;
function foamPattern(ctx){
  if(foamPat) return foamPat;
  const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d');
  x.fillStyle='#6f8f3a'; x.fillRect(0,0,64,64);
  for(let i=0;i<520;i++){ const l=Math.random(); x.fillStyle = l<0.5?`rgba(40,62,18,${0.25+Math.random()*0.35})`:`rgba(170,200,110,${0.15+Math.random()*0.3})`; const r=Math.random()*1.3+0.3; x.beginPath(); x.arc(Math.random()*64,Math.random()*64,r,0,TAU); x.fill(); }
  foamPat=ctx.createPattern(c,'repeat'); return foamPat;
}
R.drawFoam = function(ctx,v){
  v.areas.forEach(a=>{
    ctx.save(); ctx.beginPath(); SFB.openingPath(ctx,a,1,0); ctx.clip();
    const drop = a.type==='ellipse'? a.ry*0.30 : (a.maxy-a.miny)*0.10;
    ctx.translate(0,drop);
    ctx.beginPath(); SFB.openingPath(ctx,a,0.99,0);
    const p=foamPattern(ctx); if(p.setTransform){ try{ p.setTransform(new DOMMatrix().scale(0.5)); }catch(e){} }
    ctx.fillStyle=p; ctx.fill();
    const g=ctx.createLinearGradient(0,a.miny,0,a.maxy); g.addColorStop(0,'rgba(20,35,10,0.55)'); g.addColorStop(0.45,'rgba(40,60,20,0.12)'); g.addColorStop(1,'rgba(200,230,150,0.12)');
    ctx.fillStyle=g; ctx.fill();
    ctx.lineWidth=1; ctx.strokeStyle='rgba(185,215,120,0.55)'; ctx.stroke();
    ctx.restore();
  });
};
R.rimClip = function(ctx,v){
  // clip to the front lip region of every opening (below its centre, outside the hole)
  ctx.beginPath(); ctx.rect(-10,-10,v.w+20,v.h+20);
  v.areas.forEach(a=>SFB.openingPath(ctx,a,0.97,0));
  ctx.clip('evenodd');
  ctx.beginPath();
  v.areas.forEach(a=>{ const t=Math.max(4,(a.maxy-a.miny)*0.45); ctx.rect(a.minx-t, a.cy, (a.maxx-a.minx)+2*t, (a.maxy-a.cy)+t); });
  ctx.clip();
};

/* ---------- stems ---------- */
R.vaseOrigin = function(v){ const ST=SFB.STAGE; return [ST.CX-((v.body[0]+v.body[2])/2)*SFB.KV, ST.BASE-v.body[3]*SFB.KV]; };
R.flowerScale = f => SFB.KF*(f.kind==='green'?1.08:f.kind==='spike'?1.05:f.kind==='filler'?0.95:1.0);
R.stemGeom = function(stem,v){
  const f=AS.flowerById[stem.f]; const o=R.vaseOrigin(v); const p=SFB.areaPoint(v,stem.area,stem.u,stem.v);
  return { f, fs:R.flowerScale(f), P:[o[0]+p[0]*SFB.KV, o[1]+p[1]*SFB.KV], th:(stem.tilt||0)*Math.PI/180, L:stem.h||0 };
};
function drawStemExt(ctx,g){
  if(g.L<=0.5) return;
  const sw=Math.max(2.2,g.f.stemW*g.fs*0.85), c=g.f.stemColor;
  const gr=ctx.createLinearGradient(0,0,0,-g.L); gr.addColorStop(0,`rgb(${c[0]*0.55|0},${c[1]*0.6|0},${c[2]*0.5|0})`); gr.addColorStop(1,`rgb(${c[0]},${c[1]},${c[2]})`);
  ctx.strokeStyle=gr; ctx.lineWidth=sw; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-g.L-2); ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.18)'; ctx.lineWidth=sw*0.3; ctx.beginPath(); ctx.moveTo(-sw*0.2,-2); ctx.lineTo(-sw*0.2,-g.L); ctx.stroke();
}
R.headRot = (g)=> g.f.kind==='trailing' ? -g.th*0.72 : 0;
function drawHead(ctx,g,stem){
  const f=g.f; ctx.translate(0,-g.L); const hr=R.headRot(g); if(hr) ctx.rotate(hr); if(stem.flip) ctx.scale(-1,1);
  ctx.drawImage(f.img,-f.anchor[0]*g.fs,-f.anchor[1]*g.fs,f.w*g.fs,f.h*g.fs);
}
R.drawStem = function(ctx,stem,v,part,glow){
  const g=R.stemGeom(stem,v); if(!g.f) return;
  ctx.save(); ctx.translate(g.P[0],g.P[1]);
  if(part!=='head'){ ctx.fillStyle='rgba(25,38,12,0.6)'; ctx.beginPath(); ctx.ellipse(0,0,3.4,1.7,0,0,TAU); ctx.fill(); }
  ctx.rotate(g.th);
  if(glow){ ctx.shadowColor='rgba(255,226,140,0.95)'; ctx.shadowBlur=glow; }
  if(part!=='head') drawStemExt(ctx,g);
  if(part!=='ext') drawHead(ctx,g,stem);
  ctx.restore();
};
R.headPoint = function(stem,v){ // stage coords of bloom centre
  const g=R.stemGeom(stem,v), f=g.f; let hx=(f.head[0]-f.anchor[0])*g.fs*(stem.flip?-1:1), hy=(f.head[1]-f.anchor[1])*g.fs;
  const hr=R.headRot(g), ch=Math.cos(hr), sh=Math.sin(hr); const lx=hx*ch-hy*sh, ly=-g.L+hx*sh+hy*ch;
  const c=Math.cos(g.th), s=Math.sin(g.th); return [g.P[0]+lx*c-ly*s, g.P[1]+lx*s+ly*c];
};
R.hitStem = function(stem,v,x,y,pad){
  const g=R.stemGeom(stem,v), f=g.f; if(!f) return false;
  const X=x-g.P[0], Y=y-g.P[1], c=Math.cos(g.th), s=Math.sin(g.th);
  const lx=X*c+Y*s, ly=-X*s+Y*c;
  const sw=Math.max(2.2,f.stemW*g.fs*0.85);
  if(Math.abs(lx)<=sw/2+(pad||5) && ly<=3 && ly>=-g.L-2) return true;
  let qx=lx, qy=ly+g.L; const hr=R.headRot(g); if(hr){ const c2=Math.cos(-hr), s2=Math.sin(-hr); const tx=qx*c2-qy*s2; qy=qx*s2+qy*c2; qx=tx; }
  const ix=(stem.flip?-qx:qx)/g.fs+f.anchor[0], iy=qy/g.fs+f.anchor[1];
  return AS.maskHit(f,ix,iy,2);
};
R.stemBounds = function(stem,v){
  const g=R.stemGeom(stem,v), f=g.f, c=Math.cos(g.th), s=Math.sin(g.th);
  const xs=[],ys=[]; const corners=[[-f.anchor[0],-f.anchor[1]],[f.w-f.anchor[0],-f.anchor[1]],[-f.anchor[0],f.h-f.anchor[1]],[f.w-f.anchor[0],f.h-f.anchor[1]]];
  const hr=R.headRot(g), ch=Math.cos(hr), sh=Math.sin(hr);
  corners.forEach(([a,b])=>{ const ax=a*g.fs*(stem.flip?-1:1), ay=b*g.fs; const lx=ax*ch-ay*sh, ly=-g.L+ax*sh+ay*ch; xs.push(g.P[0]+lx*c-ly*s); ys.push(g.P[1]+lx*s+ly*c); });
  xs.push(g.P[0]); ys.push(g.P[1]);
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
};

/* ---------- ribbon ---------- */
R.drawRibbon = function(ctx,v,bowId){
  const bow=AS.bowById[bowId]; if(!bow) return;
  const b=v.bow, x0=b.band[0]-0.5, x1=b.band[1]+0.5, y=b.y, wid=x1-x0;
  const hh=SFB.clamp(wid*0.045,2.4,6), cv=wid*0.10, col=bow.color;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x0,y-hh); ctx.quadraticCurveTo((x0+x1)/2,y-hh+cv*2,x1,y-hh); ctx.lineTo(x1,y+hh); ctx.quadraticCurveTo((x0+x1)/2,y+hh+cv*2,x0,y+hh); ctx.closePath();
  const g=ctx.createLinearGradient(x0,0,x1,0); const dk=`rgb(${col[0]*0.62|0},${col[1]*0.62|0},${col[2]*0.62|0})`, md=`rgb(${col[0]},${col[1]},${col[2]})`, lt=`rgb(${Math.min(255,col[0]*1.12)|0},${Math.min(255,col[1]*1.12)|0},${Math.min(255,col[2]*1.12)|0})`;
  g.addColorStop(0,dk); g.addColorStop(0.3,md); g.addColorStop(0.5,lt); g.addColorStop(0.7,md); g.addColorStop(1,dk);
  ctx.globalAlpha = bowId==='petal-organza'?0.82:1; ctx.fillStyle=g; ctx.fill(); ctx.globalAlpha=1;
  const dw=b.w, dh=dw*bow.h/bow.w;
  ctx.shadowColor='rgba(80,30,30,0.25)'; ctx.shadowBlur=4; ctx.shadowOffsetY=2;
  ctx.drawImage(bow.img,b.x-dw/2,y+cv-dh*0.30,dw,dh);
  ctx.restore();
};

/* ---------- sparkles ---------- */
R.sparkle = function(ctx,x,y,r,a,color){
  ctx.save(); ctx.globalAlpha=a; ctx.translate(x,y);
  const g=ctx.createRadialGradient(0,0,0,0,0,r); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.3,color||'rgba(255,236,170,0.9)'); g.addColorStop(1,'rgba(255,220,150,0)');
  ctx.fillStyle=g; ctx.beginPath();
  ctx.moveTo(0,-r); ctx.quadraticCurveTo(0,0,r,0); ctx.quadraticCurveTo(0,0,0,r); ctx.quadraticCurveTo(0,0,-r,0); ctx.quadraticCurveTo(0,0,0,-r); ctx.fill();
  ctx.beginPath(); ctx.arc(0,0,r*0.22,0,TAU); ctx.fillStyle='rgba(255,255,255,0.95)'; ctx.fill();
  ctx.restore();
};
function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return (h>>>0)/4294967295; }
R.drawShimmer = function(ctx,stem,v,t,isStatic){
  const g=R.stemGeom(stem,v), f=g.f; const hp=R.headPoint(stem,v); const rad=Math.min(f.w,f.h)*g.fs*0.38;
  for(let i=0;i<5;i++){
    const hsh=hash(stem.id+i), ang=hsh*TAU, rr=rad*(0.4+hash(stem.id+'r'+i)*0.7);
    const ph = isStatic? (0.55+0.45*hash(stem.id+'p'+i)) : (0.5+0.5*Math.sin(t*2.2+hsh*20));
    if(ph<0.25) continue;
    R.sparkle(ctx,hp[0]+Math.cos(ang)*rr,hp[1]+Math.sin(ang)*rr,5+7*ph,0.35+0.55*ph);
  }
};
R.burst = function(x,y,n,spread,colors){
  if(SFB.reducedMotion){ R.particles.push({x,y,vx:0,vy:0,life:0.5,max:0.5,size:14,glow:true}); return; }
  for(let i=0;i<n;i++){ const a=Math.random()*TAU, sp=(0.3+Math.random())*spread; R.particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-spread*0.3,life:0.7+Math.random()*0.6,max:1.3,size:4+Math.random()*8,color:colors&&colors[i%colors.length]}); }
};
R.stepParticles = function(dt){ R.particles.forEach(p=>{ p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=40*dt; p.vx*=0.98; }); R.particles=R.particles.filter(p=>p.life>0); };
R.drawParticles = function(ctx){ R.particles.forEach(p=>{ const a=SFB.clamp(p.life/0.6,0,1); R.sparkle(ctx,p.x,p.y,p.size*(p.glow?2:1),a,p.color); }); };

/* ---------- full bouquet ---------- */
R.drawBouquet = function(ctx,opts){
  opts=opts||{}; const st=SFB.state, v=AS.vases[st.vaseId]; const o=R.vaseOrigin(v), K=SFB.KV;
  const comp=R.vaseComposite(st.vaseId);
  // contact shadow on the marble
  ctx.save(); const bw=(v.body[2]-v.body[0])*K; const sx=SFB.STAGE.CX, sy=SFB.STAGE.BASE;
  const sg=ctx.createRadialGradient(sx,sy,2,sx,sy,bw*0.62); sg.addColorStop(0,'rgba(90,40,40,0.38)'); sg.addColorStop(1,'rgba(90,40,40,0)');
  ctx.fillStyle=sg; ctx.scale(1,0.16); ctx.beginPath(); ctx.arc(sx,sy/0.16,bw*0.62,0,TAU); ctx.fill(); ctx.restore();
  // vase + foam
  ctx.drawImage(comp,o[0],o[1],v.w*K,v.h*K);
  ctx.save(); ctx.translate(o[0],o[1]); ctx.scale(K,K); R.drawFoam(ctx,v); ctx.restore();
  // stems back -> front
  st.stems.forEach(s=>{
    const f=AS.flowerById[s.f]; if(!f) return;
    const sel = opts.selected===s.id;
    if(sel) R.drawStem(ctx,s,v,f.kind==='trailing'?'ext':'all',18);
    R.drawStem(ctx,s,v,f.kind==='trailing'?'ext':'all');
  });
  // front rim in front of the inserted stems
  ctx.save(); ctx.translate(o[0],o[1]); ctx.scale(K,K); R.rimClip(ctx,v); ctx.drawImage(comp,0,0,v.w,v.h); ctx.restore();
  // trailing heads drape over the rim
  st.stems.forEach(s=>{ const f=AS.flowerById[s.f]; if(f&&f.kind==='trailing'){ if(opts.selected===s.id) R.drawStem(ctx,s,v,'head',18); R.drawStem(ctx,s,v,'head'); } });
  // ribbon in front of the neck
  if(st.ribbon){ ctx.save(); ctx.translate(o[0],o[1]); ctx.scale(K,K); R.drawRibbon(ctx,v,st.ribbon); ctx.restore(); }
  // shimmer
  st.stems.forEach(s=>{ if(s.shimmer) R.drawShimmer(ctx,s,v,R.time,opts.static||SFB.reducedMotion); });
  // selection marker
  if(opts.selected){ const s=st.stems.find(q=>q.id===opts.selected); if(s){ const g=R.stemGeom(s,v); const hp=R.headPoint(s,v); const rr=Math.min(g.f.w,g.f.h)*g.fs*0.36;
      ctx.save(); ctx.setLineDash([9,6]); ctx.lineDashOffset=-R.time*20; ctx.lineWidth=12; ctx.strokeStyle='rgba(255,196,70,0.55)'; ctx.shadowColor='rgba(255,200,80,0.95)'; ctx.shadowBlur=22; ctx.beginPath(); ctx.arc(hp[0],hp[1],rr+3,0,TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth=6; ctx.strokeStyle='rgba(196,132,30,0.95)'; ctx.shadowBlur=4; ctx.beginPath(); ctx.arc(hp[0],hp[1],rr,0,TAU); ctx.stroke(); ctx.setLineDash([9,6]); ctx.lineWidth=3.5; ctx.strokeStyle='rgba(255,252,236,1)'; ctx.shadowBlur=2; ctx.beginPath(); ctx.arc(hp[0],hp[1],rr,0,TAU); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle='rgba(255,240,190,0.95)'; ctx.lineWidth=2.5; ctx.shadowColor='rgba(170,110,40,0.8)'; ctx.shadowBlur=6; ctx.beginPath(); ctx.ellipse(g.P[0],g.P[1],9,4.5,0,0,TAU); ctx.stroke(); ctx.restore(); } }
};
R.bouquetBounds = function(){
  const st=SFB.state, v=AS.vases[st.vaseId], o=R.vaseOrigin(v), K=SFB.KV;
  let b=[o[0]+v.body[0]*K,o[1]+v.body[1]*K,o[0]+v.body[2]*K,SFB.STAGE.BASE];
  st.stems.forEach(s=>{ const q=R.stemBounds(s,v); b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])]; });
  return b;
};

/* ---------- layout ---------- */
R.layout = function(W,H,mode,ins){
  ins=ins||{}; const room=AS.room; const RW=room.width, RH=room.height;
  const left=ins.left||0, right=ins.right||0, top=ins.top||0, bottom=ins.bottom||0;
  const cx = (left + (W-right))/2;
  const bs=Math.max(W/RW,H/RH);
  let bx = cx - RW*bs/2; bx=Math.min(0,Math.max(W-RW*bs,bx));
  const by = (H-RH*bs)/2;
  // vase sits just in front of the table centre (room y 1220); 1154 + ~86px front offset ≈ 1240
  const counterY = by + 1154*bs;
  const vaseCX = bx + RW*bs/2; // chandelier centre
  const baseY = counterY + Math.min(H*0.06, (H-counterY)*0.35);
  let s;
  if(mode==='fit'){
    const bb=R.bouquetBounds(); const ST=SFB.STAGE; const chand=by+330*bs; const topLim=Math.max(top,chand);
    const needUp = ST.BASE - Math.min(bb[1], ST.BASE-360);
    const halfW = Math.max(ST.CX-bb[0], bb[2]-ST.CX, 230);
    s = Math.min((baseY-topLim-8)/needUp, (Math.min(vaseCX-left, W-right-vaseCX)-14)/halfW, 2.0);
  } else {
    const halfAvail = Math.min(vaseCX-left, W-right-vaseCX)-8;
    s = Math.min((baseY-top-10)/760, halfAvail/380);
  }
  return { bg:{x:bx,y:by,s:bs}, stage:{x:vaseCX-SFB.STAGE.CX*s, y:baseY-SFB.STAGE.BASE*s, s}, counterY, baseY, vaseCX };
};
/* chandelier chain: drawn in code from the very top edge of the screen down to the chandelier's finial (room image px) */
SFB.ROOM = { chainX:1277, chainY:219, W:2560, H:1440 };
R.chainGeom = function(L){ const k=L.bg.s; return { x:L.bg.x+SFB.ROOM.chainX*k, y1:L.bg.y+SFB.ROOM.chainY*k, k }; };
R.drawChain = function(ctx,g,yTop,yBot){
  const k=g.k, p=30*k, w=15*k; let i=0;
  ctx.save(); ctx.beginPath(); ctx.rect(g.x-w*2,yTop,w*4,yBot-yTop); ctx.clip();
  ctx.lineCap='round'; ctx.shadowColor='rgba(110,50,30,0.38)'; ctx.shadowBlur=3*k; ctx.shadowOffsetY=1.5*k;
  for(let cy=g.y1+2*k-p*0.5; cy>yTop-p; cy-=p*0.78, i++){
    if(i%2===0){ // link seen face-on
      ctx.lineWidth=Math.max(1.4,w*0.2); ctx.strokeStyle='#b98433'; ctx.beginPath(); ctx.ellipse(g.x,cy,w/2,p*0.56,0,0,TAU); ctx.stroke();
      ctx.shadowColor='transparent'; ctx.lineWidth=Math.max(0.8,w*0.08); ctx.strokeStyle='#ffe9a6'; ctx.beginPath(); ctx.ellipse(g.x-w*0.06,cy-w*0.04,w/2-w*0.02,p*0.56-w*0.02,0,Math.PI*1.05,Math.PI*1.75); ctx.stroke();
      ctx.shadowColor='rgba(110,50,30,0.38)';
    } else {      // link seen edge-on
      const gr=ctx.createLinearGradient(g.x-w*0.16,0,g.x+w*0.16,0); gr.addColorStop(0,'#8e5f22'); gr.addColorStop(0.45,'#f6d77f'); gr.addColorStop(1,'#a8742c');
      ctx.fillStyle=gr; const bw=w*0.34, bh=p*0.92, r=bw/2; ctx.beginPath(); ctx.moveTo(g.x-bw/2+r,cy-bh/2); ctx.arcTo(g.x+bw/2,cy-bh/2,g.x+bw/2,cy+bh/2,r); ctx.arcTo(g.x+bw/2,cy+bh/2,g.x-bw/2,cy+bh/2,r); ctx.arcTo(g.x-bw/2,cy+bh/2,g.x-bw/2,cy-bh/2,r); ctx.arcTo(g.x-bw/2,cy-bh/2,g.x+bw/2,cy-bh/2,r); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
};
R.drawRoom = function(ctx,L,dpr){
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high';
  ctx.drawImage(AS.room,L.bg.x,L.bg.y,AS.room.width*L.bg.s,AS.room.height*L.bg.s);
  const g=R.chainGeom(L); R.drawChain(ctx,g,0,g.y1+4*g.k);
};
// the same chain redrawn on a small canvas that sits inside the top bar (so it visibly runs up through the bar to the page edge)
R.drawBarChain = function(cvs,L,barH){
  const g=R.chainGeom(L), W=Math.ceil(60*g.k)+8, dpr=SFB.view.dpr;
  cvs.style.left=(g.x-W/2)+'px'; cvs.style.width=W+'px'; cvs.style.height=barH+'px';
  cvs.width=Math.round(W*dpr); cvs.height=Math.round(barH*dpr);
  const c=cvs.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,barH);
  c.translate(W/2-g.x,0); R.drawChain(c,g,0,barH);
};
R.toStage = (L,x,y)=>[(x-L.stage.x)/L.stage.s,(y-L.stage.y)/L.stage.s];
R.toScreen = (L,x,y)=>[L.stage.x+x*L.stage.s, L.stage.y+y*L.stage.s];

/* ---------- export ---------- */
R.renderExport = function(W,H){
  const c=document.createElement('canvas'); c.width=W; c.height=H; const ctx=c.getContext('2d');
  const L=R.layout(W,H,'fit',{top:H*0.06,bottom:0});
  R.drawRoom(ctx,L,1);
  ctx.setTransform(L.stage.s,0,0,L.stage.s,L.stage.x,L.stage.y);
  R.drawBouquet(ctx,{static:true});
  ctx.setTransform(1,0,0,1,0,0);
  // caption: gold-jelly lettering (honey-gold body, bronze glow low in the letters, crisp glints, soft shadow)
  const fs=Math.round(H*0.04), txt='Mermaid Flower Shop', ty=Math.round(H*0.965), px=H/900;
  const lc=document.createElement('canvas'); lc.width=W; lc.height=Math.round(fs*1.8); const l=lc.getContext('2d'); const by=Math.round(fs*1.15); // baseline inside the strip
  l.font=`700 ${fs}px "Newsreader", Georgia, serif`; l.textAlign='center'; l.textBaseline='alphabetic';
  l.fillStyle='rgba(255,246,206,0.97)'; l.shadowColor='rgba(255,206,104,0.7)'; l.shadowOffsetY=3.6*px; l.shadowBlur=0; l.fillText(txt,W/2,by-1.5*px);   // wet glint on top edges + plum bottom sliver
  l.shadowColor='transparent'; l.save(); l.globalCompositeOperation='destination-out'; l.fillText(txt,W/2,by); l.restore();                          // body knocks out all but the slivers
  const body=l.createLinearGradient(0,by-fs*0.8,0,by+fs*0.22); [[0,'#f0b43e'],[0.28,'#dd9a22'],[0.56,'#c27a0f'],[0.82,'#9a5a08'],[1,'#6e3a04']].forEach(([o,c])=>body.addColorStop(o,c));
  l.fillStyle='#5c3406'; [[1,0],[-1,0],[0,1.4],[1,1],[-1,1],[0,-0.2]].forEach(([a,b])=>l.fillText(txt,W/2+a*1.2*px*1.6,by+b*1.2*px*1.6)); // bronze outline (offset copies)
  l.fillStyle=body; l.fillText(txt,W/2,by);
  l.save(); l.globalCompositeOperation='source-atop'; l.fillStyle='rgba(255,248,214,0.97)';           // tiny specular dots, only on the letters
  const m=l.measureText(txt).width, x0=W/2-m/2; [0.06,0.19,0.36,0.52,0.68,0.84,0.94].forEach((f,k)=>{ l.beginPath(); l.arc(x0+m*f,by-fs*(0.42+(k%2?0.05:0)),(k%2?1.0:1.3)*px*1.6,0,TAU); l.fill(); }); l.restore();
  ctx.save(); ctx.shadowColor='rgba(84,44,8,0.5)'; ctx.shadowBlur=3.5*px*1.6; ctx.shadowOffsetY=3*px*1.6; ctx.drawImage(lc,0,ty-by); ctx.restore();
  return c;
};
})();
