const SIDE=441, FIELD=558;
let message='',messageTime=0,alertType='',alertValue='',alertTime=0,hudArt;
function cabinetLines(){
 rect(0,0,420,840,vert(0,840,'#131f37','#192443','#192443','#0c1934'));
 grid(0,0,420,840,25,'#7898ad0c');
 for(let s=0;s<2;s++){
  c.save();if(s){c.translate(420,0);c.scale(-1,1)}
  poly([[6,0],[6,117],[17,128],[17,286],[7,298],[7,690],[16,704],[16,807],[39,830],[190,830]],null,'#52759a',1.6,false);
  for(let j=0;j<4;j++)slant(35+j*10,15,6,11,-5,'#7ab6cc78');
  for(let j=0;j<4;j++)slant(155+j*10,823,6,12,-5,'#5da9ba80');
  for(let y of [50,355,605,790])disk(8,y,3,'#7c9bbf');
  c.restore()
 }
}
function ribbon(label,y,w=168,col=pink){
 line(0,y,383,y,'#426a8d',2);disk(384,y,4,'#426a8d');
 c.save();glow(col+'aa',10);
 poly([[0,y-17],[w-10,y-17],[w+4,y],[w-10,y+17],[0,y+17]],vert(y-17,34,'#69305c','#381939','#422047'),col,2);off();
 lace(0,y-16,33,5,'#efacd7a2');lace(0,y+16,33,5,'#efacd7a2',true);
 txt(label.toUpperCase(),42,y+1,21,'#ffecf6','left',w-56,900);c.restore()
}
// Cache the fixed cabinet detail separately. Score, gauge, portrait and wingmen stay live.
let staticLeft,staticRight,leftKey,rightKey;
function leftPanel(){
 let g=game,a=HUES[maid];
 if(leftKey!==lang){
  leftKey=lang;
  staticLeft=buffer(420,840,()=>{
  c.drawImage(hudArt,0,0,420,840);
  logo(206,64,1.1);lace(12,106,396,9);
  ribbon(t('high'),145);
  box(30,266,360,76,12,'#20365b','#6087a4',1.8);ribbon('1P  '+t('score'),259,180);
  txt(t('chain').toUpperCase(),44,383,22,white,'left',127);
  ribbon(t('life'),461,140);
  ribbon(t('bomb'),552,140);
  txt('X',370,597,19,ice,'right');box(343,580,36,33,6,null,'#7397ac',1.4);
  txt(t('power').toUpperCase(),42,663,21,white,'left',132);
  line(36,695,380,695,'#455c7e',1.5);
  sprite('bell',68,748,58);
  },1.35)
 }
 c.drawImage(staticLeft,0,0,420,840);
 txt(points(Math.max(settings.high[difficulty],g.score)),380,201,49,gold,'right',338,900,false,'#3c2d33',3,boldFont);
 txt(points(g.score),375,304,47,'#b8f6ff','right',323,900,false,'#16213b',2,boldFont);
 gloss('×'+g.chain,178,381,31,103,pink,'left');txt(t('best').toUpperCase()+'  '+g.maxChain,379,383,15,pink,'right',119);
 bar(43,409,334,16,g.chainTime,pink);
 for(let j=0;j<5;j++){c.globalAlpha=j<g.lives?1:.16;sprite('berry',69+j*59,507,42)}c.globalAlpha=1;
 for(let j=0;j<4;j++){c.globalAlpha=j<g.bombs?1:.16;sprite('bomb',69+j*58,598,42)}c.globalAlpha=1;
 pips(176,652,161,22,g.power,a);txt(g.power+'/5',383,663,19,ice,'right');
 txt(t(g.rush>0?'rush':'bell').toUpperCase(),111,731,21,g.rush>0?gold:white,'left',185,900,true);
 txt(g.rush>0?g.rush.toFixed(1)+'s':Math.floor(g.gauge)+'%',373,731,21,gold,'right');
 bar(109,754,264,19,g.rush>0?g.rush/8:g.gauge/100,gold);
 txt(g.rush>0?'×2  '+t('fire').toUpperCase():t('graze'),210,798,17,ice,'center',354)
}
function rightPanel(){
 let g=game,a=HUES[maid],tm=uiTime(),bob=4*Math.sin(tm*2.2);
 const key=lang*100+maid*10+g.stage;
 if(rightKey!==key){
  rightKey=key;
  staticRight=buffer(420,840,()=>{
  c.drawImage(hudArt,0,0,420,840);
  txt(t('stage').toUpperCase()+'  '+pad(g.stage+1)+' / 05',210,35,20,a,'center',221,900,true);
  txt(t('area',g.stage).toUpperCase(),210,72,27,white,'center',367,900,true);
  lace(14,103,398,9);
  ribbon(t('weapon'),420,180);
  sprite('gun'+maid,99,498,121,null,.17);
  txt(t('gun',maid),173,472,20,white,'left',213);
  txt(t('special',maid),173,503,17,a,'left',213);
  txt(t('role',maid),173,531,16,ice,'left',211);
  stats(maid,43,578,334,34,18);
  ribbon(t('pets'),703,286);
  },1.35)
 }
 c.drawImage(staticRight,0,0,420,840);
 let y=139;
 box(47,y,326,234,15,a,white,5);
 c.save();c.clip();deco(47,y,326,234,a);
 portrait(maid,38,y,340,234,2.35,-23,14+bob);
 rect(46,328,330,48,vert(328,48,'#0a102700','#091127ed'));c.restore();
 lace(50,y,315,8,white,true);lace(50,y+234,316,8,white);
 gloss(t('name',maid).toUpperCase(),65,350,31,176,a,'left',true,INK[maid]);
 if(messageTime>0){
  c.save();c.globalAlpha=clamp(messageTime*5,0,1);
  box(233,116,174,78,23,'#fff8e9','#402342',2);
  poly([[254,186],[229,211],[271,191]],'#fff8e9');
  block(message,320,156,155,17,19,'#412644','center',3);c.restore()
 }
 for(let i=0;i<3;i++){
  let p=g.pets[i],x=100+i*110;
  disk(x,770,35,'#101931',p?.jumbo?gold:p?ice:'#4c6685',2);
  if(p){sprite('pet'+p.type,x,770+bob*.6,p.jumbo?67:55);if(p.jumbo)star(x+30,739,14,gold,5)}
  else txt('+',x,769,28,'#48617a');
 }
}
function drawSides(){
 if(!hudArt)hudArt=buffer(420,840,cabinetLines,1.5);
 c.save();c.scale(SIDE/420,1);leftPanel();c.restore();
 c.save();c.translate(SIDE+FIELD,0);c.scale(SIDE/420,1);rightPanel();c.restore();
 for(let s of [-1,1]){
  let x=s<0?SIDE:SIDE+FIELD;
  rect(x+(s<0?-11:0),0,11,H,'#101432');
  glow(pink,9);line(x+s*4,0,x+s*4,H,pink,3);off();
  for(let i=0;i<2;i++){
   let y=i?H-1:1,k=i?-1:1;
   poly([[x+s*39,y],[x+s*5,y+52*k],[x+s*5,y+173*k],[x+s*18,y+144*k],[x+s*18,y+53*k],[x+s*50,y]],'#342348',pink,2)
  }
 }
}
function stageArea(){
 return mobile?{x:0,y:0,w:W,h:H}:{x:SIDE,y:0,w:FIELD,h:H}
}
function drawBattle(controls=true){
 let g=game,{x,y,w,h}=stageArea();
 c.save();c.translate(x,y);c.scale(w/540,h/880);
 g.draw(c);
 if(g.boss&&!g.ending&&!g.cleared){
  let by=mobile?62:14;
  chamfer(24,by-6,492,51,11,'#111531d9','#ffeca488',1.5);
  txt(t('enemy',g.stage).toUpperCase(),42,by+10,19,white,'left',322,900,true);
  txt(t('phase').toUpperCase()+'  '+g.boss.phase,496,by+10,16,gold,'right',132);
  bar(40,by+24,460,14,g.boss.hp/g.boss.maxHp,'#ff487e')
 }
 if(g.t<2.55&&controls){
  let f=clamp((2.55-g.t)*3,0,1);
  c.save();c.globalAlpha=f;
  if(!settings.reduced)c.translate(-130*(1-clamp(g.t*4,0,1))**2,0);
  rect(0,312,540,106,ramp(0,0,540,0,'#10132b36','#151630ee','#10132b36'));
  txt(t('stage').toUpperCase()+'   '+pad(g.stage+1),270,337,23,gold,'center',385,900,true);
  gloss(t('area',g.stage).toUpperCase(),270,382,38,500,HUES[maid]);
  if(g.stage===0)txt(t('knot').split(/[.。]/)[0],270,456,19,white,'center',486,800,false,navy,5);
  if(!mobile&&g.stage===0)txt('WASD   /   ← ↑ ↓ →      SHIFT   '+t('focus')+'      X   '+t('bomb'),270,488,18,ice,'center',474,800,false,navy,5);
  c.restore()
 }
 if(alertTime>0&&controls){
  c.save();c.globalAlpha=Math.min(1,alertTime*4);
  if(alertType==='warning'){
   rect(0,300,540,118,'#3c102bdd');
   for(let i=0;i<18;i++)for(let j=0;j<2;j++)slant(i*34+(uiTime()*120%34)-34,298+j*114,16,9,4,'#ffc365');
   gloss(t('warning'),270,342,52,466,'#ff8195');txt(alertValue,270,389,24,white,'center',463,900,true);
  }else{
   let ay=g.boss?126:159;
   gloss(alertValue,270,ay,27,467,alertType==='rush'?gold:pink)
  }
  c.restore()
 }
 c.restore();
 if(!mobile){
  drawSides();
  if(controls){
   let cy=32;
   box(SIDE+FIELD+374,cy-20,40,40,10,'#111931b8','#bed9f9b8',1.4);
   for(let dx of [0,9])rect(SIDE+FIELD+387+dx,cy-9,5,18,white);
   button('pause',t('pause'),SIDE+FIELD+370,cy-24,48,48,pauseGame)
  }
 }else{
  rect(0,0,W,55,'#11162ddd');
  txt(points(g.score),16,25,23,white,'left',176,900,false,'',0,boldFont);
  sprite('berry',221,24,30);txt('×'+g.lives,244,25,21,pink,'left');
  sprite('bell',313,24,28);bar(334,17,116,13,g.rush?g.rush/8:g.gauge/100,gold);
  if(g.rush)txt(t('rush'),390,42,13,gold);
  if(controls){
   for(let dx of [0,11])rect(493+dx,14,7,25,white);
   button('pause',t('pause'),470,0,70,62,pauseGame);
  }
 }
 if(controls&&(mobile||touchMode)){
  let sx=mobile?52:37,sy=H-(mobile?65:39),bx=W-sx,r=mobile?41:31;
  for(let i=0;i<2;i++){
   let xx=i?bx:sx,col=i?pink:ice;
   disk(xx,sy,r,g.focus&&!i?'#176e94f0':'#141734b0',col,2.5);
   if(i){sprite('bomb',xx-8,sy-9,r*.74);txt(g.bombs,xx+13,sy-7,r*.55,white)}
   else{
    disk(xx,sy-9,r*.29,null,ice,2);disk(xx,sy-9,4,white);
    line(xx-18,sy-9,xx-8,sy-9,ice,2);line(xx+8,sy-9,xx+18,sy-9,ice,2)
   }
   txt(t(i?'bomb':'focus').toUpperCase(),xx,sy+r*.46,r*.34,white,'center',r*1.62);
   button(i?'bomb':'focus',t(i?'bomb':'focus'),xx-r-9,sy-r-9,r*2+18,r*2+18,()=>i?bombQueued=true:focusToggle=!focusToggle,i?undefined:focusToggle)
  }
 }
}
