// Café Barrage / Café Syndicate fleet
// Angles are measured from the downward vertical, positive to screen right.
// The same laser geometry drives the warning, the active beam, and its hit test.
class Boss {
  constructor(game) {
    this.g = game;
    this.stage = game.stage;
    this.d = game.difficulty;
    this.maxHp = this.hp = Math.round(
      [2600,3450,3960,4450,5550][this.stage] * [.78,1,1.18][this.d]
    );
    this.speed = [.78,1,1.14][this.d];
    this.cadence = [.82,1,1.14][this.d];
    this.phase = 1;
    this.width = [406,324,390,288,360][this.stage];
    this.r = [83,86,98,86,76][this.stage];
    this.restY = [218,239,242,236,242][this.stage];
    this.x = 270;
    this.y = -167;
    this.time = this.motion = this.program = this.spin = this.angle = 0;
    this.flash = this.pulse = this.shield = this.tier = 0;
    this.ready = this.dead = false;
    this.clocks = {};
    this.lasers = [];
    this.parts = [];
    this.chips = [];
    const count = [2,2,2,9,6][this.stage];
    const durability = this.maxHp * [.109,.124,.092,.042,.105][this.stage];
    for (let i=0; i<count; i++) {
      this.parts.push({
        id:i, x:270, y:-167, r:[21,32,24,16,24][this.stage],
        hp:durability, maxHp:durability, pulse:0, flash:0
      });
    }
    this.place();
  }

  get exposed() { return this.parts.every(p => p.hp <= 0); }

  // The core on stage 5 routes shots to the nearest intact prism. Even a
  // narrow, forward-only build can always open the shell without soft-locking.
  hit(target, damage, impactX = this.g.x) {
    if (!this.ready || this.dead || !target || target.hp <= 0 || !(damage > 0)) return;
    // The keys sit inside the hull's silhouette. Route a hit from below to
    // the first intact key in that column before damaging the cash drawer.
    if (target === this && this.stage === 3) {
      for (let i=this.parts.length-1; i>=0; i--) {
        const p=this.parts[i];
        if (p.hp>0 && Math.abs(impactX-p.x)<18.3) { target=p; break; }
      }
    }
    if (target === this && this.stage === 4 && !this.exposed) {
      let nearest = Infinity;
      for (const p of this.parts) {
        const d = Math.hypot(p.x-this.g.x,p.y-this.g.y);
        if (p.hp > 0 && d < nearest) { target=p; nearest=d; }
      }
      damage *= .72;
      this.shield = .14;
    }
    if (target !== this) {
      const amount = Math.min(target.hp, damage);
      target.hp -= amount;
      target.flash = .1;
      this.hp = Math.max(0, this.hp - amount);
      if (target.hp <= 0) {
        const g = this.g;
        g.burst(target.x,target.y,'#fff1a2',22);
        g.medals(target.x,target.y,this.stage === 3 ? 4 : 7);
        g.addScore(this.stage === 3 ? 1200 : 2500);
        g.sfx('explosion');
        g.shake = Math.max(3, g.shake || 0);
        this.lasers = this.lasers.filter(l => l.part !== target);
        if (this.exposed && this.stage !== 4) g.burst(this.x,this.y,'#94f9ff',16);
      }
    } else {
      this.hp = Math.max(0, this.hp-damage*(this.exposed ? [1.3,2,1.25,1.4,1][this.stage] : 1));
      this.flash = .075;
    }
    this.dead = this.hp <= 0;
    if (this.dead) this.lasers.length = 0;
  }

