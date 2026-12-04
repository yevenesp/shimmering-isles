/* Shimmering Flower Boutique - core: namespace, state, storage, history */
(function(){
'use strict';
const SFB = window.SFB = window.SFB || {};
SFB.VERSION = 1;
SFB.STORE_KEY = 'sfb-boutique-v1';
SFB.MUTE_KEY = 'sfb-boutique-mute';
SFB.clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
SFB.lerp = (a,b,t)=>a+(b-a)*t;
SFB.rand = (a,b)=>a+Math.random()*(b-a);
SFB.uid = ()=>'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
SFB.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (window.matchMedia){ try{ window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{SFB.reducedMotion=e.matches; SFB.requestRender&&SFB.requestRender();}); }catch(e){} }

/* ---------- storage with graceful fallback ---------- */
const Storage = SFB.Storage = {
  ok: false,
  init(){
    try{ const k='__sfb_test'; localStorage.setItem(k,'1'); localStorage.removeItem(k); this.ok=true; }
    catch(e){ this.ok=false; }
    return this.ok;
  },
  get(key){ if(!this.ok) return null; try{ return localStorage.getItem(key); }catch(e){ return null; } },
  set(key,val){ if(!this.ok) return false; try{ localStorage.setItem(key,val); return true; }catch(e){ SFB.onStorageFull && SFB.onStorageFull(e); return false; } },
  remove(key){ if(!this.ok) return; try{ localStorage.removeItem(key); }catch(e){} }
};

/* ---------- game state ---------- */
SFB.defaultState = function(){
  return { v:SFB.VERSION, vaseId:7, stems:[], ribbon:null, deco:{}, seenIntro:false };
};
SFB.state = SFB.defaultState();
SFB.ui = { screen:'boutique', material:'flowers', flowerCat:'roses', selected:null, adjustOpen:false,
           tool:'brush', brushType:'round', color:'#f2a7b5', brush:1, stamp:null };

function cloneState(s){ return JSON.parse(JSON.stringify(s)); }
SFB.cloneState = cloneState;

/* ---------- autosave ---------- */
let saveTimer=null;
SFB.saveNow = function(){
  clearTimeout(saveTimer); saveTimer=null;
  if(!Storage.ok) return;
  const payload = { state:SFB.state, ui:{ screen:SFB.ui.screen==='finish'?'boutique':SFB.ui.screen, material:SFB.ui.material, flowerCat:SFB.ui.flowerCat }, savedAt:Date.now() };
  Storage.set(SFB.STORE_KEY, JSON.stringify(payload));
};
SFB.scheduleSave = function(){ clearTimeout(saveTimer); saveTimer=setTimeout(SFB.saveNow,250); };
SFB.loadSaved = function(){
  const raw = Storage.get(SFB.STORE_KEY);
  if(!raw) return false;
  try{
    const p = JSON.parse(raw);
    if(!p || !p.state || p.state.v!==SFB.VERSION) return false;
    SFB.state = Object.assign(SFB.defaultState(), p.state);
    if(p.ui){ SFB.ui.screen = p.ui.screen==='studio'?'studio':'boutique'; SFB.ui.material=p.ui.material||'flowers'; SFB.ui.flowerCat=p.ui.flowerCat||'roses'; }
    return true;
  }catch(e){ return false; }
};

/* ---------- undo / redo (snapshot history) ---------- */
const History = SFB.History = {
  stack:[], index:-1, max:80, floor:0,
  reset(){ this.stack=[JSON.stringify(SFB.state)]; this.index=0; this.floor=0; SFB.emit('history'); },
  commit(label){
    const snap = JSON.stringify(SFB.state);
    if(this.stack[this.index]===snap) return false;
    this.stack.length = this.index+1;
    this.stack.push(snap);
    if(this.stack.length>this.max){ this.stack.shift(); this.floor=Math.max(0,this.floor-1); }
    this.index = this.stack.length-1;
    this.lastLabel=label;
    SFB.scheduleSave();
    SFB.emit('history'); SFB.emit('state', {label});
    return true;
  },
  canUndo(){ return this.index>this.floor; },
  canRedo(){ return this.index<this.stack.length-1; },
  undo(){ if(!this.canUndo()) return false; this.index--; this._restore(); return true; },
  redo(){ if(!this.canRedo()) return false; this.index++; this._restore(); return true; },
  _restore(){
    SFB.state = JSON.parse(this.stack[this.index]);
    if(SFB.ui.selected && !SFB.state.stems.find(s=>s.id===SFB.ui.selected)) SFB.ui.selected=null;
    SFB.scheduleSave();
    SFB.emit('history'); SFB.emit('state',{label:'restore'});
  }
};

/* ---------- tiny event bus ---------- */
const listeners={};
SFB.on=(ev,fn)=>{ (listeners[ev]=listeners[ev]||[]).push(fn); };
SFB.emit=(ev,data)=>{ (listeners[ev]||[]).forEach(fn=>{ try{ fn(data); }catch(e){ console.error(e); } }); };
})();
(function(){ SFB.Storage.init(); })();
