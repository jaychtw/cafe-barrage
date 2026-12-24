/* Café Barrage • simulation and playfield rendering.
   All positions are in 540 × 880 world pixels. The back bow is the player origin. */
const Game = (() => {
  "use strict";
  const W = 540, H = 880, PI = Math.PI, TAU = PI * 2, CORE = 4.2;
  const SHOT = ['#ff61ae','#35eaff','#ffae35','#80e8ff','#ff594a'];
  const CANDY = ['#27ddff','#ffce3c','#ff4c91','#56ffb8','#bb85ff','#ff8956'];
  const EDGE = ['#0d3188','#8a340e','#9d0042','#005861','#580aaa','#932712'];
  const SPEED = [342,387,295,340,424];
  const FIRE = [0.099,0.124,0.325,0.105,0.21];
  const FOCUS = [0.082,0.05,0.353,0.091,0.196];
  const ENEMY_SIZE = [70,72,86,85,108,141];
  const ENEMY_RADIUS = [22,24,31,29,37,51];
  const ENEMY_HP = [9,12,31,25,63,173];
  const PET_COLOR = ['#6ff4ff','#f6c8ff','#ffe56d','#ff9c75'];
  const DEFAULT_PILOT = {w:76,h:96,anchorX:30,anchorY:69,muzzleX:53,muzzleY:4};
  const copy = {
    graze:['GRAZE!','擦彈！','かすり！','擦弹！'],
    power:['POWER UP','火力提升','パワーアップ','火力提升'],
    max:['MAX POWER','火力全開','パワー全開','火力全开'],
    pet:['RESCUED!','救援成功！','救出成功！','救援成功！'],
    jumbo:['JUMBO!','巨大合體！','合体！','巨大合体！'],
    rush:['RUSH HOUR','尖峰時段','ラッシュアワー','高峰时段'],
    close:['POINT BLANK','零距離','接近ボーナス','零距离'],
    clear:['PERFECT!','無傷！','ノーミス！','无伤！']
  };
  const clamp = (x,a,b) => x<a ? a : x>b ? b : x;
  const mix = (a,b,q) => a + (b-a)*q;
  const sqDist = (x,y,t) => (x-t.x)**2+(y-t.y)**2;
  const circ = (c,x,y,r,fill) => {
    c.beginPath(); c.arc(x,y,r,0,TAU); c.fillStyle=fill; c.fill();
  };
  function ring(c,x,y,r,color,w=2,from=0,to=TAU){
    c.beginPath(); c.arc(x,y,r,from,to); c.strokeStyle=color; c.lineWidth=w; c.stroke();
  }
  function star(c,x,y,r,color,n=4) {
    c.beginPath();
    for(let i=0;i<n*2;i++){
      let a=(i/n-.5)*PI, k=i%2?.38:1;
      c.lineTo(x+Math.cos(a)*r*k,y+Math.sin(a)*r*k);
    }
    c.closePath(); c.fillStyle=color; c.fill();
  }
  function heart(c,x,y,r,color) {
    c.beginPath(); c.moveTo(x,y+r);
    c.bezierCurveTo(x-r*2,y-r*.36,x-r*.7,y-r*1.55,x,y-r*.56);
    c.bezierCurveTo(x+r*.7,y-r*1.55,x+r*2,y-r*.36,x,y+r);
    c.fillStyle=color; c.fill();
  }
  function beam(c,x,y,x2,y2,r,color,alpha=1) {
    const a = c.globalAlpha;
    c.beginPath(); c.moveTo(x,y); c.lineTo(x2,y2);
    c.strokeStyle=color; c.globalAlpha=a*.18*alpha; c.lineWidth=r*2.1; c.stroke();
    c.globalAlpha=a*alpha; c.lineWidth=r; c.stroke();
    c.strokeStyle='#fffbff'; c.lineWidth=r*.44; c.stroke();
    c.globalAlpha=a;
  }
  // Convert a bolt and its highlight to a single cached blit for dense bullet patterns.
  const orbs = [];
  function orb(color) {
    if(orbs[color]) return orbs[color];
    let b=document.createElement('canvas'); b.width=b.height=56;
    const c=b.getContext('2d'), col=CANDY[color], rim=EDGE[color];
    const g=c.createRadialGradient(28,28,12,28,28,28);
    g.addColorStop(0,col+'ab'); g.addColorStop(1,col+'00');
    circ(c,28,28,28,g);
    circ(c,28,28,18,'#171432');
    circ(c,28,28,16.6,rim);
    circ(c,28,28,14.5,col);
    circ(c,28,28,10.5,'#fffbe9');
    circ(c,30,30,8.9,col+'9d');
    circ(c,24,23,6,'white'); circ(c,34,35,1.9,'white');
    return orbs[color]=b;
  }

  // Seeded wave geometry keeps a stage learnable. Cosmetic randomness cannot alter it.
  function formations(s,mode,seed) {
    const q=[];
    const wave=(at,type,x,vx,vy,style='line',amp=0,freq=1,phase=0,life=0,payload=-1)=>{
      q.push({at,type,x,y:-ENEMY_SIZE[type]*.55,vx,vy,style,amp,freq,phase,life,payload});
    };
    function train(at,side,len,type=0,speed=128,sway=85,spacing=.33) {
      for(let i=0;i<len;i++) wave(at+i*spacing,type,270+side*110,0,speed,'sine',sway,1.52,-side*.8);
    }
    function chevron(at,mid,n,type=0,speed=98,gap=65) {
      for(let i=-n;i<=n;i++) wave(at+Math.abs(i)*.31,i?type:Math.min(4,type+2),mid+i*gap,0,speed,'sine',23,1.35,i*.15);
    }
    function crossing(at,side,len,type=1,speed=113){
      for(let i=0;i<len;i++) wave(at+i*.41,type,270+side*220,-side*speed,106,'cross',26,2.5,i*.12);
    }
    function columns(at,n,type=0,reverse=false){
      for(let i=0;i<n;i++) wave(at+(reverse?n-1-i:i)*.24,type,W*(i+1)/(n+1),0,130+s*7,'line');
    }
    function anchor(at,x,type=4,life=5,amp=36){
      wave(at,type,x,0,196,'hover',amp,1.35,x*.045,life);
    }
    function supply(at,side,pet){
      const e={at,type:6,x:270+side*335,y:196,vx:-side*105,vy:0,style:'supply',amp:56,freq:1.44,phase:0,life:7,payload:pet};
      q.push(e);
    }
    const d=s%2?-1:1, level=s+mode;
    if(s===0){
      chevron(.12,270,2,0,126,73);
      train(3.0,-1,4,0,141,75);
      train(4.55,1,4,0,142,79);
      crossing(8.4,1,5);
      chevron(11.8,270,3);
      anchor(15.5,110); anchor(15.5,430);
      train(16.6,-1,5,1,145,133);
      train(19.1,1,5,0,154,133);
      columns(23.2,5,1,true);
      chevron(26.1,202,2,1);
      crossing(28.1,-1,5);
      anchor(31.1,270,5,6.2,112);
      train(32.1,-1,4); train(34.3,1,4);
      crossing(39.0,1,5); crossing(40.5,-1,5);
      chevron(43.4,270,3,1,127);
      columns(46.2,4);
    } else if(s===1) {
      crossing(.2,-1,6); crossing(1.9,1,6);
      anchor(4.2,270,4,4,130);
      columns(6.25,4,0,true);
      train(9.45,-1,7,1,124,93); train(11.1,1,7,0,138);
      anchor(14.4,125,5,5.3,36); anchor(15.6,418,4);
      crossing(17.4,1,5); crossing(19.5,-1,6);
      chevron(23.15,170,2,1); chevron(25.2,380,2);
      columns(28.3,5,2);
      anchor(31.2,270,5,7,98);
      columns(33.55,5,0,true); columns(35.2,5,1);
      crossing(39.1,-1,7); crossing(39.8,1,7);
      anchor(42.2,118,4,4); anchor(42.2,422,4,4);
      train(44.4,1,6,1,155,129);
    } else if(s===2){
      for(let i=0;i<4;i++) chevron(.18+i*2.4,270+(i%2?81:-81),2,i%2,141,71);
      train(10.6,-1,7,1,168); train(11.5,1,7,1,168);
      anchor(14.8,270,5,5.3,159);
      crossing(16.6,1,6,3); crossing(20,-1,6,1);
      columns(22,6,0,true); columns(24,6,1);
      anchor(27.3,114); anchor(27.3,426);
      chevron(29.2,270,2,2,113);
      crossing(32.2,1,8,0); crossing(34.3,-1,6,3);
      anchor(37.8,153,5,6); anchor(39.2,390,5,6);
      chevron(40.4,270,3,0,153);
      chevron(43.6,270,3,1,158); columns(46.4,5,1,true);
    } else if(s===3) {
      for(let i=0;i<4;i++) columns(.2+i*2.35,5+i%2,[1,0,2,1][i],i%2);
      anchor(9.4,270,5,5.8,160);
      crossing(11,1,7); crossing(12.4,-1,7);
      train(16,-1,6,3,152); train(17,1,6,0,172);
      anchor(20.4,106); anchor(20.4,434); columns(22.4,4,2,true);
      chevron(25,270,3,1,166); columns(28,6);
      crossing(30,-1,6,3); crossing(32,1,7);
      anchor(35.1,270,5,7,138); anchor(36.8,112); anchor(37.6,428);
      train(39.6,-1,6,0,165,127); train(41.35,1,6,1,154,136);
      columns(44.1,6,2,true); columns(46.3,6,0);
    } else {
      chevron(.18,270,3,2,140);
      train(2.5,-1,8,1,168); train(3.6,1,8,1,168);
      anchor(7.8,124,5,5.2); anchor(8.3,416,4,5.4);
      chevron(10.2,270,3,0,171);
      crossing(13.8,-1,5,3); crossing(15.4,1,7);
      for(let i=0;i<3;i++) columns(18.3+i*2,6,[1,0,2][i],i%2);
      anchor(24.8,270,5,5.4,135);
      chevron(26,184,2,0,153); chevron(27.55,356,2,1,146);
      train(30.1,1,6,3,172); train(31,-1,6,3,171);
      crossing(34.7,-1,8,1); crossing(35.1,1,8,1);
      anchor(38.6,140,5,6.6); anchor(38.6,400,5,6.6);
      columns(40.3,5); columns(41.4,5,1,true);
      chevron(44,270,3,2,141); columns(46.5,5);
    }
    // A three-of-a-kind opportunity on every route. Skip a capsule to keep an older pet.
    const a=(seed+s)%4, b=(a+1+s%3)%4;
    const order = s%2 ? [a,a,a,b,(a+2)%4] : [b,(a+2)%4,a,a,a];
    for(let i=0;i<5;i++) supply([5.6,14.9,23.6,32.4,41.8][i],(i%2?1:-1)*d,order[i]);
    if(level>=4 && mode>0) { columns(6.7,4,0,true); train(25.8,d,4,0,173,92); }
    if(mode===2) { crossing(12.55,-d,4); columns(37.4,5,0); }
    return q.sort((a,b)=>a.at-b.at);
  }

  class Game {
    constructor(maid=0,difficulty=1,hooks={}) {
      this.hooks=hooks;
      this.maid=maid; this.difficulty=difficulty; this.stage=0;
      this.pilot=typeof PILOTS!=='undefined'?PILOTS[maid]:DEFAULT_PILOT;
      this.lives=[5,4,3][difficulty]; this.bombs=difficulty===2?2:3;
      this.score=0; this.power=1; this.powerXP=0; this.chain=0; this.maxChain=0;
      this.gauge=0; this.rush=0; this.grazes=0; this.kills=0; this.rescues=0;
      this.continues=0; this.pets=[]; this.serial=0;
      this.seed=Math.floor(Math.random()*4);
      this.startStage();
    }
    startStage(){
      this.t=0; this.x=270; this.y=726; this.lean=0; this.shake=0;
      this.dead=false; this.cleared=false; this.ending=0; this.stageHits=0;
      this.chain=this.chainTime=this.rush=0;
      this.focus=false; this.invuln=1.3; this.recoil=0;
      this.fireCD=0; this.droneCD=0; this.beam=0;
      this.special=0; this.specialTick=0; this.carpet=[];
      this.particles=[]; this.pulses=[]; this.labels=[];
      this.bullets=[]; this.shots=[]; this.drops=[]; this.enemies=[];
      this.boss=null; this.warned=false;
      this.schedule=formations(this.stage,this.difficulty,this.seed);
      this.supplies=this.schedule.filter(q=>q.type===6);
      this.signal=null;
      this.wave=0; this.grazeCD=0; this.grazeFlash=0;
      this.sfxTimers={}; this.lastCoin=0; this.closeTimer=0;
      for (const pet of this.pets) { pet.x=this.x; pet.y=this.y; pet.cd=0; pet.shield=pet.jumbo?7:3; }
    }
    nextStage(){
      if(this.stage>=4)return;
      this.stage++;
      this.lives=Math.min(5,this.lives+1);
      this.bombs=Math.min(4,Math.max(this.bombs+1,this.difficulty===2?2:3));
      this.startStage();
    }
    continue(){
      if(!this.dead)return;
      this.dead=false; this.continues++;
      this.score=0; this.chain=0; this.chainTime=0;
      this.lives=[5,4,3][this.difficulty]; this.bombs=this.difficulty===2?2:3;
      this.x=270; this.y=735; this.invuln=3.2;
      this.cancel(false); this.burst(this.x,this.y,'#acefff',24);
    }
    event(id,value){ this.hooks.event?.(id,value); }
    sfx(id,delay=0) {
      if(this.isPreview || (this.sfxTimers[id]||0)>this.t)return;
      this.sfxTimers[id]=this.t+delay;
      this.hooks.sfx?.(id);
    }
    say(id,x,y,color='#ffeffc',ttl=.74,size=20){
      const lang=this.hooks.lang?.()||0;
      const text=copy[id]?.[lang]||id;
      if(this.labels.length>9)this.labels.shift();
      this.labels.push({text,x:clamp(x,55,485),y:clamp(y,92,832),color,ttl,life:ttl,size});
    }
    addScore(points){
      const gain=Math.round(points*(1+Math.min(this.chain,128)/22));
      this.score+=gain;
      return gain;
    }
    combo(n=1) {
      this.chain=Math.min(128,this.chain+n);
      this.maxChain=Math.max(this.chain,this.maxChain);
      this.chainTime=1;
    }
    pulse(x,y,color,r=65,ttl=.29){
      if(this.pulses.length>60)this.pulses.shift();
      this.pulses.push({x,y,color,r,ttl,life:ttl});
    }
    burst(x,y,color='#ffbdee',count=14){
      if(this.reduced)count=Math.ceil(count*.32);
      for(let i=0;i<count && this.particles.length<225;i++){
        const a=TAU*Math.random(), s=44+Math.random()*244;
        this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,
          life:.17+Math.random()*.32,color:i%4===1?'#fffdec':i%4===3?'#ffda75':color,
          angle:a,size:2+Math.random()*6,kind:i%3});
      }
    }
    bullet(x,y,vx,vy,color=0,r=6,options={}){
      if(this.bullets.length>730)return;
      const b={x,y,vx,vy,color,r,bounce:0,turn:0,accel:0,age:0,grazed:false,...options};
      if(this.rush>0 && this.rush>7.65) {
        this.drop(x,y,'coin',true); return b;
      }
      this.bullets.push(b); return b;
    }
    cancel(tips=true){
      const n=this.bullets.length, interval=Math.max(1,Math.ceil(n/92));
      for(let i=0;i<n;i++){
        const b=this.bullets[i];
        if(i%interval===0){
          if(tips)this.drop(b.x,b.y,'coin',true);
          else if(i%3===0)this.burst(b.x,b.y,CANDY[b.color],2);
        }
      }
      this.bullets.length=0;
    }
    drop(x,y,id='coin',magnet=false){
      if(this.drops.length>=180){ if(id==='coin'){this.addScore(100); return;} this.drops.shift(); }
      const a=Math.random()*TAU;
      this.drops.push({x,y,id,vx:Math.cos(a)*91,vy:-55+Math.sin(a)*97,age:0,magnet});
    }
    medals(x,y,n=6){
      for(let i=0;i<n;i++) this.drop(x+(Math.random()-.5)*51,y+(Math.random()-.5)*38,'coin',true);
    }
    spawn(type,x,y,vx=0,vy=122,config={}){
      const radius=type===6?41:ENEMY_RADIUS[type];
      const hp=type===6?28:ENEMY_HP[type]*(1+this.stage*.125)*[.78,1,1.15][this.difficulty];
      const id=++this.serial;
      const e={type,x,y,vx,vy,ox:x,oy:y,r:radius,hp,maxHp:hp,id,age:0,style:'line',flash:0,
        cd:.64+(id%7)*.119,shots:0,bank:0,...config};
      this.enemies.push(e); return e;
    }
    enemiesStep(dt){
      if(this.supplies.length && this.supplies[0].at-this.t<=1.02){
        this.signal=this.supplies.shift();
        this.event('ufo',this.signal.payload);
      }
      if(this.signal && this.t>=this.signal.at+.69)this.signal=null;
      while(this.wave<this.schedule.length && this.schedule[this.wave].at<=this.t){
        const q=this.schedule[this.wave++];
        this.spawn(q.type,q.x,q.y,q.vx,q.vy,q);
      }
      if(!this.warned && this.t>=51.55){
        this.warned=true; this.event('warning'); this.sfx('danger');
        this.cancel(true);
        for(const e of this.enemies)e.retreat=true;
        for(const d of this.drops)d.magnet=true;
      }
      if(!this.boss && this.t>=54.05) this.boss=new Boss(this);
      for(let i=this.enemies.length-1;i>=0;i--){
        const e=this.enemies[i], t=(e.age+=dt), lastX=e.x;
        e.flash=Math.max(0,e.flash-dt);
        if(e.retreat){ e.y-=dt*515; }
        else if(e.style==='hover'){
          e.x=e.ox+e.amp*Math.sin(t*e.freq+e.phase);
          e.y=e.oy+Math.min(t,1.35)*e.vy+Math.sin(t*2)*17;
          if(t>e.life) e.retreat=true;
        } else {
          e.x=e.ox+t*e.vx;
          e.y=e.oy+t*e.vy;
          if(e.style==='sine')e.x+=Math.sin(t*e.freq+e.phase)*e.amp;
          if(e.style==='cross'||e.style==='supply')e.y+=Math.sin(t*e.freq+e.phase)*e.amp;
        }
        e.bank=mix(e.bank,clamp((e.x-lastX)/dt/950,-.23,.23),dt*8);
        if(e.y>971 || e.x<-90 || e.x>630 || e.y<-101 || e.hp<=0) {
          this.enemies.splice(i,1); continue;
        }
        if(e.type===6||e.retreat)continue;
        e.cd-=dt;
        if(e.y<=40 || e.y>=605 || e.y>=this.y+24 || sqDist(e.x,e.y,this)<=118*118){
          e.cd=Math.max(.29,e.cd);
        }else if(e.cd<=0){
          this.enemyFire(e);
        }
        if(sqDist(e.x,e.y,this)<(e.r*.87+CORE)**2)this.hurt();
      }
      this.boss?.update(dt);
      if(this.boss?.ready && sqDist(this.x,this.y,this.boss)<(this.boss.r*.89+CORE)**2)this.hurt();
    }
    enemyFire(e){
      const x=e.x, y=e.y+e.r*.42, a=Math.atan2(this.y-y,this.x-x);
      const speed=(132+this.stage*12)*[.79,1,1.16][this.difficulty];
      const n=e.shots++, more=this.difficulty===2?2:0;
      const arc=(angle,count,spacing,velocity,color,r=6,turn=0)=>{
        for(let j=0;j<count;j++){
          const d=angle+spacing*(j-(count-1)/2);
          this.bullet(x,y,velocity*Math.cos(d),velocity*Math.sin(d),color,r,{turn});
        }
      };
      switch(e.type){
        case 0: arc(a,1,0,speed,0); e.cd=2.4; break;
        case 1: arc(PI/2+Math.sin(e.id)*.21,3,.37,speed*.96,1); e.cd=2.18; break;
        case 2:
          arc(a,3+more,.21,speed*1.12,2,6);
          if(this.stage>1)arc(a,2,.32,speed*.81,0);
          e.cd=1.69; break;
        case 3:
          arc(PI/2,5+more,.31,speed,3,6,(n%2?1:-1)*.16);
          e.cd=1.58; break;
        case 4:
          arc(PI/2,7+more,.32,speed*.86,n%2?1:0,6,(e.id%2?1:-1)*.135);
          arc(a,1,0,speed*1.27,2,8); e.cd=1.28; break;
        case 5: {
          const count=13+this.stage+more;
          arc(PI/2+.14*n,count,TAU/count,speed*.84,n%2?1:4,6,n%2?.17:-.17);
          if(n%2===1)arc(a,3,.25,speed*1.23,0,7);
          e.cd=.87; break;
        }
      }
      e.cd*= [1.45,1,.86][this.difficulty];
    }
    rescue(e) {
      const type=e.payload;
      this.rescues++; this.combo(4); this.addScore(1700);
      const pet={type,x:e.x,y:e.y,cd:.1,shield:3,jumbo:false,phase:this.rescues*2.4};
      if(this.pets.length===3)this.pets.shift();
      this.pets.push(pet);
      if(this.pets.length===3 && this.pets.every(p=>p.type===type && !p.jumbo)){
        this.pets=[pet]; pet.jumbo=true; pet.shield=7;
        this.pulse(e.x,e.y,PET_COLOR[type],132,.54);
        this.say('jumbo',e.x,e.y-33,'#ffe66b',1.25,27);
        this.sfx('jumbo'); this.event('fusion',type); this.medals(e.x,e.y,10);
      } else {
        this.say('pet',e.x,e.y-27,PET_COLOR[type],.95);
        this.sfx('rescue'); this.event('pet',type);
      }
    }
    damage(target,amount,close=false,impactX=this.x){
      if(!target || target.hp<=0 || target.type!==undefined && target.y<0)return;
      this.sfx('hit',.112);
      if(target===this.boss || this.boss?.parts.includes(target)){
        this.boss.hit(target,amount,impactX); return;
      }
      if(target.type===undefined)return;
      target.hp-=amount; target.flash=.064;
      if(target.hp>0)return;
      const {x,y,type}=target;
      this.burst(x,y,type===6?'#f6ceff':SHOT[this.maid],type>=4?24:11);
      this.pulse(x,y,'#fff8ce',target.r*2);
      if(type===6){this.rescue(target);return;}
      this.kills++;
      this.combo(); this.addScore([230,260,430,390,960,2200][type]);
      this.sfx(type>=4?'explosion':'pop',.057);
      if(type>=4){this.shake=Math.max(this.shake,4);this.medals(x,y,type===4?4:9);}
      this.drop(x,y,'coin',this.rush>0);
      if(this.kills%5===1 || type>=4)this.drop(x+18,y,this.kills%2?'berry':'macaron',this.rush>0);
      if(close){ this.say('close',x,y-12,'#fff389',.72,16);this.medals(x,y,3); }
      if(this.rush>0){
        for(let i=this.bullets.length-1;i>=0;i--){
          const b=this.bullets[i];
          if(sqDist(x,y,b)<230*230){ this.drop(b.x,b.y,'coin',true);this.bullets.splice(i,1); }
        }
      }
    }
    hurt(){
      if(this.invuln>0||this.special>0||this.ending>0||this.dead)return;
      this.burst(this.x,this.y,'#fe7b98',32); this.pulse(this.x,this.y,'#fff1f9',152,.45);
      this.shake=8; this.sfx('hurt'); this.event('hit'); this.cancel(false);
      this.lives--; this.stageHits++; this.chain=0; this.chainTime=0;
      this.power=Math.max(1,this.power-1); this.powerXP=0; this.invuln=2.7;
      if(this.lives<=0){this.dead=true; this.event('death');}
      else this.bombs=Math.max(1,this.bombs);
    }
    dropsStep(dt){
      let cat=this.pets.find(p=>p.type===2);
      const radius=cat?196:this.focus?84:113;
      for(let i=this.drops.length-1;i>=0;i--){
        const d=this.drops[i]; d.age+=dt;
        const dist=Math.hypot(this.x-d.x,this.y-d.y);
        const caught=cat && sqDist(d.x,d.y,cat)<41**2;
        if(dist<radius || cat?.jumbo || this.y<255 || this.ending || this.rush>0)d.magnet=true;
        if(caught || dist<32 || (this.ending>0&&this.ending<.25)){
          this.drops.splice(i,1); this.combo();
          if(d.id==='coin'){
            const n=this.addScore(cat?.jumbo?180:120);
            if(this.t>(this.lastCoin||0)){this.say('+'+n,d.x,d.y-26,'#ffe788',.49,15); this.lastCoin=this.t+.37;}
            this.sfx('coin',.11);
          } else {
            this.addScore(330);
            if(this.power<5){
              this.powerXP++;
              if(this.powerXP>=this.power+1){
                this.power++;this.powerXP=0;
                this.say(this.power===5?'max':'power',this.x,this.y-83,'#ffbdea',1,23);
                this.event('power',this.power); this.sfx('power');
                this.pulse(this.x,this.y,SHOT[this.maid],98,.42);
              }else this.sfx('coin',.1);
            }else this.sfx('coin',.1);
          }
          this.burst(d.x,d.y,'#ffe653',4);
          continue;
        }
        if(d.age>.12 && d.magnet){
          const f=Math.min(1,dt*(this.ending?1210:785)/dist);
          d.x=mix(d.x,this.x,f); d.y=mix(d.y,this.y,f);
        }else{
          d.vx*=Math.exp(-2*dt); d.vy=Math.min(161,d.vy+371*dt);
          d.x=clamp(d.x+d.vx*dt,14,526); d.y+=d.vy*dt;
          if(d.y>H+32)this.drops.splice(i,1);
        }
      }
    }
    graze(b){
      b.grazed=true;
      if(this.rush>0||this.special>0)return;
      this.grazes++; this.gauge=Math.min(100,this.gauge+[10,8,7][this.difficulty]);
      this.combo(); this.addScore(225);
      this.grazeFlash=.16; this.sfx('graze',.095);
      if(this.grazeCD<=0){
        this.say('graze',this.x+(this.x>270?-61:61),this.y-42,'#7dffff',.55,17);
        this.grazeCD=.29;
      }
      if(this.gauge>=100){
        this.gauge=0; this.rush=8; this.sfx('bell'); this.event('rush');
        this.say('rush',this.x,this.y-89,'#ffe88a',1.15,25);
        this.pulse(this.x,this.y,'#ffec68',265,.65);
        this.cancel(true);
      }
    }
    bulletsStep(dt){
      const bear=this.pets.filter(p=>p.type===0&&p.shield>0);
      for(let i=this.bullets.length-1;i>=0;i--){
        const b=this.bullets[i];
        if(!b)break;
        b.age+=dt;
        if(b.turn) {
          const a=b.turn*dt, cs=Math.cos(a), sn=Math.sin(a), vx=b.vx;
          b.vx=vx*cs-b.vy*sn; b.vy=vx*sn+b.vy*cs;
        }
        if(b.accel){
          const f=Math.max(.01,1+b.accel*dt/(Math.hypot(b.vx,b.vy)||1));
          b.vx*=f; b.vy*=f;
        }
        b.x+=b.vx*dt; b.y+=b.vy*dt;
        if(b.bounce>0 && (b.x<=b.r&&b.vx<0 || b.x>=W-b.r&&b.vx>0)) {
          b.vx=-b.vx; b.x=clamp(b.x,b.r,W-b.r); b.bounce--;
          this.pulse(b.x,b.y,CANDY[b.color],17,.21);
        }
        if(b.age>15 || b.x<-47 || b.x>587 || b.y>927 || b.y<-91){
          this.bullets.splice(i,1);continue;
        }
        const dist=sqDist(b.x,b.y,this);
        if(this.special>0) {
          const m=this.maid;
          if(m===0 || m===2 || m===1&&Math.abs(b.x-this.x)<87 ||
              m===3&&dist<144**2 || m===4&&b.y<this.y+20&&Math.abs(b.x-this.x)<(this.y-b.y)*1.05+93){
            if(m===3)this.reflect(b);
            else if(m===4||this.rush>0)this.drop(b.x,b.y,'coin',true);
            else this.burst(b.x,b.y,CANDY[b.color],2);
            this.bullets.splice(i,1); continue;
          }
        }
        let blocked=false;
        for(const p of bear){
          if(p.shield>0 && (p.jumbo ? Math.abs(p.x-b.x)<111&&Math.abs(p.y-b.y)<29 : sqDist(p.x,p.y,b)<(b.r+29)**2)){
            this.block(p,b.x,b.y); blocked=true; break;
          }
        }
        if(blocked){this.bullets.splice(i,1); continue;}
        if(this.invuln>0)continue;
        if(dist<(b.r+CORE)**2){this.hurt();break;}
        if(!b.grazed && dist<(b.r+31)**2)this.graze(b);
      }
      if(this.boss?.ready && this.invuln<=0 && this.special<=0 && this.boss.laserHit(this.x,this.y,CORE)){
        const shield=bear.find(p=>p.jumbo && p.shield>0);
        if(shield){if(!(shield.cool>0)){this.block(shield,shield.x,shield.y);shield.cool=.78;}}
        else this.hurt();
      }
    }
    block(p,x,y) {
      this.burst(x,y,'#ccfcff',7); this.sfx('squeak',.18); this.pulse(x,y,'#abfeff',28,.26);
      p.shield--;
      if(p.shield<=0){ p.cd=p.jumbo?2.65:3.9; this.burst(p.x,p.y,'#fff6ff',14); }
    }
    target(x,y,flank=false){
      let best=null, limit=Infinity;
      const consider=o=>{
        if(o.hp<=0||o.y<0||o.y>y+135)return;
        const d=sqDist(x,y,o)*(flank && Math.abs(o.x-this.x)>120?.54:1);
        if(d<limit){best=o;limit=d;}
      };
      for(const e of this.enemies)consider(e);
      if(this.boss?.ready){
        for(const p of this.boss.parts)consider(p);
        if(!best)consider(this.boss);
      }
      return best;
    }
    petsStep(dt){
      const n=this.pets.length;
      for(let i=0;i<n;i++){
        const p=this.pets[i], a=this.t*2.22+p.phase, extra=(i-(n-1)*.5)*47;
        let x=this.x, y=this.y;
        p.cd-=dt; p.cool=(p.cool||0)-dt;
        if(p.type===0){
          x+=extra*.8; y-=95+Math.sin(a)*8;
          if(!p.shield && p.cd<=0)p.shield=p.jumbo?7:3;
        }else if(p.type===1){
          x+=Math.cos(a)*(p.jumbo?127:98); y+=Math.sin(a)*56-26;
          if(p.cd<=0){
            p.cd=p.jumbo?.094:.19;
            const t=this.target(p.x,p.y,true);
            let angle=t?Math.atan2(t.y-p.y,t.x-p.x):-PI/2;
            for(const v of [-1,1])this.shoot(p.x+v*10,p.y-6,angle,872,p.jumbo?3.5:2.3,4,'button',{pierce:p.jumbo});
          }
        }else if(p.type===2){
          x+=Math.cos(a)*70; y+=Math.sin(a)*36+12;
          let d=Infinity;
          for(const item of this.drops){
            const r=sqDist(item.x,item.y,p);
            if(r<d && !item.magnet){d=r; x=item.x; y=item.y;}
          }
        }else if(p.type===3){
          x+=extra+Math.sin(a)*37; y+=57+Math.cos(a)*6;
          if(p.cd<=0){
            p.cd=p.jumbo?.74:1.18;
            const t=this.target(p.x,p.y), ang=t?Math.atan2(t.y-p.y,t.x-p.x):-PI/2;
            this.shoot(p.x,p.y,ang,497,p.jumbo?38:28,p.jumbo?14:9,'heart',
              {target:t,splash:p.jumbo?138:74,cluster:p.jumbo});
          }
        }
        const k=1-Math.exp(-dt*(p.type===2?6:14));
        p.x=mix(p.x,clamp(x,22,518),k); p.y=mix(p.y,clamp(y,37,852),k);
      }
    }
    reflect(b){
      const t=this.target(b.x,b.y);
      const a=t?Math.atan2(t.y-b.y,t.x-b.x):-PI/2;
      this.shoot(b.x,b.y,a,889,16,7,'homing',{target:t,pierce:false});
    }
    shoot(x,y,angle,speed,damage,r,kind,extra={}) {
      const s={x,y,angle,speed,damage,r,kind,age:0,range:1420,travel:0,...extra};
      if(s.pierce)s.seen=new Set();
      if(s.target||kind==='homing')s.trail=[];
      this.shots.push(s);
      return s;
    }
    cups() {
      const expanded=this.special>0 && this.maid===3;
      return Array.from({length:4},(_,i)=>{
        const a=i*PI/2+this.t*(expanded?6.3:1.7), f=this.focus&&!expanded;
        return {x:this.x+(f?(i-1.5)*30:Math.cos(a)*(expanded?139:78)),
          y:this.y+(f?-53+Math.abs(i-1.5)*19:Math.sin(a)*(expanded?139:41)-17)};
      });
    }
    fireStep(dt,fire){
      const id=this.maid, q=this.focus;
      const flow=dt*(this.rush>0?2:1);
      this.fireCD-=flow; this.droneCD-=flow;
      this.beam=Math.max(0,this.beam-dt);
      const p=this.pilot;
      const x=this.x+p.muzzleX-p.anchorX, y=this.y+p.muzzleY-p.anchorY;
      const strength=1+(this.power-1)*.147;
      if(!fire){this.fireCD=0;this.droneCD=0;return;}
      if(id===3 && this.droneCD<=0) {
        this.droneCD+=.246;
        for(const c of this.cups()){
          const target=q?null:this.isPreview?
            {x:270+Math.sin(this.t*4.2)*111,y:331,hp:1}:this.target(c.x,c.y);
          const a=target?Math.atan2(target.y-c.y,target.x-c.x):-PI/2;
          this.shoot(c.x,c.y,a*(q?1:.34)-PI*.5*(q?0:.66),736,5.1*strength,4.5,'homing',
            {target,range:this.isPreview?381:1420});
        }
      }
      if(this.fireCD>0)return;
      this.fireCD+=(q?FOCUS:FIRE)[id]; this.recoil=1;
      this.sfx('fire'+id,id===2?.23:.125);
      const at=(offset,angle,speed,damage,r,kind,extra={})=>{
        this.shoot(x+offset,y,angle-PI/2,speed,strength*damage,r,kind,{main:true,...extra});
      };
      const aim=clamp((this.x-x)*.0021,-.108,.108);
      switch(id){
        case 0:
          if(q)for(let i=-1;i<=1;i++)at(i*6,i*.026+aim,991,5.35,5.6,'cream');
          else for(let i=-2;i<=2;i++)at(i*2.7,i*.193+aim,849,3.31,5.6,'cream');
          break;
        case 1:
          if(q){this.beam=.068; this.rail(x,y,11.6*strength);}
          else for(const n of [-1,1])at(n*11,n*.017+aim,1280,12.08,5.3,'needle',{pierce:true});
          break;
        case 2:
          if(q)at(0,aim,809,79,13,'mortar',{splash:96});
          else for(const n of [-1,1])at(n*11,n*.083+aim,728,30.5,9,'rocket',{splash:80});
          break;
        case 3:
          for(const n of [-1,1])at(n*7,n*(q?.017:.077)+aim,811,4.5,5.4,'plasma');break;
        case 4:
          if(q)for(const n of [-1,1])at(n*8,aim+n*.021,1092,22.6,8.7,'slug',{range:851,pierce:true});
          else for(let i=-4;i<=4;i++)at(i*3.1,i*.111+aim,881-7*Math.abs(i),5.4,6,'flak',{range:537+this.power*18});
          break;
      }
    }
    rail(x,y,damage){
      for(const e of this.enemies) if(e.hp>0&&e.y<this.y&&Math.abs(e.x-x)<e.r+9) this.damage(e,damage);
      const b=this.boss;
      if(!b?.ready)return;
      const obj=b.parts.find(p=>p.hp>0&&p.y<this.y&&Math.abs(p.x-x)<p.r+9)||b;
      if(obj.y<this.y && Math.abs(obj.x-x)<obj.r+9)this.damage(obj,damage,false,x);
    }
    collide(s,t){
      if(t.hp<=0 || s.seen?.has(t) || t.type!==undefined && t.y<0)return false;
      const r=t.r+s.r;
      if(sqDist(s.x,s.y,t)<r*r)return true;
      // The visible barrel can pass through a close target. Trace its first shot too.
      if(s.main && s.age<.021 && t.y<=this.y && t.y>s.y && Math.abs(t.x-this.x)<r+6)return true;
      return false;
    }
    hitShot(s,t){
      const isBoss=t===this.boss||this.boss?.parts.includes(t);
      const close=s.kind==='slug' && s.travel<175;
      this.damage(t,s.damage*(close?1.3:1),close,s.x);
      if(close && isBoss && this.t>=(this.closeTimer||0)){
        this.medals(t.x,t.y,1); this.closeTimer=this.t+.19;
      }
      if(s.pierce){
        s.seen.add(t); if(isBoss)s.bossHit=true;
      }
      if(s.splash){
        this.pulse(s.x,s.y,'#ffbb56',s.splash,.31); this.burst(s.x,s.y,'#ff827a',14);
        this.sfx('pop',.07);
        for(const e of this.enemies){
          if(e!==t && e.hp>0 && sqDist(s.x,s.y,e)<(e.r+s.splash)**2)this.damage(e,s.damage*.65);
        }
        if(this.boss?.ready){
          if(!isBoss && sqDist(s.x,s.y,this.boss)<(s.splash+this.boss.r)**2)this.damage(this.boss,s.damage*.54);
          for(const p of this.boss.parts){
            if(p!==t&&p.hp>0 && sqDist(s.x,s.y,p)<(p.r+s.splash)**2)this.damage(p,s.damage*.2);
          }
        }
        if(s.cluster){
          for(let i=0;i<6;i++)this.shoot(s.x,s.y,i*PI/3,337,4.8,6,'heart',{range:173});
        }
      }else this.burst(s.x,s.y,SHOT[this.maid],3);
    }
    shotsStep(dt){
      for(let i=this.shots.length-1;i>=0;i--){
        const s=this.shots[i]; s.age+=dt;
        if(s.trail){
          if(s.trail.length>=7)s.trail.shift();
          s.trail.push({x:s.x,y:s.y});
        }
        if(s.target?.hp>0){
          const a=Math.atan2(s.target.y-s.y,s.target.x-s.x)-s.angle;
          s.angle+=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-dt*9.4,dt*9.4);
        }
        s.x+=Math.cos(s.angle)*s.speed*dt; s.y+=Math.sin(s.angle)*s.speed*dt;
        s.travel+=s.speed*dt;
        let hit=false;
        for(const e of this.enemies){
          if(this.collide(s,e)){
            this.hitShot(s,e); hit=true;
            if(!s.pierce)break;
          }
        }
        const b=this.boss;
        if(b?.ready && !s.bossHit && (!hit||s.pierce)){
          let target;
          for(const p of b.parts) if(this.collide(s,p)){target=p;break;}
          if(!target && this.collide(s,b))target=b;
          if(target){this.hitShot(s,target);hit=true;}
        }
        if((hit&&!s.pierce)||s.x<-42||s.y<-48||s.x>582||s.y>931||s.travel>=s.range)this.shots.splice(i,1);
      }
    }
    bomb(){
      if(this.bombs<=0||this.special>0||this.dead||this.ending)return;
      this.bombs--; this.special=[2.14,2.23,2.44,3.15,1.66][this.maid];
      this.specialTick=0; this.invuln=this.special+.68;
      if(this.maid===2){
        // Aim a rolling line of twelve missiles. The visible impact point is
        // the same one used by the radial damage test below.
        const targets=this.enemies.filter(e=>e.hp>0 && e.y>0 && e.y<710);
        this.carpet=Array.from({length:12},(_,i)=>{
          const target=this.boss?.ready && i%3!==0 ? this.boss : targets[i%Math.max(1,targets.length)];
          return {x:70+(i*181)%421, y:104+(i*109)%511, target, age:-i*.178};
        });
      }
      if(this.boss)this.boss.lasers.length=0;
      this.sfx('bomb'); this.event('bomb'); this.shake=6;
      this.pulse(this.x,this.y,SHOT[this.maid],443,.69);
      if(this.maid===0||this.maid===2)this.cancel(this.rush>0);
    }
    specialStep(dt){
      if(this.special<=0)return;
      this.special=Math.max(0,this.special-dt); this.specialTick-=dt;
      if(this.maid===2){
        for(const rocket of this.carpet){
          rocket.age+=dt;
          if(rocket.done || rocket.age<0)continue;
          if(rocket.target?.hp>0){
            rocket.x=rocket.target.x; rocket.y=rocket.target.y;
          }
          if(rocket.age<.41)continue;
          rocket.done=true;
          const {x,y}=rocket;
          this.pulse(x,y,'#ff9163',167,.44); this.burst(x,y,'#ffcf78',26);
          this.sfx('explosion',.17);this.shake=Math.max(4,this.shake);
          for(const e of this.enemies)if(sqDist(x,y,e)<(e.r+180)**2)this.damage(e,87);
          if(this.boss?.ready && sqDist(x,y,this.boss)<(this.boss.r+180)**2)this.damage(this.boss,56);
        }
        return;
      }
      if(this.specialTick>0)return;
      const m=this.maid;
      this.specialTick+=[.1,.084,.194,.179,.135][m];
      const b=this.boss;
      const inRange=e=>m===1?e.y<this.y&&Math.abs(e.x-this.x)<e.r+85:
        m===4?e.y<=this.y+23&&Math.abs(e.x-this.x)<this.y-e.y+96+e.r:true;
      for(const e of this.enemies) if(inRange(e))this.damage(e,[28,64,0,24,84][m]);
      if(b?.ready && inRange(b))this.damage(b,[20,24,0,14,43][m]);
    }
    finishBoss(){
      const b=this.boss;
      this.ending=2.1; this.shake=10; this.cancel(true);
      this.sfx('explosion'); this.burst(b.x,b.y,'#ffbded',64); this.pulse(b.x,b.y,'#fff5c4',255,.57);
      for(const e of this.enemies)this.burst(e.x,e.y,'#fffacb',12);
      this.enemies=[]; this.shots=[]; this.medals(b.x,b.y,31);
      this.addScore((this.stage+1)*12000);
      if(!this.stageHits){this.addScore(19000);this.say('clear',270,427,'#fff3a6',1.6,30);}
      this.special=this.beam=0;
    }
    fxStep(dt){
      this.shake=Math.max(0,this.shake-dt*23); this.grazeFlash=Math.max(0,this.grazeFlash-dt);
      this.recoil=Math.max(0,this.recoil-dt*12);
      for(const list of [this.labels,this.particles,this.pulses]){
        for(let i=list.length-1;i>=0;i--){
          const fx=list[i];
          if((fx.life-=dt)<=0){list.splice(i,1);continue;}
          if(list===this.particles){
            fx.x+=fx.vx*dt; fx.y+=fx.vy*dt; fx.angle+=dt*7.9;fx.vy+=dt*216;
          }else if(list===this.labels)fx.y-=dt*62;
        }
      }
    }
    update(dt,input={}){
      if(this.dead||this.cleared||!(dt>0))return;
      this.reduced=!!this.hooks.reduced?.();
      // Use short substeps for fast needles, focused dodges and low-refresh displays.
      const steps=Math.ceil(dt*83);
      for(let i=0;i<steps;i++){
        this.step(dt/steps,input,i===0);
        if(this.dead||this.cleared)break;
      }
    }
    step(dt,input,first){
      this.t+=dt;
      this.fxStep(dt);
      this.invuln=Math.max(0,this.invuln-dt);this.grazeCD-=dt;
      this.rush=Math.max(0,this.rush-dt);
      if(this.ending>0){
        this.ending=Math.max(0,this.ending-dt);
        const b=this.boss;
        if(this.ending>1 && this.ending%.143<dt){
          const x=b.x+Math.sin(this.t*33)*131,y=b.y+Math.cos(this.t*25)*62;
          this.burst(x,y,'#ffd1e5',18);this.pulse(x,y,'#fff8bb',91);this.sfx('explosion',.24);
        }
        this.dropsStep(dt);
        if(this.ending<=0){this.cleared=true; this.event(this.stage===4?'victory':'stageClear',this.stage);}
        return;
      }
      this.chainTime=Math.max(0,this.chainTime-dt/(this.pets.some(p=>p.type===2)?5.2:3.25));
      if(this.chainTime===0)this.chain=0;
      this.focus=!!input.focus;
      const speed=SPEED[this.maid]*(this.focus?.393:1);
      let dx=input.x||0, dy=input.y||0;
      if(Number.isFinite(input.tx) && Number.isFinite(input.ty)){
        dx=(input.tx-this.x)/(speed*dt);dy=(input.ty-this.y)/(speed*dt);
      }
      const mag=Math.max(1,Math.hypot(dx,dy));
      this.x=clamp(this.x+dx*speed*dt/mag,16,524);
      this.y=clamp(this.y+dy*speed*dt/mag,88,838);
      this.lean=mix(this.lean,dx/mag,1-Math.exp(-14*dt));
      if(first && input.bomb)this.bomb();
      this.enemiesStep(dt);
      if(this.dead)return;
      this.fireStep(dt,input.fire!==false); this.petsStep(dt);
      this.specialStep(dt); this.shotsStep(dt);
      if(this.boss?.hp<=0){this.finishBoss();return;}
      this.bulletsStep(dt);
      if(!this.dead)this.dropsStep(dt);
    }

    // ART PASS. Weapons, pets and effects sit under hazards. The brooch is
    // drawn last so the exact hurt circle stays visible even inside a beam.
    drawEnemies(c){
      if(this.signal){
        const {vx,payload,at,y}=this.signal, side=Math.sign(vx), beat=this.reduced?0:Math.sin(this.t*11);
        c.save(); c.translate(side===1?35:505,y+19);
        c.globalAlpha=Math.min(1,(at+.69-this.t)*3);
        circ(c,0,0,28,'#1d244ae8');
        ring(c,0,0,26,PET_COLOR[payload],2.5);
        drawSprite(c,'pet'+payload,0,0,40,40);
        c.scale(side,1); c.lineCap='round'; c.lineJoin='round';
        for(let i=0;i<2;i++){
          const x=34+beat*2+i*10;
          c.beginPath(); c.moveTo(x,-7);c.lineTo(x+6,0);c.lineTo(x,7);
          c.strokeStyle='#33243c'; c.lineWidth=7; c.stroke();
          c.strokeStyle=PET_COLOR[payload]; c.lineWidth=4; c.stroke();
        }
        c.restore();
      }
      for(const e of this.enemies){
        if(e.hp<=0)continue;
        const supply=e.type===6, w=supply?108:ENEMY_SIZE[e.type];
        c.save(); c.translate(e.x,e.y); c.rotate(e.bank);
        c.scale(1,1+Math.sin(e.age*4)*.018);
        c.fillStyle='#25204238'; c.beginPath();
        c.ellipse(4,9,w*.43,w*.3,0,0,TAU); c.fill();
        if(supply){
          const col=PET_COLOR[e.payload];
          ring(c,0,0,56+Math.sin(e.age*6)*4,col+'a0',2);
          for(let i=0;i<3;i++){
            const a=this.t*2+i*TAU/3;
            star(c,Math.cos(a)*58,Math.sin(a)*58,7,'#fff9d6');
          }
          drawSprite(c,'ufo',0,0,w);
          // Keep the selected companion readable through the curved glass.
          c.save(); c.beginPath(); c.ellipse(0,-4,33,30,0,PI,TAU);
          c.quadraticCurveTo(0,4,-33,-4); c.clip();
          const glass=c.createLinearGradient(0,-33,0,2);
          glass.addColorStop(0,'#5e5b98');glass.addColorStop(1,col);
          c.fillStyle=glass;c.fillRect(-34,-35,68,39);
          drawSprite(c,'pet'+e.payload,0,-12,40,38);
          ring(c,0,-3,28,'#e6ffffbe',2.7,3.42,4.18);
          star(c,18,-21,5,'#ffffe0');c.restore();
        }else{
          const charging=e.cd<.29&&!e.retreat;
          if(charging){
            const r=4+10*clamp(1-e.cd/.29,0,1);
            circ(c,0,w*.27,r*1.4,'#ff906444');
            star(c,0,w*.28,r*1.77,'#ffc647');
          }
          drawSprite(c,'enemy'+e.type,0,0,w);
          if(charging){
            const r=clamp(1-e.cd/.29,0,1);
            ring(c,0,w*.22,15-r*9,'#ffdf89',1.7);
            star(c,0,w*.22,8+6*r,'#fff7b9');
          }
        }
        if(e.flash>0){
          c.globalAlpha=e.flash*6.2; c.globalCompositeOperation='lighter';
          drawSprite(c,supply?'ufo':'enemy'+e.type,0,0,w);
          c.globalCompositeOperation='source-over'; c.globalAlpha=1;
        }
        if(e.type>=4 && e.hp<e.maxHp){
          c.fillStyle='#241b3a'; c.fillRect(-w*.285,w*.42,w*.57,5);
          c.fillStyle=supply?'#7bf6fb':'#ff98af'; c.fillRect(-w*.285+1,w*.42+1,(w*.57-2)*e.hp/e.maxHp,3);
        }
        c.restore();
      }
    }
    drawDrops(c){
      for(const d of this.drops){
        const {x,y,id}=d, coin=id==='coin', r=coin?10:15;
        c.save(); c.translate(x,y);
        if(!coin){
          c.rotate(Math.sin(d.age*3)*.22);
          ring(c,0,0,16.5,'#382144',3); circ(c,0,0,16,'#fff7e3');
        }else{
          c.scale(.72+.28*Math.cos(d.age*10+x*.1),1);
          circ(c,0,0,10.5,'#814117');circ(c,0,0,9,'#ffdd58');
        }
        drawSprite(c,id,0,0,2*r);
        if(Math.sin(this.t*8+y*.04)>.41)star(c,-r*.5,-r*.72,coin?4.6:7,'#ffffe4');
        c.restore();
      }
    }
    drawShots(c){
      c.save(); c.lineCap='round'; c.lineJoin='round';
      c.globalAlpha=this.isPreview?1:.91;
      for(const s of this.shots){
        const {kind,x,y,r}=s;
        const ink=kind==='button'?'#f0a6ff':kind==='heart'?'#ff657e':SHOT[this.maid];
        if(s.trail?.length){
          c.beginPath(); c.moveTo(s.trail[0].x,s.trail[0].y);
          for(let i=1;i<s.trail.length;i++)c.lineTo(s.trail[i].x,s.trail[i].y);
          c.lineTo(x,y);
          c.lineWidth=r*1.5; c.strokeStyle=ink+'ac'; c.stroke();
          c.lineWidth=1.7; c.strokeStyle='#fffbea';c.stroke();
        }
        c.save(); c.translate(x,y); c.rotate(s.angle+PI/2);
        if(kind==='rocket'||kind==='mortar'){
          const len=kind==='mortar'?39:30;
          c.scale(r/10,len/32);
          star(c,0,18,12+3*Math.sin(this.t*42),'#ff951d');
          star(c,0,17,8,'#fffee3');
          c.beginPath(); c.moveTo(0,-17); c.lineTo(8,-6); c.lineTo(8,7); c.lineTo(12,14);
          c.lineTo(-12,14); c.lineTo(-8,7); c.lineTo(-8,-6); c.closePath();
          c.fillStyle='#ffc547'; c.fill(); c.strokeStyle='#642e39'; c.lineWidth=1.8;c.stroke();
          c.fillStyle='#fff3dd'; c.fillRect(-7,-5,14,13); heart(c,0,1,5,'#e73453');
        }else if(kind==='heart'){
          heart(c,0,0,r+2,'#73273e'); heart(c,0,0,r+.5,'#fff6b3'); heart(c,0,0,r-1,ink);
          star(c,-r*.25,-r*.29,r*.46,'white');
        }else if(kind==='cream'){
          c.beginPath(); c.moveTo(0,26);
          c.bezierCurveTo(-r,14,-r*1.7,-5,0,-8); c.bezierCurveTo(r*1.7,-5,r,14,0,26);
          c.fillStyle='#ff72b7'; c.fill(); c.lineWidth=1.4;c.strokeStyle='#f391cf'; c.stroke();
          c.beginPath(); c.ellipse(0,2,r*.67,8.6,0,0,TAU); c.fillStyle='#fff7f4';c.fill();
        }else if(kind==='plasma'||kind==='homing'){
          circ(c,0,0,r*1.55,'#6eceff7e');circ(c,0,0,r,'#44caff');circ(c,0,-1,r*.69,'#fffefa');
        }else {
          let l=kind==='needle'?54:kind==='slug'?38:kind==='button'?15:12;
          if(kind==='flak')c.globalAlpha*=clamp((s.range-s.travel)/83,.26,1);
          beam(c,0,-r*.41,0,l,kind==='needle'?r:1.5*r,ink);
          if(kind==='flak'||kind==='slug')circ(c,0,0,r*.78,'#fff288');
        }
        c.restore();
      }
      if(this.beam>0){
        const p=this.pilot,x=this.x+p.muzzleX-p.anchorX;
        beam(c,x,this.y+p.muzzleY-p.anchorY,x,-28,15+Math.sin(this.t*51)*2,'#4eeaff');
        for(let i=0;i<8;i++)star(c,x+Math.cos(i*3+this.t*8)*11,this.y-((this.t*890+i*100)%800)-62,7,'#ccffff');
      }
      c.restore();
    }
    drawSpecial(c){
      const m=this.maid,t=this.t,x=this.x,y=this.y;
      c.save();
      c.globalAlpha=Math.min(1,this.special*3);
      if(m===0){
        for(let i=0;i<58;i++){
          const a=i*2.41+t*3.7,r=35+(i*31+t*468)%778;
          const sx=x+Math.cos(a)*r,sy=y+Math.sin(a)*r;
          star(c,sx,sy,16+i%11,i%2?'#ff77ab':'#ffde70',5);star(c,sx,sy,11,'#fffaf5',5);
        }
        for(let i=0;i<5;i++)ring(c,x,y,75+((this.t*450+i*86)%419),'#fcb4e9a8',3);
      }else if(m===1){
        beam(c,x,y,x,-10,105+Math.cos(t*28)*7,'#38e6ff',.89);
        for(const s of [-1,1]){
          beam(c,x+s*70,y,x+s*70,-5,3.7,'#96faff');
          for(let i=0;i<12;i++)star(c,x+s*(56+18*Math.cos(i*4+t*13)),(t*971+i*75)%900,14,'#fffdec');
        }
      }else if(m===2){
        for(const rocket of this.carpet){
          if(rocket.done || rocket.age<0)continue;
          const f=rocket.age/.41;
          const x=rocket.x-(1-f)*79, y=rocket.y*f;
          c.save();c.translate(x,y); c.rotate(-Math.atan2(79,rocket.y));
          beam(c,0,0,0,-173,13,'#ffda59',.7);
          c.fillStyle='#ffe381'; c.fillRect(-17,-33,34,59);
          c.strokeStyle='#88213e'; c.lineWidth=2;c.strokeRect(-17,-33,34,59);
          circ(c,0,19,16,'#f94961');heart(c,0,-8,13,'#ef3047');
          c.restore();
        }
      }else if(m===3){
        circ(c,x,y,140,'#5eeaff26'); ring(c,x,y,139,'#59dcff',7);ring(c,x,y,136,'#fcffff',2);
        for(let i=0;i<16;i++){
          const a=i*PI/8+t*3;
          star(c,x+Math.cos(a)*139,y+Math.sin(a)*139,i%2?7:11,'#fffce9');
        }
      }else{
        const grad=c.createLinearGradient(x,y,x,y-700);
        grad.addColorStop(0,'#fff6bf99');grad.addColorStop(1,'#ff4d3622');
        c.fillStyle=grad;c.beginPath();c.moveTo(x-90,y);c.lineTo(x-1000,y-900);
        c.lineTo(x+1000,y-900);c.lineTo(x+90,y);c.fill();
        for(let i=0;i<6;i++){
          const r=44+(t*723+i*153)%905;
          ring(c,x,y,r,'#ff773d',12,PI*1.22,PI*1.78);
          ring(c,x,y,r,'#fff2b5',4,PI*1.22,PI*1.78);
        }
      }
      c.restore();
    }
    drawPets(c){
      for(const p of this.pets){
        const jumbo=p.jumbo,r=jumbo?36:23;
        c.save(); c.translate(p.x,p.y);
        if(p.type===0&&p.shield>0){
          if(jumbo){
            for(const [col,w] of [['#5ff9ff4d',16],['#56dcff',7],['#ddfffe',2.5]]){
              ring(c,0,126,156,col,w,1.245*PI,1.755*PI);
            }
            for(let i=-2;i<=2;i++)heart(c,i*47,-30+i*i*7.5,8,'#b4ffff');
          }else{
            heart(c,0,-9,34,'#2de9fc75');heart(c,0,-9,31,'#e2ffff88');
          }
          for(let i=0;i<p.shield;i++)circ(c,(i-(p.shield-1)*.5)*8,r+4,2.6,'#a4ffff');
        }else if(p.type===2)ring(c,0,0,r+3+Math.cos(this.t*8)*3,'#ffea7a90',2);
        if(p.type===0 && p.shield<=0)c.globalAlpha=.55;
        c.rotate(.079*Math.sin(this.t*4+p.phase));
        drawSprite(c,'pet'+p.type,0,0,r*2.06,r*2);
        if(jumbo){
          const y=-r+3;
          c.beginPath(); c.moveTo(-11,y); c.lineTo(-15,y-14); c.lineTo(-5,y-8);
          c.lineTo(0,y-18); c.lineTo(5,y-8); c.lineTo(15,y-14); c.lineTo(11,y); c.closePath();
          c.fillStyle='#ffde5a'; c.strokeStyle='#6b3d23'; c.lineWidth=1.6; c.fill(); c.stroke();
          star(c,0,y-8,6,'white');
        }
        c.restore();
      }
    }
    drawPlayer(c){
      const p=this.pilot, id=this.maid, x=this.x, y=this.y;
      const color=SHOT[id], firing=this.recoil>0&&!this.reduced;
      c.save(); c.translate(x,y);
      if(this.invuln>0 && !this.isPreview){
        const strength=Math.min(this.invuln*2,1);
        c.globalAlpha=strength;
        circ(c,0,0,45,'#9af7ff26'); ring(c,0,0,43,'#97ebff',2);
        for(let i=0;i<3;i++){
          const a=TAU*i/3+this.t*2;
          ring(c,0,0,48,'#fff9fe',2.5,a,a+1.3);
        }
        c.globalAlpha=1;
      }
      if(this.rush>0){
        for(let i=0;i<10;i++){
          const a=i*TAU/10+this.t*3.4;
          star(c,Math.cos(a)*49,Math.sin(a)*43,6.1+Math.sin(this.t*8+i)*2,'#fff092');
        }
      }
      if(this.grazeFlash>0)ring(c,0,0,14+(1-this.grazeFlash/.16)*24,'#a7fffe',2);
      if(this.focus&&!this.isPreview){
        ring(c,0,0,25,'#f5fbff96',1.4);
        for(let i=0;i<4;i++){
          const a=this.t*2.1+i*PI*.5;
          ring(c,0,0,23,color,3,a,a+.72);ring(c,0,0,22,'#fffaf9',1.2,a,a+.72);
        }
      }
      c.rotate(this.special>0 && id===0 && !this.reduced?this.t*15:this.lean*.079);
      if(firing)c.scale(1+this.recoil*.018,1-this.recoil*.041);
      if(this.invuln>0&&this.invuln<2.75&&!this.isPreview&&!this.reduced)c.globalAlpha=.82+.18*Math.sin(this.t*21);
      drawSprite(c,'maid'+id,p.w*.5-p.anchorX,p.h*.5-p.anchorY,p.w,p.h);
      if(firing){
        const r=this.recoil*(id===2?24:17),x=p.muzzleX-p.anchorX,y=p.muzzleY-p.anchorY;
        circ(c,x,y,r*.8,color+'52');star(c,x,y,r,color,6);star(c,x,y,r*.69,'#fffdef');
      }
      c.restore();
      if(id===3)for(const cup of this.cups())drawSprite(c,'cup',cup.x,cup.y,this.special>0?42:27);
    }
    drawCore(c){
      if(this.isPreview)return;
      const r=this.focus?10:8, x=this.x,y=this.y;
      circ(c,x,y,r+3,this.focus?'#afffff6e':'#fff7ba44');
      circ(c,x,y,r,'#241336');circ(c,x,y,r-1.6,this.focus?'#4febff':'#ff669d');
      circ(c,x,y,CORE,'#ffffed');
      if(this.focus){
        for(let i=0;i<4;i++){
          const a=i*PI*.5;
          ring(c,x,y,13,'#fffdfb',2,a-.3,a+.3);
        }
      }
    }
    drawFx(c){
      c.save();
      for(const r of this.pulses){
        const f=r.life/r.ttl, radius=r.r*(1-f*f);
        c.globalAlpha=f*.61; ring(c,r.x,r.y,radius,r.color,7*f+.18);
        if(f>.6){ c.globalAlpha=(f-.6)*.5;circ(c,r.x,r.y,radius,'#fff5eb'); }
      }
      for(const p of this.particles){
        c.globalAlpha=Math.min(1,p.life*4.6);
        if(p.kind===0)star(c,p.x,p.y,p.size*1.8,p.color);
        else if(p.kind===1)circ(c,p.x,p.y,p.size*.48,p.color);
        else {
          c.save(); c.translate(p.x,p.y); c.rotate(p.angle);
          c.fillStyle=p.color; c.fillRect(-p.size*.49,-p.size*.22,p.size*1.28,p.size*.58); c.restore();
        }
      }
      c.restore();
    }
    drawLabels(c){
      c.save(); c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
      for(const l of this.labels){
        c.globalAlpha=Math.min(1,l.life*5);
        c.font='italic 900 '+l.size+'px system-ui, sans-serif';
        c.lineWidth=4.2;c.strokeStyle='#211637';c.strokeText(l.text,l.x,l.y,206);
        c.fillStyle=l.color;c.fillText(l.text,l.x,l.y,206);
      }
      c.restore();
    }
    draw(c){
      c.save(); c.beginPath();c.rect(0,0,W,H); c.clip();
      drawBackground(c,this.stage,this.t);
      c.save();
      if(!this.reduced && this.shake>0){
        // Keep the brooch and bullets stable. Only the formation absorbs the impact.
        c.translate(Math.sin(this.t*89)*this.shake*.67,Math.cos(this.t*106)*this.shake*.58);
      }
      this.drawEnemies(c);
      if(this.boss && !this.cleared){
        c.save();
        if(this.ending)c.globalAlpha=clamp(this.ending-1,0,1);
        this.boss.draw(c); c.restore();
      }
      c.restore();
      this.drawDrops(c);
      this.drawShots(c);
      if(this.special>0)this.drawSpecial(c);
      this.drawFx(c);
      this.drawPets(c);
      this.drawPlayer(c);
      this.drawLabels(c);
      if(this.boss?.ready && !this.ending && !this.cleared)this.boss.drawLasers(c);
      for(const b of this.bullets){
        const s=b.r*2.37;
        c.drawImage(orb(b.color),b.x-s,b.y-s,s*2,s*2);
      }
      this.drawCore(c);
      if(this.rush>0){
        const g=c.createLinearGradient(0,0,W,0);
        g.addColorStop(0,'#fff08480');g.addColorStop(.086,'#ffe34d00');
        g.addColorStop(.914,'#ffe34d00');g.addColorStop(1,'#fff08480');
        c.fillStyle=g; c.fillRect(0,0,W,H);
      }
      c.restore();
    }
    preview(c,width,height,dt,focus=false){
      if(!this.isPreview){
        this.isPreview=true;this.invuln=0;this.t=0;this.x=270;this.y=721;
        this.focus=!!focus;this.reduced=!!this.hooks.reduced?.();
        for(let i=0;i<51;i++){this.t+=1/60;this.fireStep(1/60,true);this.shotsStep(1/60);}
      }
      this.focus=!!focus;
      let left=clamp(dt||0,0,.12);
      while(left>0){
        const d=Math.min(left,1/60); left-=d; this.t+=d;
        this.fireStep(d,true);this.shotsStep(d);this.fxStep(d);
      }
      c.save(); c.beginPath(); c.rect(0,0,width,height); c.clip();
      const s=Math.min(width/320,height/416);
      c.translate(width/2,height-64*s);
      c.scale(s,s); c.translate(-this.x,-this.y);
      this.drawShots(c);this.drawPlayer(c);
      c.restore();
    }
  }
  return Game;
})();