  update(dt) {
    if (this.dead) return;
    this.time += dt;
    this.flash = Math.max(0,this.flash-dt);
    this.shield = Math.max(0,this.shield-dt);
    this.pulse = Math.max(0,this.pulse-dt);
    for (const p of this.parts) {
      p.pulse = Math.max(0,p.pulse-dt);
      p.flash = Math.max(0,p.flash-dt);
    }
    for (let i=this.chips.length-1; i>=0; i--) {
      if ((this.chips[i].age += dt) > .69) this.chips.splice(i,1);
    }
    if (!this.ready) {
      const u = Math.min(1,this.time / 1.6);
      this.y = -167 + (this.restY + 167) * (1 - (1-u)**3);
      this.place();
      if (u >= 1) {
        this.ready = true;
        this.g.event('phase',1);
        this.g.sfx('phase');
      }
      return;
    }

    // The pastry carrier sheds an actual illustrated ring at each third.
    const ratio = this.hp / this.maxHp;
    if (this.stage === 2) {
      const tier = ratio <= 1/3 ? 2 : ratio <= 2/3 ? 1 : 0;
      if (tier > this.tier) {
        this.tier = tier;
        this.chips.push({x:this.x, y:this.y, size:this.width, age:0});
        this.width = [390,319,245][tier];
        this.r = [98,84,67][tier];
        this.g.burst(this.x,this.y+54,'#ffd1e7',26);
        this.g.medals(this.x,this.y+56,5);
        this.g.sfx('explosion');
      }
    }
    const next = this.stage === 4
      ? (this.exposed ? 3 : this.parts.filter(p => p.hp > 0).length <= 3 ? 2 : 1)
      : (ratio <= (this.stage === 2 ? 1/3 : .5) ? 2 : 1);
    if (next > this.phase) {
      this.phase = next;
      this.program = -.64;
      this.clocks = {};
      this.lasers.length = 0;
      this.g.cancel(true);
      this.g.sfx('phase');
      this.g.event('phase',next);
      this.g.burst(this.x,this.y,'#fff5b8',26);
      this.g.shake = Math.max(3,this.g.shake || 0);
    }

    // Keep emitters locked while their sight lines are on screen.
    if (!this.lasers.length) {
      this.motion += dt;
      this.spin += dt*(.49 + this.tier*.36 + (this.phase-1)*.19);
      this.x = 270 + [80,66,62,67,49][this.stage]*Math.sin(this.motion*[.67,.81,.7,.63,.82][this.stage]);
      this.y = this.restY + Math.sin(this.motion*1.42)*13;
      this.place();
    }
    for (let i=this.lasers.length-1; i>=0; i--) {
      const l=this.lasers[i];
      if (l.t<0 && l.t+dt>=0 && i===0) this.g.sfx('laser');
      l.t += dt;
      if (l.t >= l.life) this.lasers.splice(i,1);
    }
    this.program += dt*this.cadence;
    if (this.program < 0) return;
    switch (this.stage) {
      case 0: this.earl(); break;
      case 1: this.barista(); break;
      case 2: this.patisserie(); break;
      case 3: this.register(); break;
      case 4: this.empress(); break;
    }
  }

  place() {
    const {x,y,width:w,spin} = this;
    for (const p of this.parts) {
      const side = p.id ? 1 : -1;
      switch (this.stage) {
        case 0:
          p.x=x+side*w*.072; p.y=y+w*.261; break;
        case 1:
          p.x=x+side*w*.363; p.y=y+w*.235; break;
        case 2:
          this.angle = Math.sin(spin*2.3)*.134;
          p.x=x+w*(side*.383*Math.cos(this.angle)-.014*Math.sin(this.angle));
          p.y=y+w*(side*.383*Math.sin(this.angle)+.014*Math.cos(this.angle)); break;
        case 3:
          p.x=x+(p.id%3-1)*w*.126; p.y=y+(Math.floor(p.id/3)-1)*w*.094-w*.051; break;
        case 4: {
          // Project the rotating crystal wheel into the illustrated foreshortening.
          this.angle=spin*.86;
          const a=this.angle+[0,.77,Math.PI-.77,Math.PI,Math.PI+.77,-.77][p.id];
          p.x=x+Math.cos(a)*w*.439;
          p.y=y+Math.sin(a)*w*.439*.83;
          break;
        }
      }
    }
  }

