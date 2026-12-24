let parentPage='select',helpIndex=0,viewing=0,feedback='',readOnlyArt=false;
function vignette(){
 rect(0,0,W,H,vert(0,H,'#151632','#233455','#141832'));
 grid(0,0,W,H,31,'#6eabde12');
 for(let i=0;i<75;i++){
  let x=W*(.5+Math.sin(i*7.05)*.495),y=H*(.5+Math.cos(i*3.52)*.495);
  star(x,y,(5+3*Math.sin(i+uiTime()*2)),i%2?'#ffc4e672':'#9bbfff64')
 }
 for(let i of [-1,1]){
  c.save();c.translate(W/2,H/2);c.rotate(-.36);
  for(let j=0;j<3;j++)rect(-W,i*(H*.46+20*j),W*2,10,pink+'32');c.restore()
 }
}
function modalWidth(max=720){return mobile?W-24:max}
function dialog(title,h,max=720){
 let w=modalWidth(max),x=(W-w)/2,y=(H-h)/2;
 frame(x,y,w,h,pink,vert(y,h,'#253656','#152542','#131934'),21);
 lace(x+18,y+81,w-36,9);gloss(title.toUpperCase(),W/2,y+43,mobile?32:40,w-52);
 return {x,y,w,h}
}
function smallBtn(key,label,x,y,w,h,fn,active=false){
 let col=hot(key)?white:active?gold:ice;
 box(x,y,w,h,8,active?'#68432f':hot(key)?'#3f557a':'#233657',col,1.5);
 txt(label,x+w/2,y+h/2+1,Math.min(h*.52,20),col,'center',w-12,800);
 button(key,label,x,y,w,h,fn,active)
}
function controlsPair(base,y,a,b,cb,cc,w=modalWidth()-52,k=.44){
 let l=W/2-w/2,h=mobile?53:58;
 btn(base+'-left',a,l,y,w*k-7,h,cb,false,mobile?16:19);
 btn(base+'-right',b,l+w*k+7,y,w*(1-k)-7,h,cc,true,mobile?18:24)
}
function drawPause(){
 let w=modalWidth(489),x=W/2-w/2;
 if(!mobile){
  drawBattle(false);rect(0,0,W,H,'#090f2780');
  let d=dialog(t('paused'),536,w);
  txt(t('area',game.stage),W/2,d.y+123,25,ice,'center',w-50);
  txt(t('difficulty')+'   /   '+t(['easy','normal','hard'][difficulty]),W/2,d.y+164,19,gold);
  ['resume','help','setting','quit'].forEach((key,i)=>btn(key,t(key),x+42,d.y+206+76*i,w-84,56,[resumeGame,()=>openPage('help'),()=>openPage('setting'),confirmQuit][i],!i));
 }else{
  drawBattle(false);rect(0,0,W,H,'#090f2785');
  if(!hudArt)hudArt=buffer(420,840,cabinetLines,1.3);
  let sy=H*.127;
  gloss(t('paused').toUpperCase(),W/2,sy/2,39,W-40);
  for(let i=0;i<2;i++){
   c.save();c.translate(8+i*(W/2-3),sy);c.scale((W/2-12)/420,Math.min(H*.57,502)/840);
   i?rightPanel():leftPanel();c.restore()
  }
  let y=sy+Math.min(H*.57,502)+19;
  block(game.pets.length?game.pets.map(p=>(p.jumbo?'★ ':'')+t('pet',p.type)).join('   ·   '):t('shoot'),W/2,y+10,W-42,16,18,ice,'center',2);
  y+=Math.max(40,(H-810)*.54);
  smallBtn('help',t('help'),18,y,204,49,()=>openPage('help'));
  smallBtn('setting',t('setting'),238,y,204,49,()=>openPage('setting'));
  controlsPair('pause',y+69,t('quit'),t('resume'),confirmQuit,resumeGame,W-36)
 }
}
function drawHelp(){
 vignette();
 let {x,y,w,h}=dialog(t('help'),mobile?752:714,790);
 const pages=['controls','guide','pets'];
 pages.forEach((key,i)=>smallBtn('help'+i,t(key),x+19+i*(w-31)/3,y+109,(w-31)/3-8,44,()=>{helpIndex=i},helpIndex===i));
 let inset=mobile?24:44;
 if(helpIndex===0){
  block(t('story'),W/2,y+220,w-2*inset, mobile?17:21,mobile?22:27,gold,'center',4);
  for(let [i,key] of ['keys','touch','pad'].entries()){
   let yy=y+332+i*119;
   line(x+inset,yy-59,x+w-inset,yy-59,'#526987');
   sprite(['gun0','berry','pet1'][i],x+inset+29,yy,mobile?54:68);
   block(t(key),x+inset+(mobile?70:95),yy,w-2*inset-(mobile?71:96),mobile?16:20,mobile?21:28,white,'left',4)
  }
 }else{
  let pets=helpIndex===2,keys=pets?['pet0','pet1','pet2','pet3']:['maid0','macaron','bell','boss0'];
  keys.forEach((id,i)=>{
   let yy=y+(pets?218:228)+i*(pets?(mobile?106:99):(mobile?113:107));
   if(i)line(x+inset,yy-54,x+w-inset,yy-54,'#445771');
   let ox=x+inset+(mobile?81:109),width=w-2*inset-(mobile?84:110);
   sprite(id,x+inset+(mobile?30:42),yy,i===0&&!pets?53:mobile?65:84);
   if(pets)txt(t('pet',i),ox,yy-21,21,HUES[i],'left',width);
   block(t(pets?'job':['knot','items','fever','targets'][i],pets?i:undefined),ox,pets?yy+16:yy,width,mobile?16:20,mobile?19:25,white,'left',pets?3:5)
  });
  if(pets)block(t('rescue'),W/2,y+h-127,w-44,16,18,gold,'center',4);
  else block(t('shoot'),W/2,y+h-113,w-44,17,19,pink)
 }
 btn('back',t('back'),W/2-110,y+h-71,220,48,backPage,true,20)
}
function drawSettings(){
 vignette();
 let {x,y,w,h}=dialog(t('setting'),756,684),m=mobile;
 language(W/2-137,y+109,274,43);
 let rows=['motion','contrast','auto','sense','offset'];
 if(sound.hasMusic)rows.push('music');if(sound.hasEffects)rows.push('fx');if(sound.hasVoices)rows.push('voice');
 let rowH=Math.min(64,400/rows.length),right=x+w-(m?26:42);
 rows.forEach((key,i)=>{
  let k=key==='motion'?'reduced':key,v=settings[k],yy=y+190+rowH*i;
  txt(t(key),x+(m?25:43),yy,m?17:22,white,'left',m?209:318);
  if(typeof v==='boolean'){
   smallBtn('option-'+k,t(v?'on':'off'),right-120,yy-20,120,40,()=>{settings[k]=!v;save()},v)
  }else{
   let isScale=k==='sense',isNum=isScale||k==='offset';
   let val=isScale?v.toFixed(1)+'×':k==='offset'?Math.round(v)+' px':Math.round(v*100)+'%';
   let adjust=sign=>{
    let step=k==='offset'?10:.1;
    settings[k]=Math.round(clamp(v+sign*step,isScale?.5:0,isScale?2:k==='offset'?130:1)*10)/10;
    save();setLevels()
   };
   txt(val,right-86,yy,18,ice,'center',88);
   for(let s of [-1,1]){
    let xx=right-86+s*67-20;
    smallBtn('set-'+k+s,s>0?'+':'−',xx,yy-20,40,40,()=>adjust(s));
    buttons[buttons.length-1].label=t(key)+' '+(s>0?'+':'−')+' '+val
   }
  }
  if(i+1<rows.length)line(x+25,yy+rowH/2,right,yy+rowH/2,'#354c69')
 });
 let by=y+h-153;
 if(!sound.hasMusic||feedback)block(feedback||t('localHint'),W/2,by-38,w-45,16,20,ice);
 const wid=sound.hasImports?(w-76)/2:w-60;
 smallBtn('load',t('local'),x+30,by,wid,44,()=>document.getElementById('tracks').click());
 if(sound.hasImports)smallBtn('remove',t('remove'),x+46+wid,by,wid,44,async()=>{await sound.clearImports();feedback=''});
 btn('back',t('back'),W/2-110,y+h-78,220,52,backPage,true,20)
}
function drawResults(){
 let victory=screen==='victory',failed=screen==='over',done=game.stage;
 if(victory){
  victoryArt(maid);
  if(readOnlyArt)return;
  if(!settings.reduced){
   for(let i=0;i<51;i++){
    let x=(.5+.47*Math.sin(i*7.12))*W+18*Math.sin(clock*2+i),y=(i*82+clock*(78+16*(i%4)))%(H+30)-20;
    c.save();c.translate(x,y);c.rotate(i+clock*2);
    rect(-3,-6,5.5*Math.sin(i+clock*4),11,[pink,ice,gold,white][i%4]);c.restore()
   }
  }
  let by=mobile?H*.68:H-203;
  rect(0,by-58,W,H-by+58,vert(by-58,172,'#0e133000','#0e1330ed','#0e1330fa'));
  gloss(t('victory').toUpperCase(),W/2,by+4,mobile?40:53,W-43,HUES[maid]);
  txt(t('mech',maid),W/2,by+59,mobile?24:30,gold,'center',W-36,900,true,navy,3);
  txt(t('score')+'    '+points(game.score)+'    ·    '+t('best')+'   ×'+game.maxChain,W/2,by+100,mobile?18:21,white,'center',W-50);
  controlsPair('finish',by+128,t('menu'),t('view'),toMenu,()=>readOnlyArt=true,mobile?W-42:678);
  return
 }
 drawBattle(false);rect(0,0,W,H,'#080e27ac');
 if(screen==='quit'){
  let d=dialog(t('sure'),304,512);
  block(t('lost'),W/2,d.y+152,d.w-52,21,28,white);
  controlsPair('end',d.y+209,t('quit'),t('back'),toMenu,()=>screen='pause',d.w-50);
  return
 }
 let {x,y,w,h}=dialog(t(failed?'over':'cleared'),634,593);
 txt(t('stage')+' '+pad(done+1)+'   /   '+t('area',done),W/2,y+127,21,ice,'center',w-40);
 sprite(failed?'pet0':'pet2',W/2,y+220,115,null,Math.sin(uiTime()*3)*.07);
 gloss(points(game.score),W/2,y+319,44,w-66,gold,'center',false,'#844631');
 ['kills','best','grazes','rescues'].forEach((k,i)=>{
  let xx=x+34+(i%2)*(w-52)/2,yy=y+380+43*(i>>1);
  txt(t(k),xx,yy,mobile?15:19,ice,'left',(w-60)*.32);
  txt([game.kills,game.maxChain,game.grazes,game.rescues][i],xx+(w-94)/2,yy,19,white,'right',64,900)
 });
 line(x+25,y+456,x+w-25,y+456,'#487290',1.6);
 let next=failed?t('rest'):t('stage')+' '+pad(done+2)+'   /   '+t('area',done+1);
 block(next,W/2,y+495,w-52,mobile?17:20,23,gold,'center',2);
 controlsPair('stage',y+546,t('menu'),t(failed?'continue':'next'),toMenu,advance,w-45)
}
function victoryArt(i){
 rect(0,0,W,H,'#0d132b');
 let im=pic['end'+i],h=W*im.height/im.width;
 if(mobile&&!readOnlyArt){
  vignette();logo(W/2,H*.15,1.13);
  lace(0,(H-h)/2-7,W,10,white,true);lace(0,(H+h)/2+7,W,10,white)
 }
 c.drawImage(im,0,(H-h)/2,W,h);
 if(readOnlyArt){
  let x=mobile?W/2-80:W-196,y=mobile?H-105:H-67;
  btn('back',t('back'),x,y,160,47,()=>readOnlyArt=false,false,17)
 }
}
function drawGallery(){
 if(readOnlyArt){victoryArt(viewing);return}
 vignette();logo(W/2,85,1.15);gloss(t('watch').toUpperCase(),W/2,165,45,W-45);
 let width=mobile?418:848,height=mobile?89:94;
 for(let i=0;i<5;i++){
  let x=(W-width)/2,y=214+i*(height+9),open=settings.wins[i];
  frame(x,y,width,height,open||hot('win'+i)?HUES[i]:'#57708b','#182848',10);
  c.save();box(x+6,y+5,104,height-10,8,INK[i]);c.clip();
  portrait(i,x+6,y+5,104,height-10,3.3);c.restore();
  txt(t('name',i),x+125,y+height*.31,21,HUES[i],'left');
  block(open?t('mech',i):t('locked'),x+125,y+height*.67,width-148,mobile?15:21,18,open?gold:'#d9e9fc','left',2);
  if(open){
   txt('▶',x+width-28,y+height*.35,19,white);
   button('win'+i,t('mech',i),x,y,width,height,()=>{viewing=i;readOnlyArt=true})
  }
 }
 btn('back',t('back'),W/2-114,H-76,228,52,backPage,true,20)
}
