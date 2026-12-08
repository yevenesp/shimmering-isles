/* Original boutique sounds, synthesized live with WebAudio (no recorded or third-party audio). */
(function(){
'use strict';
const SFB = window.SFB;
const A = SFB.Audio = { ctx:null, master:null, muted:false, noise:null };
A.muted = SFB.Storage.get ? (SFB.Storage.get(SFB.MUTE_KEY)==='1') : false;
A.init = function(){
  if(A.ctx) { if(A.ctx.state==='suspended') A.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
  A.ctx = new AC();
  A.master = A.ctx.createGain(); A.master.gain.value = A.muted?0:0.9;
  // gentle room reverb made from a synthetic impulse
  const conv = A.ctx.createConvolver(); const len=A.ctx.sampleRate*1.6; const ir=A.ctx.createBuffer(2,len,A.ctx.sampleRate);
  for(let c=0;c<2;c++){ const d=ir.getChannelData(c); for(let i=0;i<len;i++){ d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)*0.5; } }
  conv.buffer=ir; const wet=A.ctx.createGain(); wet.gain.value=0.22; A.master.connect(A.ctx.destination); A.master.connect(conv); conv.connect(wet); wet.connect(A.ctx.destination);
  const nb=A.ctx.createBuffer(1,A.ctx.sampleRate*1,A.ctx.sampleRate); const nd=nb.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1; A.noise=nb;
  if(A.ctx.state==='suspended') A.ctx.resume();
};
A.setMuted = function(m){ A.muted=m; SFB.Storage.set(SFB.MUTE_KEY, m?'1':'0'); if(A.master) A.master.gain.setTargetAtTime(m?0:0.9, A.ctx.currentTime, 0.02); SFB.emit('mute',m); };
function ready(){ return A.ctx && !A.muted && A.ctx.state!=='closed'; }
function tone(freq,t0,dur,{type='sine',gain=0.08,attack=0.004,detune=0,dest=null}={}){
  const c=A.ctx, o=c.createOscillator(), g=c.createGain();
  o.type=type; o.frequency.value=freq; o.detune.value=detune;
  g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(gain,t0+attack); g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  o.connect(g); g.connect(dest||A.master); o.start(t0); o.stop(t0+dur+0.05);
}
function noise(t0,dur,{freq=3000,q=0.8,gain=0.06,type='bandpass',env=null}={}){
  const c=A.ctx, s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain();
  s.buffer=A.noise; s.loop=true; f.type=type; f.frequency.value=freq; f.Q.value=q;
  g.gain.setValueAtTime(0,t0);
  if(env){ env(g.gain,t0,gain); } else { g.gain.linearRampToValueAtTime(gain,t0+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t0+dur); }
  s.connect(f); f.connect(g); g.connect(A.master); s.start(t0, Math.random()*0.5); s.stop(t0+dur+0.05);
  return f;
}
A.tap = function(){ if(!ready()) return; const t=A.ctx.currentTime; tone(1046,t,0.12,{gain:0.05}); tone(1568,t+0.005,0.09,{gain:0.025,type:'triangle'}); };
A.rustle = function(){ if(!ready()) return; const t=A.ctx.currentTime;
  const f=noise(t,0.42,{freq:2600,q:0.7,gain:0.05,env:(g,t0,gn)=>{ for(let i=0;i<6;i++){ const tt=t0+i*0.06+Math.random()*0.02; g.linearRampToValueAtTime(gn*(0.5+Math.random()*0.5),tt+0.012); g.linearRampToValueAtTime(gn*0.12,tt+0.05);} g.exponentialRampToValueAtTime(0.0001,t0+0.42);} });
  f.frequency.setValueAtTime(1800,t); f.frequency.linearRampToValueAtTime(4200,t+0.4);
  tone(523,t+0.03,0.25,{gain:0.02});
};
A.ceramic = function(){ if(!ready()) return; const t=A.ctx.currentTime;
  [[1870,0.05,0.9],[2973,0.035,0.7],[4410,0.022,0.5],[6020,0.012,0.35],[2410,0.018,0.6]].forEach(([f,g,d])=>tone(f*(1+Math.random()*0.004),t,d,{gain:g,attack:0.002}));
  noise(t,0.03,{freq:5000,q:1.5,gain:0.03});
};
A.ribbon = function(){ if(!ready()) return; const t=A.ctx.currentTime;
  const f=noise(t,0.35,{freq:900,q:0.6,gain:0.035}); f.frequency.linearRampToValueAtTime(3200,t+0.3);
  tone(1318,t+0.12,0.5,{gain:0.03}); tone(1975,t+0.16,0.5,{gain:0.02});
};
A.paint = function(){ if(!ready()) return; const t=A.ctx.currentTime; noise(t,0.22,{freq:1400,q:0.5,gain:0.025,type:'lowpass'}); };
A.stamp = function(){ if(!ready()) return; const t=A.ctx.currentTime; tone(784,t,0.15,{gain:0.05}); tone(1175,t+0.05,0.2,{gain:0.03}); };
A.poof = function(){ if(!ready()) return; const t=A.ctx.currentTime; tone(880,t,0.08,{gain:0.035}); tone(587,t+0.05,0.12,{gain:0.035}); tone(1320,t+0.12,0.1,{gain:0.02}); tone(1760,t+0.17,0.12,{gain:0.015}); };
A.remove = function(){ if(!ready()) return; const t=A.ctx.currentTime; tone(660,t,0.12,{gain:0.04}); tone(440,t+0.06,0.16,{gain:0.035}); };
A.sparkle = function(){ if(!ready()) return; const t=A.ctx.currentTime; [2093,2637,3136,3951,4186].forEach((f,i)=>tone(f,t+i*0.045,0.35,{gain:0.018})); };
A.musicBox = function(){ if(!ready()) return; const t=A.ctx.currentTime+0.05;
  // original 8-note phrase in C major, music-box timbre (sine + bright partial, fast attack, long decay)
  const notes=[[72,0],[76,0.22],[79,0.44],[84,0.66],[83,0.98],[79,1.2],[81,1.42],[84,1.7]];
  notes.forEach(([m,dt])=>{ const f=440*Math.pow(2,(m-69)/12); tone(f,t+dt,1.3,{gain:0.06,attack:0.003}); tone(f*2,t+dt,0.6,{gain:0.018,attack:0.002}); tone(f*4.2,t+dt,0.18,{gain:0.008,attack:0.001}); });
  [60,64,67].forEach((m,i)=>{ const f=440*Math.pow(2,(m-69)/12); tone(f,t+1.7+i*0.02,1.8,{gain:0.025}); });
};
})();