  // Independent clocks avoid frame-dependent modulo tests and keep each
  // multi-emitter pattern in sync even after a pause or a slow display frame.
  beat(id,interval,delay=0) {
    const state = this.clocks[id] ||= {n:0,at:delay};
    if (this.program < state.at) return -1;
    state.at += interval;
    return state.n++;
  }

  aim(x,y) { return Math.atan2(this.g.x-x,this.g.y-y); }

  shot(x,y,a,s,c,r=6,options={}) {
    // An aggressive point-blank approach should never take a bullet that
    // appeared directly inside the bow.
    if ((this.g.x-x)**2+(this.g.y-y)**2 < 43**2) return;
    this.g.bullet(x,y,Math.sin(a)*s*this.speed,Math.cos(a)*s*this.speed,c,r,options);
  }

  fan(x,y,a,span,n,s,c,r=6,options={}) {
    for (let i=0;i<n;i++) this.shot(x,y,a+span*(i/(n-1)-.5),s,c,r,options);
  }

  laser(x,y,a,rad,color,life=.72,sweep=0,slide=0,part=null) {
    const warn=[1.35,1.08,.91][this.d];
    if (!this.lasers.length) this.g.sfx('danger');
    this.lasers.push({x,y,a,rad,color,life,sweep,slide,part,t:-warn,warn});
  }

  beam(l) {
    const u = Math.max(0, Math.min(1,l.t/l.life));
    const angle = l.a+l.sweep*u;
    return {x:l.x+l.slide*u,y:l.y,angle,s:Math.sin(angle),c:Math.cos(angle)};
  }

  laserHit(x,y,r) {
    for (const l of this.lasers) {
      if (l.t < 0 || l.t >= l.life) continue;
      const b = this.beam(l), dx=x-b.x, dy=y-b.y;
      if (dx*b.s+dy*b.c >= 0 && Math.abs(dx*b.c-dy*b.s) < r+l.rad*.84) return true;
    }
    return false;
  }

  earl() {
    const t=this.program, {x,y,d}=this;
    if (this.phase === 1) {
      if (this.beat('ribbons',.156,.35)>=0) {
        for (const p of this.parts) if (p.hp>0) {
          const sign=p.id?1:-1;
          p.pulse=.16;
          this.shot(p.x,p.y,sign*(Math.sin(t*2.24)*.97-.13),162,p.id,6,{turn:-sign*.072});
        }
      }
      const k=this.beat('corona',2.32,1.17);
      if (k>=0) {
        this.pulse=.2;
        this.fan(x,y+12,Math.sin(t)*.17,2.1,7+d*2,123,1-k%2,7);
      }
    } else {
      if (this.beat('steam',3.86,.28)>=0)
        this.laser(x,y+12,this.aim(x,y+12),17,'#ff689e',.68);
      const n=this.beat('royal',1.24,.59);
      if (n>=0) {
        this.pulse=.26;
        this.fan(x,y+12,Math.sin(t*1.3)*.19,2.53,9+2*d,151,n%2,6);
        for (const p of this.parts) if (p.hp>0 && p.id===n%2) {
          p.pulse=.25;
          this.fan(p.x,p.y,this.aim(p.x,p.y),.64,3+d,181,1-n%2,7);
        }
      }
    }
  }

  barista() {
    const {x,y,d,program:t}=this;
    if (this.beat('claw',.235,.4)>=0) {
      for (const p of this.parts) if (p.hp>0) {
        p.pulse=.17;
        const side=p.id?1:-1;
        this.shot(p.x,p.y,side*(.64*Math.sin(t*2.41)-.36),182,5,7);
      }
    }
    if (this.beat('froth',4.58,.3)>=0) {
      if (this.phase===1) {
        for (const side of [-1,1]) this.laser(x+side*66,y+60,side*.11,10,'#46e5fc',.65);
      } else {
        for (const side of [-1,1]) this.laser(x+side*83,y+32,-side*.255,13,'#ff78bd',.81);
      }
    }
    const n=this.beat('crema',this.phase===1 ? 1.47 : 1.13,.77);
    if (n>=0) {
      this.pulse=.24;
      this.fan(x,y+51,Math.sin(t)*.19,2.44,10+2*d,143,n%2?1:2,6);
      if (this.phase===2 && n%2===0) {
        this.fan(x,y+51,this.aim(x,y+51),.46,3+d,202,0,6);
      }
    }
  }

