// Application lifecycle. UI and combat share only the public Game interface.
const shell=document.getElementById('cabinet'),canvas=document.getElementById('game'),access=document.getElementById('actions');
const storageKey='jc.cafe-barrage.1';
let settings={auto:true,sense:1.1,offset:72,music:.64,fx:.72,voice:.82,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
 contrast:false,high:[0,0,0],wins:[false,false,false,false,false]};
const nativeLang=(navigator.language||'en').toLowerCase();
lang=nativeLang.startsWith('ja')?2:/^zh(-hans|-cn|-sg|$)/.test(nativeLang)?3:nativeLang.startsWith('zh')?1:0;
try{
 const data=JSON.parse(localStorage.getItem(storageKey));
 if(data){
  if(LANG[data.lang])lang=data.lang;
  if(NAMES[data.maid])maid=data.maid;
  if([0,1,2].includes(data.difficulty))difficulty=data.difficulty;
  for(let [k,v] of Object.entries(settings))if(typeof data[k]===typeof v&&(!Array.isArray(v)||data[k]?.length===v.length))settings[k]=data[k]
 }
}catch{}
function save(){
 document.documentElement.lang=LANG[lang];
 try{localStorage.setItem(storageKey,JSON.stringify({...settings,lang,maid,difficulty}))}catch{}
}
function tally(){if(game){settings.high[difficulty]=Math.max(settings.high[difficulty],game.score);save()}}
function setLevels(){sound.set(settings.music,settings.fx,settings.voice)}
function announce(label){document.getElementById('live').textContent=label}
function say(text,time=3.6){message=text;messageTime=time;announce(text)}
function banner(type,text,time=1.6){alertType=type;alertValue=text;alertTime=time;announce(text)}
function onEvent(id,v){
 switch(id){
  case 'ufo':say(t('shoot'),2.7);break;
  case 'hit':say(t('ouch'),2);break;
  case 'bomb':say(t('special',maid),2.4);banner(id,t('special',maid));break;
  case 'warning':sound.voice('Ready');say(t('danger'));banner(id,t('enemy',game.stage),2.45);break;
  case 'phase':say(v===1?t('line',maid):t('nice'));sound.voice(maid);break;
  case 'fusion':say(t('combo'));banner(id,t('combo')+'  '+t('pet',v));break;
  case 'pet':say(t('pet',v)+'!');break;
  case 'power':say(t('plus'),1.9);break;
  case 'rush':sound.voice('Power');banner(id,t('rush').toUpperCase()+'  ×2',1.7);break;
  case 'victory':case 'stageClear':case 'death':{
   tally();resetInput();readOnlyArt=false;
   screen=id==='death'?'over':id==='stageClear'?'cleared':'victory';
   if(screen==='victory'){settings.wins[maid]=true;save()}
   sound.music(id==='death'?'off':'clear');sound.sfx(id==='death'?'over':'clear');
   sound.voice(id==='death'?'Over':'Win');announce(t(screen)+'  '+points(game.score));break;
  }
 }
}
let keys=new Set(),steer=null,touches=new Set(),bombQueued=false,focusToggle=false,touchMode=matchMedia('(pointer: coarse)').matches;
let padNow={},padWas={},layout='',lastScreen='',lastKeys='',ready=false;
function resetInput(){steer=null;keys.clear();touches.clear();focusToggle=false;bombQueued=false;hover=focusId=''}
function pick(i){
 if(i===maid&&preview)return;
 maid=i;preview=new Game(maid,difficulty,{reduced:()=>settings.reduced});previewFocus=false;selectionAge=0;
 if(ready)sound.sfx('move');save();announce(t('name',maid)+'  '+t('role',maid)+'  '+t('gun',maid))
}
function beginStage(){
 resetInput();screen='play';sound.pause(false);sound.music('stage');sound.sfx('launch');alertTime=0;
 say(t('line',maid),4.6);sound.voice('Go');announce(t('area',game.stage)+'  '+message)
}
function startRun(){
 game=new Game(maid,difficulty,{lang:()=>lang,reduced:()=>settings.reduced,sfx:id=>sound.sfx(id),event:onEvent});
 beginStage()
}
function advance(){
 if(screen==='over')game.continue();else if(screen==='cleared')game.nextStage();else return;
 beginStage()
}
function pauseGame(){
 if(screen!=='play')return;
 resetInput();screen='pause';tally();sound.sfx('pause');sound.pause(true);announce(t('paused'))
}
function resumeGame(){if(screen!=='pause')return;resetInput();screen='play';sound.pause(false);sound.sfx('resume');announce(t('resume'))}
function confirmQuit(){screen='quit'}
function toMenu(){tally();resetInput();game=null;readOnlyArt=false;screen='select';sound.pause(false);sound.music('menu');announce(t('choose'))}
function openPage(which){parentPage=screen;screen=which;readOnlyArt=false;helpIndex=0;feedback='';announce(t(which))}
function backPage(){
 if(readOnlyArt){readOnlyArt=false;return}
 if(screen==='play')pauseGame();
 else if(screen==='pause')resumeGame();
 else if(screen==='quit')screen='pause';
 else if(['help','watch','setting'].includes(screen))screen=parentPage;
 else if(screen!=='select')toMenu()
}
function resize(){
 const outer=document.getElementById('viewport'),ww=outer.clientWidth||innerWidth,hh=outer.clientHeight||innerHeight;
 mobile=ww/hh<1.08;
 const battle=screen==='play';
 if(mobile){W=battle?540:460;H=battle?880:clamp(Math.round(460*hh/ww),802,997)}else{W=1440;H=840}
 let rw=ww,rh=hh;
 if(!mobile){
  let scale=Math.min(ww/W,hh/H);
  rw=Math.min(ww,scale*W*1.045);rh=Math.min(hh,scale*H*1.105)
 }else{
  rw=Math.min(ww,hh*(battle?.68:.665));rh=Math.min(hh,ww*2.41)
 }
 let ratio=Math.min(devicePixelRatio||1,2,2048/Math.max(rw,rh));
 canvas.width=Math.round(rw*ratio);canvas.height=Math.round(rh*ratio);
 shell.style.width=rw+'px';shell.style.height=rh+'px';c=canvas.getContext('2d',{alpha:false});
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
 layout=mobile+':'+battle;lastKeys='';steer=null;
}
function drawUI(){
 if(lastScreen!==screen){hover=focusId='';lastScreen=screen;lastKeys=''}
 if(layout!==mobile+':'+(screen==='play'))resize();
 buttons=[];c.save();
 if(screen==='select')drawSelect();
 else if(screen==='play')drawBattle();
 else if(screen==='pause')drawPause();
 else if(screen==='setting')drawSettings();
 else if(screen==='help')drawHelp();
 else if(screen==='watch')drawGallery();
 else drawResults();
 let b=buttons.find(b=>b.id===focusId);
 if(b){box(b.x-2,b.y-2,b.w+4,b.h+4,7,null,navy,6);box(b.x-2,b.y-2,b.w+4,b.h+4,7,null,gold,3)}
 c.restore();syncAccess();
}
function syncAccess(){
 const sig=screen+lang+buttons.map(b=>b.id+'_'+b.label+'_'+(b.selected??'')).join('|');
 if(sig===lastKeys)return;
 lastKeys=sig;
 const focused=document.activeElement?.dataset?.key;
 access.replaceChildren(...buttons.map(b=>{
  const el=document.createElement('button');
  el.textContent=b.label;el.type='button';el.dataset.key=b.id;
  if(b.selected!==undefined)el.setAttribute('aria-pressed',String(b.selected));
  el.addEventListener('focus',()=>focusId=b.id);el.addEventListener('blur',()=>focusId='');
  el.addEventListener('click',()=>activate(buttons.find(q=>q.id===b.id)));return el
 }));
 if(focused)Array.from(access.children).find(n=>n.dataset.key===focused)?.focus({preventScroll:true})
}
function activate(item){
 if(!item)return;
 sound.start();sound.sfx(item.id==='back'?'back':'select');
 item.action();if(ready)drawUI()
}
function padUpdate(){
 let p;
 try{p=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{}
 let old=padWas;
 if(!p){padWas=padNow={};if(old.link&&screen==='play')pauseGame();return}
 const down=n=>!!p.buttons[n]?.pressed;
 let ax=n=>Math.abs(p.axes[n]||0)>.17?p.axes[n]:0;
 let k=padNow={link:true,x:ax(0)||+down(15)-down(14),y:ax(1)||+down(13)-down(12),a:down(0),b:down(1),
  start:down(9),bomb:down(7)||down(5),focus:down(6)||down(4),prev:down(4),next:down(5)};
 padWas=k;
 if(k.start&&!old.start){sound.start();if(screen==='select')startRun();else if(screen==='cleared'||screen==='over')advance();else backPage();return}
 if(screen==='play'){
  if((k.bomb&&!old.bomb)||(k.b&&!old.b))bombQueued=true;return
 }
 if(k.b&&!old.b){backPage();return}
 if(k.a&&!old.a){sound.start();confirmAction();return}
 let dx=Math.abs(k.x)>.54&&Math.abs(old.x||0)<.54?Math.sign(k.x):0,dy=Math.abs(k.y)>.54&&Math.abs(old.y||0)<.54?Math.sign(k.y):0;
 if(screen==='select'&&((k.prev&&!old.prev)||(k.next&&!old.next))){difficulty=(difficulty+(k.next?1:2))%3;save()}
 if(dx||dy)navigate(dx,dy)
}
function navigate(dx,dy){
 if(screen==='select'&&!focusId){
  if(dx)pick((maid+dx+5)%5);else if(dy){difficulty=(difficulty+dy+3)%3;save();sound.sfx('move')}
  return
 }
 const id=buttons.findIndex(b=>b.id===focusId),n=buttons.length;
 if(n){focusId=buttons[(id<0?0:(id+Math.sign(dx||dy)+n)%n)].id;sound.sfx('move')}
}
function confirmAction(){
 if(focusId){const b=buttons.find(b=>b.id===focusId);if(b){activate(b);return}}
 if(readOnlyArt)readOnlyArt=false;
 else if(screen==='select')startRun();
 else if(screen==='pause')resumeGame();
 else if(screen==='cleared'||screen==='over')advance();
 else if(screen==='victory')readOnlyArt=true;
 else if(screen!=='play')backPage()
}
function operate(e){
 if(!ready||e.metaKey||e.ctrlKey||e.altKey)return;
 const key=e.code;
 if(key==='Tab'){focusId='';return}
 if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD','KeyX','KeyZ','KeyP','KeyF','Space','Enter','Escape','KeyH','KeyG','Backspace','Digit1','Digit2','Digit3','Digit4','Digit5'].includes(key))return;
 e.preventDefault();keys.add(key);
 if(e.repeat)return;
 sound.start();
 if(key==='Escape'||key==='Backspace'){if(screen==='select'){document.activeElement?.blur();focusId=''}else backPage();return}
 if(screen==='play'){
  if(key==='KeyP')pauseGame();else if(key==='KeyX'||key==='Space')bombQueued=true;
  else if(key==='KeyF')focusToggle=!focusToggle;
  return
 }
 if(key==='Enter'||key==='Space'||key==='KeyZ'){confirmAction();return}
 if(screen==='pause'&&key==='KeyP')resumeGame();
 if(screen==='select'){
  if(key==='KeyH')openPage('help');
  if(key==='KeyG')openPage('watch');
  if(key.startsWith('Digit')){pick(+key.slice(-1)-1);focusId=''}
 }
 const dx=Number(['ArrowRight','KeyD'].includes(key))-Number(['ArrowLeft','KeyA'].includes(key));
 const dy=Number(['ArrowDown','KeyS'].includes(key))-Number(['ArrowUp','KeyW'].includes(key));
 if(dx||dy)navigate(dx,dy)
}
function point(e){
 let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}
}
function hit(p){return buttons.slice().reverse().find(b=>p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)}
function steerTo(pos){
 let r=stageArea();
 let tx=(pos.x-r.x)*540/r.w,ty=(pos.y-r.y)*880/r.h;
 if(steer.touch){
  tx=steer.x+(tx-steer.fx)*settings.sense;
  ty=steer.y+(ty-steer.fy)*settings.sense
 }
 steer.tx=clamp(tx,16,524);steer.ty=clamp(ty,88,838)
}
let pressed=null;
canvas.addEventListener('pointerdown',e=>{
 if(!ready||e.button!==0)return;
 e.preventDefault();canvas.setPointerCapture?.(e.pointerId);sound.start();
 if(e.pointerType==='touch')touchMode=true;
 document.activeElement?.blur();focusId='';
 let p=point(e),b=hit(p);
 if(b){if(screen==='play')activate(b);else{pressed={id:b.id,ptr:e.pointerId};hover=b.id}return}
 if(screen!=='play')return;
 let r=stageArea();if(p.x<r.x||p.x>r.x+r.w)return;
 touches.add(e.pointerId);
 if(steer)return;
 let touch=e.pointerType!=='mouse',fx=(p.x-r.x)*540/r.w,fy=(p.y-r.y)*880/r.h;
 steer={pointer:e.pointerId,touch,x:game.x,y:clamp(game.y+clamp(fy-settings.offset-game.y,-45,45),88,838),fx,fy};
 steerTo(p)
});
canvas.addEventListener('pointermove',e=>{
 const p=point(e);
 if(steer?.pointer===e.pointerId){steerTo(p);return}
 hover=hit(p)?.id||'';canvas.style.cursor=hover?'pointer':screen==='play'?'crosshair':'default'
});
canvas.addEventListener('pointerleave',()=>hover='');
function release(e){
 touches.delete(e.pointerId);if(steer?.pointer===e.pointerId)steer=null;
 if(pressed?.ptr===e.pointerId){
  const b=hit(point(e)),id=pressed.id;pressed=null;hover='';
  if(b&&b.id===id&&e.type==='pointerup')activate(b)
 }
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release);
canvas.oncontextmenu=e=>e.preventDefault();
function getInput(){
 let held=(...k)=>k.some(s=>keys.has(s));
 const ax=+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),ay=+held('ArrowDown','KeyS')-held('ArrowUp','KeyW');
 const input={x:ax||padNow.x||0,y:ay||padNow.y||0,tx:steer?.tx,ty:steer?.ty,bomb:bombQueued,
  focus:!!(focusToggle||held('ShiftLeft','ShiftRight')||padNow.focus||touches.size>=2),
  fire:!!(settings.auto||held('KeyZ')||steer||padNow.a||touches.size>0)};
 bombQueued=false;return input
}
let previousTime=0,lastSave=0;
function loop(ms){
 dt=clamp((ms-previousTime)*.001,0,1/20);previousTime=ms;clock+=dt;
 selectionAge+=dt;padUpdate();
 if(screen==='play'){
  messageTime-=dt;alertTime-=dt;
  game.update(dt,getInput());
  if(screen==='play')sound.music(game.rush>0?'rush':game.boss?'boss':'stage');
  if(clock-lastSave>4){lastSave=clock;tally()}
 }
 drawUI();requestAnimationFrame(loop)
}
window.addEventListener('keydown',operate);
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{resetInput();pauseGame()});
window.addEventListener('pagehide',tally);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseGame();sound.pause(true)}else if(screen==='select'||screen==='play')sound.pause(false)});
window.addEventListener('resize',resize);
document.getElementById('tracks').addEventListener('change',async e=>{
 try{let count=await sound.importFiles(e.target.files);feedback=count?'':t('loadError');sound.start();setLevels();if(count&&parentPage==='select')sound.music('menu')}catch{feedback=t('loadError')}e.target.value=''
});
async function init(){
 resize();save();
 const tasks=Object.entries(ASSETS).filter(([id])=>!id.includes('/'));
 let loaded=0;
 await Promise.all(tasks.map(async ([id,src])=>{
  let im=new Image();im.src=src;await im.decode();pic[id]=im;document.getElementById('progress').value=++loaded/tasks.length
 }));
 prepareArt();pick(maid);ready=true;setLevels();sound.music('menu');
 document.getElementById('boot').hidden=true;
 drawUI();requestAnimationFrame(loop)
}
init().catch(err=>{console.error(err);document.getElementById('loading').textContent='Café Barrage · '+(lang?['','請重新載入','再読み込みしてください','请重新加载'][lang]:'Please reload')})
