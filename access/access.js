/* Shimmering Isles — simulated Basic / Premium demo access (hub only, no real payments) */
(function(){
  var PLAN_KEY='si.access.plan';
  var LIMIT_KEY='si.access.dailyLimit';
  var PREMIUM_KEY='si.access.everPremium';
  var LIMITS=[3,5,10];
  var DEFAULT_LIMIT=3;

  function todayStamp(){
    var d=new Date();
    var m=String(d.getMonth()+1).padStart(2,'0');
    var day=String(d.getDate()).padStart(2,'0');
    return d.getFullYear()+'-'+m+'-'+day;
  }
  function playsKey(date){ return 'si.access.plays.'+(date||todayStamp()); }

  function read(key, fallback){
    try{
      var v=localStorage.getItem(key);
      return v==null?fallback:v;
    }catch(e){ return fallback; }
  }
  function write(key, value){
    try{ localStorage.setItem(key, String(value)); }catch(e){}
  }

  function getPlan(){
    var p=read(PLAN_KEY,'');
    return p==='basic'||p==='premium'?p:null;
  }
  function setPlan(plan){
    write(PLAN_KEY, plan);
    if(plan==='premium') write(PREMIUM_KEY,'1');
  }
  function getLimit(){
    var n=parseInt(read(LIMIT_KEY, String(DEFAULT_LIMIT)),10);
    return LIMITS.indexOf(n)>=0?n:DEFAULT_LIMIT;
  }
  function setLimit(n){
    if(LIMITS.indexOf(n)<0) n=DEFAULT_LIMIT;
    write(LIMIT_KEY, n);
  }
  function getUsed(){
    var n=parseInt(read(playsKey(),'0'),10);
    return isNaN(n)||n<0?0:n;
  }
  function setUsed(n){
    write(playsKey(), Math.max(0, n|0));
  }
  function remaining(){
    if(getPlan()==='premium') return Infinity;
    return Math.max(0, getLimit()-getUsed());
  }
  function isLocked(){
    return getPlan()==='basic' && remaining()<=0;
  }

  var ui={};
  var gateAnswer=0;
  var gateNext=null;
  var welcomeReplay=false;

  function el(tag, cls, html){
    var n=document.createElement(tag);
    if(cls) n.className=cls;
    if(html!=null) n.innerHTML=html;
    return n;
  }

  function mount(){
    var root=el('div','si-access');
    root.id='si-access';

    ui.pill=el('div','si-pill');
    ui.pill.id='si-access-pill';
    ui.pill.setAttribute('aria-live','polite');
    root.appendChild(ui.pill);

    ui.demo=el('div','si-demo');
    ui.demo.id='si-demo';
    ui.demoToggle=el('button','si-demo-toggle','Demo Controls');
    ui.demoToggle.type='button';
    ui.demoToggle.setAttribute('aria-expanded','false');
    ui.demoPanel=el('div','si-demo-panel');
    ui.demoPanel.innerHTML=
      '<h3>Demo Controls</h3>'+
      '<p class="hint">Simulated tester tools — no real payments.</p>'+
      '<div class="si-demo-grid">'+
        '<button type="button" data-act="toggle-plan" class="wide">Toggle Basic ↔ Premium</button>'+
        '<button type="button" data-act="one-left">Set 1 Play Left</button>'+
        '<button type="button" data-act="lockout">Trigger Lockout Now</button>'+
        '<button type="button" data-act="reset-plays" class="wide">Reset Today\'s Plays</button>'+
        '<button type="button" data-act="replay" class="wide">Replay Welcome Screen</button>'+
      '</div>'+
      '<div class="si-limit" id="si-limit-btns">'+
        '<button type="button" data-limit="3">3 / day</button>'+
        '<button type="button" data-limit="5">5 / day</button>'+
        '<button type="button" data-limit="10">10 / day</button>'+
      '</div>';
    ui.demo.appendChild(ui.demoPanel);
    ui.demo.appendChild(ui.demoToggle);
    root.appendChild(ui.demo);

    ui.overlay=el('div','si-overlay');
    ui.overlay.id='si-access-overlay';
    ui.modal=el('div','si-modal');
    ui.modal.setAttribute('role','dialog');
    ui.modal.setAttribute('aria-modal','true');
    ui.overlay.appendChild(ui.modal);
    root.appendChild(ui.overlay);

    document.body.appendChild(root);

    ui.demoToggle.addEventListener('click',function(){
      var open=ui.demo.classList.toggle('open');
      ui.demoToggle.setAttribute('aria-expanded', open?'true':'false');
      ui.demoToggle.textContent=open?'Hide Demo':'Demo Controls';
    });
    ui.demoPanel.addEventListener('click', onDemoClick);
    ui.overlay.addEventListener('click', function(e){
      if(e.target===ui.overlay && ui.overlay.dataset.dismiss==='1') hideModal();
    });

    decorateCards();
    refresh();
    if(!getPlan()) showWelcome(false);

    window.addEventListener('pageshow', function(){ refresh(); });
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) refresh(); });
    document.addEventListener('keydown', function(e){
      if(!ui.overlay.classList.contains('show')) return;
      if(e.key==='Enter' || e.key==='ArrowLeft' || e.key==='ArrowRight' || e.key===' '){
        e.stopPropagation();
      }
    }, true);
  }

  function decorateCards(){
    var cards=document.querySelectorAll('.card');
    for(var i=0;i<cards.length;i++){
      if(cards[i].querySelector('.si-lock')) continue;
      var badge=el('div','si-lock','<span class="ico">🔒</span><span class="lbl">Locked until tomorrow</span>');
      var frame=cards[i].querySelector('.frame')||cards[i];
      frame.appendChild(badge);
    }
  }

  function refresh(){
    var plan=getPlan();
    var locked=isLocked();
    var cards=document.querySelectorAll('.card');
    for(var i=0;i<cards.length;i++) cards[i].classList.toggle('si-locked', locked);
    var play=document.getElementById('play');
    if(play) play.classList.toggle('si-locked', locked);

    if(!plan){
      ui.pill.classList.remove('show','premium','locked');
    }else{
      ui.pill.classList.add('show');
      ui.pill.classList.toggle('premium', plan==='premium');
      ui.pill.classList.toggle('locked', locked);
      if(plan==='premium'){
        ui.pill.innerHTML='<span class="dot"></span><span>Premium • Unlimited ✨</span>';
      }else{
        var left=remaining();
        var lim=getLimit();
        ui.pill.innerHTML='<span class="dot"></span><span>Basic • '+left+'/'+lim+' plays left today</span>';
      }
    }

    var limBtns=ui.demoPanel.querySelectorAll('[data-limit]');
    var cur=getLimit();
    for(var j=0;j<limBtns.length;j++){
      limBtns[j].classList.toggle('on', parseInt(limBtns[j].getAttribute('data-limit'),10)===cur);
    }
  }

  function showModal(html, opts){
    opts=opts||{};
    ui.modal.className='si-modal'+(opts.narrow?' narrow':'');
    ui.modal.innerHTML=html;
    ui.overlay.dataset.dismiss=opts.dismiss?'1':'0';
    ui.overlay.classList.add('show');
    var closer=ui.modal.querySelector('[data-close]');
    if(closer) closer.addEventListener('click', hideModal);
  }
  function hideModal(){
    ui.overlay.classList.remove('show');
    ui.modal.innerHTML='';
  }

  function showWelcome(replay){
    welcomeReplay=!!replay;
    var close=replay?'<button type="button" class="si-close" data-close aria-label="Close">×</button>':'';
    showModal(
      close+
      '<div class="si-badge">Simulated Demo • No real charge</div>'+
      '<h2>Welcome to Shimmering Isles!</h2>'+
      '<p class="lead">Choose how you want to play today. Island exploring stays open either way.</p>'+
      '<div class="si-plans">'+
        '<button type="button" class="si-plan" data-plan="basic">'+
          '<span class="kicker">Free every day</span>'+
          '<strong>Basic Access (Free)</strong>'+
          '<p>Play free every day! Unlimited island exploring + daily mini-game plays. 100% ad-free, no card needed.</p>'+
          '<span class="cta">Start Basic</span>'+
        '</button>'+
        '<button type="button" class="si-plan premium" data-plan="premium">'+
          '<span class="kicker">Demo trial</span>'+
          '<strong>Premium Access (Demo Trial)</strong>'+
          '<p>Unlimited daily plays across every mini-game + all activities &amp; up to 3 kid profiles.</p>'+
          '<span class="cta">Ask a Grown-Up</span>'+
        '</button>'+
      '</div>',
      {dismiss:!!replay}
    );
    ui.modal.querySelector('[data-plan="basic"]').addEventListener('click', function(){
      setPlan('basic');
      hideModal();
      refresh();
    });
    ui.modal.querySelector('[data-plan="premium"]').addEventListener('click', function(){
      showGate(function(){ showUpgrade(); });
    });
  }

  function showLockout(){
    showModal(
      '<button type="button" class="si-close" data-close aria-label="Close">×</button>'+
      '<div class="si-badge">Daily plays used</div>'+
      '<h2>Daily Limit Reached</h2>'+
      '<p class="lead">You\'ve used all your free plays for today! Come back tomorrow for fresh plays, or ask a grown-up to unlock unlimited play.</p>'+
      '<div class="si-actions">'+
        '<button type="button" class="si-btn pink" data-act="tomorrow">Come Back Tomorrow</button>'+
        '<button type="button" class="si-btn gold" data-act="grownup">Ask a Grown-Up to Unlock</button>'+
      '</div>',
      {narrow:true, dismiss:true}
    );
    ui.modal.querySelector('[data-act="tomorrow"]').addEventListener('click', hideModal);
    ui.modal.querySelector('[data-act="grownup"]').addEventListener('click', function(){
      showGate(function(){ showUpgrade(); });
    });
  }

  function randInt(min,max){ return min+Math.floor(Math.random()*(max-min+1)); }
  function shuffle(arr){
    for(var i=arr.length-1;i>0;i--){
      var j=Math.floor(Math.random()*(i+1));
      var t=arr[i]; arr[i]=arr[j]; arr[j]=t;
    }
    return arr;
  }
  function newQuestion(){
    var a=randInt(3,9), b=randInt(3,9);
    gateAnswer=a*b;
    var choices=[gateAnswer];
    while(choices.length<4){
      var delta=randInt(1,8)*(Math.random()<.5?-1:1);
      var n=gateAnswer+delta;
      if(n>0 && choices.indexOf(n)<0) choices.push(n);
    }
    shuffle(choices);
    return {a:a,b:b,choices:choices};
  }

  function showGate(onSuccess){
    gateNext=onSuccess;
    renderGate();
  }
  function renderGate(){
    var q=newQuestion();
    var btns=q.choices.map(function(n){
      return '<button type="button" data-ans="'+n+'">'+n+'</button>';
    }).join('');
    showModal(
      '<button type="button" class="si-close" data-close aria-label="Close">×</button>'+
      '<div class="si-badge">For Grown-Ups</div>'+
      '<h2>Parental Gate</h2>'+
      '<p class="lead">Ask a grown-up to solve this so we know a parent is here.</p>'+
      '<div class="si-gate-q" id="si-gate-q">'+q.a+' × '+q.b+' = ?</div>'+
      '<div class="si-gate-choices">'+btns+'</div>'+
      '<div class="si-gate-type">'+
        '<input id="si-gate-input" inputmode="numeric" pattern="[0-9]*" maxlength="3" aria-label="Answer" placeholder="Type answer">'+
        '<button type="button" class="si-btn" data-act="submit-gate">Go</button>'+
      '</div>',
      {narrow:true, dismiss:true}
    );
    ui.modal.querySelector('.si-gate-choices').addEventListener('click', function(e){
      var b=e.target.closest('button[data-ans]');
      if(!b) return;
      checkGate(parseInt(b.getAttribute('data-ans'),10));
    });
    ui.modal.querySelector('[data-act="submit-gate"]').addEventListener('click', function(){
      var input=document.getElementById('si-gate-input');
      checkGate(parseInt(input && input.value,10));
    });
    var input=document.getElementById('si-gate-input');
    if(input){
      input.addEventListener('keydown', function(e){
        if(e.key==='Enter'){ e.preventDefault(); checkGate(parseInt(input.value,10)); }
      });
    }
  }
  function checkGate(n){
    if(n===gateAnswer){
      var next=gateNext; gateNext=null;
      if(next) next();
      return;
    }
    ui.modal.classList.remove('si-shake');
    void ui.modal.offsetWidth;
    ui.modal.classList.add('si-shake');
    setTimeout(renderGate, 280);
  }

  function showUpgrade(){
    showModal(
      '<button type="button" class="si-close" data-close aria-label="Close">×</button>'+
      '<div class="si-badge">DEMO SIMULATION — NO REAL CHARGE</div>'+
      '<h2>Unlock Premium</h2>'+
      '<p class="lead">This is a pretend upgrade for the Shimmering Isles demo. No card, no checkout, no real payment.</p>'+
      '<div class="si-prices">'+
        '<div class="si-price"><strong>$5.99/mo</strong><span>Monthly • 7-day free trial</span></div>'+
        '<div class="si-price best"><span class="tag">Best Value</span><strong>$49.99/yr</strong><span>Annual • sample price only</span></div>'+
      '</div>'+
      '<div class="si-actions">'+
        '<button type="button" class="si-btn gold" data-act="unlock">Simulate Unlock Premium</button>'+
        '<button type="button" class="si-btn" data-act="restore">Restore Purchases (Demo)</button>'+
      '</div>'+
      '<p class="si-note">Simulated Demo only. Nothing is billed.</p>',
      {dismiss:true}
    );
    ui.modal.querySelector('[data-act="unlock"]').addEventListener('click', unlockPremium);
    ui.modal.querySelector('[data-act="restore"]').addEventListener('click', restorePremium);
  }

  function unlockPremium(){
    setPlan('premium');
    refresh();
    showCelebrate();
  }
  function restorePremium(){
    if(read(PREMIUM_KEY,'')==='1' || getPlan()==='premium'){
      setPlan('premium');
      refresh();
      showCelebrate('Demo purchases restored!');
      return;
    }
    showModal(
      '<button type="button" class="si-close" data-close aria-label="Close">×</button>'+
      '<div class="si-badge">DEMO SIMULATION — NO REAL CHARGE</div>'+
      '<h2>No demo purchase yet</h2>'+
      '<p class="lead">Restore Purchases (Demo) did not find a simulated Premium unlock on this device.</p>'+
      '<div class="si-actions"><button type="button" class="si-btn" data-close>OK</button></div>',
      {narrow:true, dismiss:true}
    );
  }
  function showCelebrate(msg){
    showModal(
      '<div class="si-celebrate">'+
        '<div class="burst">✨🏝️✨</div>'+
        '<div class="si-badge">DEMO SIMULATION — NO REAL CHARGE</div>'+
        '<h2>'+(msg||'Premium unlocked!')+'</h2>'+
        '<p class="lead">Unlimited play is on for this demo. Have fun exploring every mini-game!</p>'+
        '<div class="si-actions"><button type="button" class="si-btn gold" data-close>Let\'s Play</button></div>'+
      '</div>',
      {narrow:true, dismiss:true}
    );
    setTimeout(function(){
      if(ui.overlay.classList.contains('show') && ui.modal.querySelector('.si-celebrate')) hideModal();
    }, 2200);
  }

  function onDemoClick(e){
    var lim=e.target.closest('[data-limit]');
    if(lim){
      setLimit(parseInt(lim.getAttribute('data-limit'),10));
      refresh();
      return;
    }
    var btn=e.target.closest('[data-act]');
    if(!btn) return;
    var act=btn.getAttribute('data-act');
    if(act==='toggle-plan'){
      setPlan(getPlan()==='premium'?'basic':'premium');
      refresh();
    }else if(act==='one-left'){
      setPlan('basic');
      setUsed(Math.max(0, getLimit()-1));
      refresh();
    }else if(act==='lockout'){
      setPlan('basic');
      setUsed(getLimit());
      refresh();
    }else if(act==='reset-plays'){
      setUsed(0);
      refresh();
    }else if(act==='replay'){
      showWelcome(true);
    }
  }

  function consumePlay(){
    if(!getPlan()){
      showWelcome(false);
      return false;
    }
    if(getPlan()==='premium') return true;
    if(remaining()<=0){
      showLockout();
      return false;
    }
    setUsed(getUsed()+1);
    refresh();
    return true;
  }

  window.SIAccess={
    consumePlay:consumePlay,
    refresh:refresh,
    getState:function(){
      return {
        plan:getPlan(),
        dailyLimit:getLimit(),
        used:getUsed(),
        remaining:remaining()===Infinity?'unlimited':remaining(),
        date:todayStamp(),
        locked:isLocked()
      };
    }
  };

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