  patisserie() {
    const {x,y,d,program:t}=this;
    if (this.phase===1) {
      if (this.beat('flower',this.tier ? 1.5 : 1.8,.26)>=0) {
        this.pulse=.31;
        for (let i=0,n=30+d*5;i<n;i++) {
          const a=2*Math.PI*i/n;
          this.shot(x,y+37,a+t*.43,142+38*Math.cos(a*5),Math.cos(a*5)>.1 ? 2 : 1,6);
        }
      }
      if (this.beat('fleet',5.12,.9)>=0) {
        for (let i=-2;i<=2;i++) {
          const px=x+i*56, py=y+89-Math.abs(i)*30;
          if (Math.hypot(this.g.x-px,this.g.y-py)>79)
            this.g.spawn(1,px,py,i*14,119*this.speed);
        }
      }
    } else if (this.beat('pinwheel',.217,.29)>=0) {
      this.pulse=.16;
      for (let j=0,n=6+d;j<n;j++) {
        const a = j*2*Math.PI/n+t*1.13;
        this.shot(x+Math.sin(a)*37,y+Math.cos(a)*37,a,168,j%2?2:4,6,{turn:.172});
      }
    }
    if (this.beat('cherries',1.35,.84)>=0) {
      for (const p of this.parts) if (p.hp>0) {
        p.pulse=.3;
        this.fan(p.x,p.y,this.aim(p.x,p.y),.33,2+d,201,3,6);
      }
    }
  }

  register() {
    const {x,y,d}=this;
    const k=this.beat('till',.64,.35);
    if (k>=0) {
      const row=k%3;
      for (const p of this.parts) if (p.hp>0 && Math.floor(p.id/3)===row) {
        p.pulse=.29;
        const sign=p.id%3-1;
        if (row===0) this.fan(p.x,p.y,this.aim(p.x,p.y)+sign*.18,.4,3,167,2,6);
        if (row===1) this.fan(p.x,p.y,sign*.49,.62,4,154,0,6,{turn:-sign*.19});
        if (row===2) this.fan(p.x,p.y,sign*.67,.71,3+d,184,4,6);
      }
    }
    if (this.phase===1) {
      if (this.beat('receipts',4.6,.31)>=0) {
        for (const side of [-1,1]) this.laser(270+side*212,y+48,0,9,'#ff6dac',1.42,0,-side*105);
      }
      if (this.beat('tax',2.17,1.25)>=0) this.fan(x,y+87,0,2.7,11+d*2,139,1,7);
    } else {
      const n=this.beat('change',1.19,.24);
      if (n>=0) {
        this.pulse=.3;
        this.fan(x,y+79,Math.cos(n*2.11)*.12,2.22,9+d*2,179,1,7,{bounce:2});
      }
    }
  }

  empress() {
    const {x,y,program:t,d}=this;
    const spectrum=['#ff5484','#ffa13e','#fadc60','#36f5b7','#52cfff','#ca83ff'];
    if (this.phase===1) {
      const k=this.beat('grid',4.16,.3);
      if (k>=0) {
        // The crossing points sit well above the default player position.
        for (const p of this.parts) if (p.hp>0 && p.y>=y-26) {
          const dir=p.x<x?1:-1;
          this.laser(p.x,p.y,dir*.37,9,spectrum[(k+p.id)%6],.74,0,0,p);
          if (Math.abs(p.x-x)>122 && d>0) this.laser(p.x,p.y,0,7,spectrum[(k+p.id+2)%6],.74,0,0,p);
        }
      }
      const n=this.beat('prisms',1.64,.8);
      if (n>=0) for (const p of this.parts) if (p.hp>0) {
        p.pulse=.18;
        this.fan(p.x,p.y,this.aim(p.x,p.y)+Math.sin(p.id+t)*.32,.84,3+d,152,p.id,6);
      }
    } else if (this.phase===2) {
      const k=this.beat('hand',3.98,.16);
      if (k>=0) {
        const dir=k%2?-1:1;
        const clock=Math.max(-2,Math.min(2,Math.round(this.aim(x,y)*6/Math.PI)));
        this.laser(x,y,clock*Math.PI/6,11,'#ff84d3',1.38,dir*Math.PI/6);
      }
      const n=this.beat('bells',.83,.48);
      if (n>=0) {
        this.pulse=.17;
        for (let j=0;j<12;j++) {
          const a = j*Math.PI/6;
          this.shot(x+Math.sin(a)*91,y+Math.cos(a)*91,a+n*.179,154,n%2?1:0,7);
        }
        for (const p of this.parts) if (p.hp>0) {
          p.pulse=.23;
          this.fan(p.x,p.y,this.aim(p.x,p.y),.48,2+d,193,4,6);
        }
      }
    } else {
      const n=this.beat('galaxy',.195,.28);
      if (n>=0) {
        this.pulse=.13;
        const arms=7+d;
        for (let j=0;j<arms;j++) {
          const a = j*2*Math.PI/arms+Math.sin(t*.58)*1.85;
          this.shot(x+Math.sin(a)*28,y+Math.cos(a)*28,a,166,[0,2,4,3][j%4],6,{turn:.144});
        }
      }
      if (this.beat('finale',1.49,1.07)>=0) {
        this.fan(x,y+35,this.aim(x,y+35),1.45,7+d*2,212,1,6);
      }
    }
  }


  ring(c,x,y,r,color,w=1.5,a=0,b=2*Math.PI) {
    c.beginPath(); c.arc(x,y,r,a,b); c.lineWidth=w; c.strokeStyle=color; c.stroke();
  }

  glow(c,x,y,r,color,strength=1) {
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,'#ffffe9'); grad.addColorStop(.25,color); grad.addColorStop(1,color+'00');
    const prev=c.globalAlpha;
    c.globalAlpha*=strength; c.fillStyle=grad; c.fillRect(x-r,y-r,2*r,2*r); c.globalAlpha=prev;
  }

  // Keep the original icing and launcher details as each outside tier
  // breaks off. The two surviving AA turrets sit on the smaller cake's rim.
  cake(c) {
    const w=this.width, top=this.tier===2;
    c.save();
    c.scale(w*.765/(top?220:264),w*.765/(top?220:264));
    c.translate(-231,top?-91:-105);
    c.beginPath();
    c.moveTo(120,0); c.lineTo(341,0); c.lineTo(341,74);
    if (top) {
      c.bezierCurveTo(345,119,303,146,258,155);
      c.bezierCurveTo(257,202,202,202,201,156);
      c.bezierCurveTo(142,145,116,112,120,74);
    } else {
      c.bezierCurveTo(382,136,363,210,231,211);
      c.bezierCurveTo(99,210,80,136,120,74);
    }
    c.closePath(); c.clip();
    drawSprite(c,'boss2',231,168.5,462);
    c.restore();
    for(const p of this.parts) if(p.hp>0){
      c.save();
      c.translate((p.id?1:-1)*w*.383,w*.014);
      c.scale((p.id?-1:1)*w/392,w/392);
      c.translate(-57,-174);
      c.beginPath();
      c.moveTo(26,194); c.lineTo(29,182);
      c.lineTo(41,168); c.lineTo(44,158); c.lineTo(54,153);
      c.lineTo(56,139); c.lineTo(72,124); c.lineTo(80,128);
      c.lineTo(62,152); c.lineTo(73,157); c.lineTo(76,170);
      c.lineTo(87,182); c.lineTo(86,211); c.lineTo(62,217);
      c.lineTo(44,232); c.lineTo(31,225); c.lineTo(17,219); c.lineTo(17,208);
      c.closePath(); c.clip();
      drawSprite(c,'boss2',231,168.5,462);
      c.restore();
    }
  }

  // All masks are in local coordinates relative to the full sprite width.
  // Their silhouettes leave the boilers and center mechanism untouched.
  hull(c) {
    const w = this.width;
    c.save();
    c.translate(this.x,this.y);
    if (this.stage===4) c.scale(1,.83);
    c.rotate(this.angle);
    if (this.stage===4) c.scale(1,1/.83);
    if (this.stage===0 || this.stage===1 || this.stage===4) {
      for (const p of this.parts) if (!p.hp) {
        const side=p.id?1:-1;
        c.beginPath();
        c.rect(-w,-w,2*w,2*w);
        if (this.stage===0) {
          c.rect((side*.072-.041)*w,w*.193,w*.082,w*.182);
        } else if (this.stage===1) {
          c.rect(side*.21*w,.075*w,side*.358*w,.41*w);
        } else {
          const sx = [1,1,-1,-1,-1,1][p.id], sy = [0,1,1,0,-1,-1][p.id];
          if (!sy) c.rect(sx*w*.301,-w*.066,sx*w*.25,w*.091);
          else if (sy<0) {
            c.moveTo(sx*w*.158,-w*.203);
            c.lineTo(sx*w*.292,-w*.322);
            c.lineTo(sx*w*.375,-w*.321);
            c.lineTo(sx*w*.36,-w*.224);
            c.lineTo(sx*w*.232,-w*.145);
            c.lineTo(sx*w*.207,-w*.187);
            c.closePath();
          }
          else {
            c.moveTo(sx*w*.213,w*.108);
            c.lineTo(sx*w*.37,w*.225);
            c.lineTo(sx*w*.382,w*.322);
            c.lineTo(sx*w*.262,w*.319);
            c.lineTo(sx*w*.144,w*.164);
            c.lineTo(sx*w*.178,w*.15);
            c.closePath();
          }
        }
        c.clip('evenodd');
      }
    }
    if (this.stage===2 && this.tier) this.cake(c);
    else drawSprite(c,'boss'+this.stage,0,0,w);
    c.restore();
  }

  draw(c) {
    const {x,y,width:w,time:t,stage,parts}=this;
    c.save();
    // The combat layer fades the hull during its destruction sequence.
    if (this.dead) {
      if (!this.g.reduced) {
        const fall=Math.min(1,Math.max(0,2.1-this.g.ending));
        c.translate(x,y+fall*fall*48);
        c.rotate(.16*fall);
        c.translate(-x,-y);
      }
      this.hull(c);
      c.restore();
      return;
    }
    // Decaying rings of icing break away along the previous cake silhouette.
    if (!this.g.reduced) for (const chip of this.chips) {
      const u=chip.age/.69;
      c.save();
      c.globalAlpha*=1-u;
      c.translate(chip.x,chip.y+u*u*92);
      c.rotate(this.angle);
      for (const side of [-1,1]) {
        c.save(); c.translate(side*u*58,u*22); c.rotate(side*.36*u);
        c.beginPath(); c.rect(0,-chip.size,side*chip.size,2*chip.size); c.clip();
        c.beginPath();
        c.rect(-chip.size,-chip.size,chip.size*2,chip.size*2);
        c.ellipse(0,-19,chip.size*.39,chip.size*.258,0,0,2*Math.PI);
        c.clip('evenodd');
        drawSprite(c,'boss2',0,0,chip.size); c.restore();
      }
      c.restore();
    }
    if (stage===0) {
      for (const sign of [-1,1]) for (const index of [0,1]) {
        const px=x+sign*w*(index ? .279 : .128), py=y+w*(index ? .161 : .211);
        const h=27+(index?8:0)+5*Math.cos(t*25+sign*3+index);
        c.save();
        c.translate(px,py);
        c.scale(1,h/12);
        this.glow(c,0,5,13,'#ff9332',.94);
        c.restore();
      }
    }
    if (stage===1 && !this.g.reduced) {
      for (const side of [-1,1]) for (let i=0;i<4;i++) {
        const f=(t*.95+i*.25)%1, r=f*12+5;
        const px=x+side*(.19*w+Math.sin(5*f)*9), py=y-w*.37-f*62;
        c.fillStyle='rgba(240,249,255,'+(.42*(1-f))+')';
        c.beginPath(); c.arc(px,py,r,0,Math.PI*2); c.fill();
      }
    }
    this.hull(c);

    // The receipt emitters ride the paper tape paid out by the two cannons.
    if (stage===3) for (const laser of this.lasers) {
      const side=laser.slide>0?-1:1;
      const {x:tx,y:ty}=this.beam(laser);
      const sx=x+side*w*.422, sy=y+w*.358;
      c.save();
      c.beginPath();
      c.moveTo(sx,sy);
      c.bezierCurveTo(sx,sy+37,tx+side*12,ty+49,tx,ty);
      c.lineWidth=14; c.strokeStyle='#572c37'; c.stroke();
      c.lineWidth=11; c.strokeStyle='#fffbdf'; c.stroke();
      c.setLineDash([1,3,2,3,1,3,2,9]); c.lineDashOffset=t*38;
      c.lineWidth=6; c.strokeStyle='#855453'; c.stroke();
      c.restore();
      this.ring(c,tx,ty,9,'#623a2c',7);
      this.ring(c,tx,ty,9,'#ffda76',4);
    }

    const cy=y+w*[.026,-.026,-.039,.276,-.01][stage];
    if (this.exposed || this.flash>0 || this.pulse>0) {
      this.glow(c,x,cy,(this.exposed ? 38 : 22)+this.pulse*35,
        this.exposed ? '#ff8522' : '#ffcca4',this.flash>0 ? .86 : .49);
    }
    if (this.exposed) {
      const a=t*1.8,r=28+Math.sin(t*6)*2;
      for (let k=0;k<4;k++) this.ring(c,x,cy,r,'#ffef95',2.4,a+k*1.571,a+k*1.571+.74);
    }
    if (this.shield>0) {
      this.ring(c,x,y,77+(1-this.shield/.14)*5,'#94eaff99',3);
    }
    if (stage===4 && this.phase===2) {
      for (let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        const tx=x+Math.sin(a)*91, ty=y+Math.cos(a)*91;
        this.ring(c,tx,ty,4,'#57232c',4);
        this.ring(c,tx,ty,4,'#fff5b2',2);
      }
    }
    if (stage===4 && this.phase===3) {
      for (let i=0;i<18;i++) {
        const a=t*1.25+i*Math.PI/9;
        this.glow(c,x+Math.cos(a)*118,y+Math.sin(a)*91,8,'#ffa4ed',.71);
      }
    }

    for (const p of parts) {
      if (p.hp<=0) {
        if (stage===4) {
          const scale=p.id%3===0 ? .645 : .58;
          const px=x+(p.x-x)*scale, py=y+(p.y-y)*scale;
          this.ring(c,px,py,6,'#542626',5);
          this.ring(c,px,py,6,'#f4c766',3);
          this.glow(c,px,py,7,'#f66242',.88);
          continue;
        }
        const px=stage===1?x+(p.id?1:-1)*.344*w:p.x;
        const py=stage===0?y+.191*w:stage===1?y+.08*w:p.y;
        const r=[13,23,18,14][stage];
        c.beginPath(); c.ellipse(px,py,r,r*.76,0,0,Math.PI*2);
        c.fillStyle='#321c31'; c.fill();
        c.strokeStyle='#9e6042'; c.lineWidth=3; c.stroke();
        this.glow(c,px,py,r*.79,'#ff5f36',.49+.19*Math.sin(t*7+p.id));
        if (!this.g.reduced) for (let j=0;j<3;j++) {
          const f=(t*1.5+j/3+p.id*.7)%1;
          c.fillStyle='rgba(255,198,110,'+(1-f)+')';
          c.fillRect(px+Math.sin(f*5+j)*r,py-f*29,2.5,2.5);
        }
        continue;
      }
      const r=p.r;
      if (p.flash>0 || p.pulse>0) {
        this.glow(c,p.x,p.y,r*1.22,p.flash>0?'#fff49c':'#ff7963',p.flash>0 ? .84 : .62);
      }
      const angle=-Math.PI/2, frac=p.hp/p.maxHp;
      if (frac<.995 || stage===4) {
        this.ring(c,p.x,p.y,r,'#38152cc4',5,angle,angle+Math.PI*2);
        this.ring(c,p.x,p.y,r,frac>.35?'#83fbfc':'#ff8059',2.5,angle,angle+frac*Math.PI*2);
      } else if (stage!==3) {
        for (let j=0;j<4;j++) {
          const a=j*Math.PI/2+.47;
          this.ring(c,p.x,p.y,r,'#482537cb',4,a,a+.62);
          this.ring(c,p.x,p.y,r,'#f6ffff',2,a,a+.62);
        }
      }
    }
    c.restore();
  }

  drawLasers(c) {
    if (this.dead) return;
    for (const l of this.lasers) {
      const b=this.beam(l), warn=l.t<0;
      const rad=l.rad;
      c.save();
      if (warn && (l.slide || l.sweep)) {
        const end=l.a+l.sweep, x1=l.x+l.slide;
        c.beginPath();
        c.moveTo(l.x,l.y);
        c.lineTo(l.x+Math.sin(l.a)*1140,l.y+Math.cos(l.a)*1140);
        c.lineTo(x1+Math.sin(end)*1140,l.y+Math.cos(end)*1140);
        c.lineTo(x1,l.y);
        c.closePath();
        c.fillStyle=l.color+'26'; c.fill();
        c.strokeStyle=l.color+'9c'; c.lineWidth=1.8; c.stroke();
      }
      c.translate(b.x,b.y);
      c.rotate(-b.angle);
      if (warn) {
        const u=1+l.t/l.warn;
        c.fillStyle=l.color+(u>.7?'6b':'32');
        c.fillRect(-rad,0,rad*2,1140);
        c.fillStyle='#471c46b3'; c.fillRect(-2.2,0,4.4,1140);
        c.fillStyle=l.color; c.fillRect(-1.2,0,2.4,1140);
        c.strokeStyle='#fff9e9'; c.lineWidth=2.2;
        c.setLineDash([10,12]); c.lineDashOffset=-u*82;
        for (const s of [-1,1]) {
          c.beginPath(); c.moveTo(s*rad,0); c.lineTo(s*rad,1140); c.stroke();
        }
        c.setLineDash([]);
        this.ring(c,0,0,rad+29*(1-u),'#fff9cc',2.3);
      } else {
        c.fillStyle=l.color+'46'; c.fillRect(-rad*1.58,0,rad*3.16,1140);
        c.fillStyle='#42112c'; c.fillRect(-rad-1.2,0,rad*2+2.4,1140);
        c.fillStyle=l.color; c.fillRect(-rad,0,rad*2,1140);
        const w=rad*(.56+.06*Math.sin(l.t*23));
        c.fillStyle='#fffde9'; c.fillRect(-w,0,2*w,1140);
        c.strokeStyle='#ffffffb5'; c.lineWidth=2;
        for (const s of [-1,1]) {
          c.beginPath();
          for(let j=0;j<40;j++) c.lineTo(s*(rad+Math.sin(j*1.08-l.t*27)*3.3),j*28);
          c.stroke();
        }
      }
      this.glow(c,0,0,warn?rad*1.8:rad*2.5,l.color,warn ? .73 : 1);
      c.restore();
    }
  }
}
