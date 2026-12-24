// The menu and the game share their shot simulation and sprite atlas.
let maid=0,difficulty=1,lang=0,W=1440,H=840,mobile=false,clock=0,dt=0,screen='select',game,preview,buttons=[],hover='',focusId='',selectionAge=10,previewFocus=false,selectionCache,cacheKey='';
let c;
const uiTime=()=>settings.reduced?0:clock;
function hot(id){return hover===id||focusId===id}
function button(id,label,x,y,w,h,action,selected){
 buttons.push({id,label,x,y,w,h,action,selected});
}
function btn(id,label,x,y,w,h,fn,primary=false,size=22){
 let over=hot(id), col=primary?pink:ice;
 c.save();c.lineJoin='round';
 if(over||primary)glow(over?white:'#ff3589',over?14:12);
 let bg=primary?vert(y,h,'#ffbada','#ff65a8',[.49,'#f74996'],[.5,'#db226b'],'#fa4f92'):vert(y,h,'#304667','#203258','#191f42');
 chamfer(x,y,w,h,Math.min(15,h*.23),bg,over?white:primary?'#ffedba':'#77aacc',primary?3:2);off();
 if(primary){
  chamfer(x+5,y+5,w-10,h-10,10,null,'#ffb7d2',1.2);
  for(let s of [-1,1])star(x+w*.5+s*(w*.5-25),y+h*.5,10+Math.sin(uiTime()*4)*3,'#ffeec2')
 }else if(over)rect(x+8,y+h-4,w-16,2,col);
 txt(label.toUpperCase(),x+w/2,y+h/2+1,size,white,'center',w-(primary?66:17),900,primary,primary?'#9a1f57':'#172037',primary?4:2,boldFont);
 c.restore();button(id,label,x,y,w,h,fn)
}
function language(x,y,w,h){
 let opts=['EN','繁','日','简'],names=['English','繁體中文','日本語','简体中文'];
 box(x,y,w,h,10,'#0b142d','#647995',1.5);
 for(let i=0;i<4;i++){
  let x0=x+i*w/4,id='lang'+i;
  if(i===lang||hot(id))box(x0+2,y+2,w/4-4,h-4,8,i===lang?'#ff89bc':'#395779',i===lang?white:ice,1.4);
  txt(opts[i],x0+w/8,y+h/2+1,h*.5,i===lang?'#381831':white);
  button(id,names[i],x0-1,y-3,w/4+1,h+6,()=>{lang=i;save();announce(names[i]);},lang===i)
 }
}
function logo(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.05);
 sprite('cup',-121,-1,70,null,-.17);gloss('Café Barrage',27,0,37,240,'#ff91b6');
 star(151,-19,10,gold);star(135,20,6,ice);c.restore()
}
function selectionBackground(){
 let a=HUES[maid],b=INK[maid];
 rect(0,0,W,H,vert(0,H,'#0d1934','#202344','#0b172e'));
 c.save();if(mobile){c.translate(-26,70);c.scale(.72,(H-290)/840)}
 const g=ramp(50,150,410,640,b,a,'#fff0dd',a,b);
 poly([[-10,340],[910,9],[1540,22],[1540,295],[-10,829]],g);
 c.save();c.clip();
 for(let i=0;i<32;i++){
  let k=i*TAU/32,d=.02+.062*Math.sin(2*i)**2;
  poly([[275,329],[275+Math.cos(k)*1300,329+Math.sin(k)*1300],[275+Math.cos(k+d)*1300,329+Math.sin(k+d)*1300]],i%3?'#fff0e82b':'#fff0e850')
 }
 c.beginPath();for(let j=0;j<72;j++)for(let i=0;i<128;i++){
  let x=i*12+(j%2)*6,y=j*12,r=clamp((Math.hypot(x-260,y-360)-145)/61,0,3.3);
  c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)
 }finish('#7d205237');
 c.restore();
 for(let j=0;j<2;j++){
  let y=j?834:331;
  for(let l=0;l<3;l++){
   let f=l*(j?17:-16);
   line(0,y+f,1500,y-545+f,l?b:a,l===0?5:l===1?10:2)
  }
  for(let i=0;i<12;i++)slant(61+i*19,y-60-(61+i*19)*.364,10,39,16,a+'7d')
 }
 for(let i=0;i<72;i++){
  let x=Math.sin(i*855)*665+693,y=Math.sin(i*243.84)*313+423;
  if(i%4===0)star(x,y,8+i%12,'#ffeac0',5);
  else star(x,y,3+i%11,'#fff4fcab')
 }
 for(let i=0;i<5;i++){
  let y=167+i*68;line(0,y,88,y,'#58badf39',2);line(88,y,113,y-26,'#58badf39',2);disk(114,y-27,3,'#78cee555')
 }
 c.restore()
}
function selectHeader(){
 if(mobile){
  rect(0,0,W,95,vert(0,95,'#1d2745','#162340'));lace(0,94,W,8);
  logo(111,26,.65);language(232,8,216,37);
  gloss(t('choose'),W/2,73,31,W-84);
 }else{
  rect(0,0,W,88,vert(0,88,'#142241','#101a34'));
  grid(0,0,W,87,23,'#72b2ee0a');line(0,82,W,82,'#4e739c',2);
  lace(0,87,W,12,'#fce4ffee');line(0,86,W,86,pink,3);
  let p=[[333,-7],[1107,-7],[1043,93],[1024,105],[415,105],[397,93]];
  glow('#fb60b4',13);poly(p,vert(0,105,'#12233b','#282245','#183657'),pink,5);off();
  poly([[342,-7],[1098,-7],[1038,89],[1022,98],[418,98],[402,89]],null,ice,2);
  for(let s of [-1,1])for(let j=0;j<3;j++)slant(716+s*(269+j*14),38,7,30,-s*9,j===0?pink:j===1?white:ice);
  gloss(t('choose'),720,49,54,505);
  logo(173,45,.94);language(1175,23,224,43)
 }
}
function roster(x,y,w,h,gap){
 const tile=(w-gap*4)/5, s=mobile?6:20;
 let order=[0,1,2,3,4].filter(i=>i!==maid);order.push(maid);
 for(let i of order){
  const active=i===maid,over=hot('maid'+i),x0=x+i*(tile+gap),y0=y-(active?(mobile?6:10):over?4:0),h0=h+y-y0;
  const col=HUES[i],b=INK[i];
  c.save();c.lineJoin='round';
  if(active||over)glow(active?pink:ice,16);
  slant(x0,y0,tile,h0,s,'#132244',active?'#ff63ac':over?ice:'#b0ccd8',active?9:3);off();
  slant(x0,y0,tile,h0,s,null,active?'#fffbeb':col,active?3:1);c.clip();
  deco(x0-s,y0,tile+2*s,h0,col);
  line(x0-1,y0+h0,x0+tile,y0,b+'55',26);
  let z=mobile?3.35:2.35;
  portrait(i,x0,y0,tile,h0,z,mobile?0:-15,mobile?-4:-8);
  rect(x0-s,y0+h0*.55,tile+2*s,h0*.45,vert(y0+h0*.55,h0*.45,'#08102700','#091331e8'));
  if(!active&&!over)rect(x0-s,y0,tile+s*2,h0,'#0e123036');
  if(!mobile)txt(pad(i+1),x0+8,y+h-18,21,white,'left',44,900,true,navy,4,boldFont);
  txt(t('name',i).toUpperCase(),mobile?x0+tile/2-3:x0+tile-s-6,y+h-(mobile?12:18),mobile?15:25,white,mobile?'center':'right',mobile?tile-10:tile-65,900,true,navy,3,boldFont);
  c.restore();
  if(active)gloss('1P',x0+tile-(mobile?9:21),y0+(mobile?6:13),mobile?18:33,65);
  if(settings.wins[i])star(x0+s+13,y0+13,11,gold,5);
  button('maid'+i,t('name',i),x0,y0,tile,h0,()=>pick(i),active)
 }
}
function stats(i,x,y,w,row,sz){
 ['speed','fire','spread'].forEach((item,j)=>{
  let yy=y+j*row;
  txt(t(item).toUpperCase(),x,yy,sz,white,'left',w*.39);
  pips(x+w*.42,yy-row*.28,w*.45,row*.55,STATS[i][j],HUES[i]);
  txt(STATS[i][j]+'/5',x+w,yy,sz*.91,'#d1efff','right',w*.12)
 })
}
function radar(x,y,w,h){
 let title=mobile?24:31;
 box(x,y,w,h,9,'#0a1c35','#5e90ab',1.5);
 grid(x+2,y+title,w-4,h-title-3,mobile?17:24);
 c.save();c.translate(x,y+title);preview.preview(c,w,h-title,settings.reduced?0:dt,previewFocus);c.restore();
 let g=vert(y,title,'#3e657f','#26465f');
 box(x+1,y+1,w-2,title,[7,7,0,0],g);
 disk(x+13,y+title/2+1,3.5,previewFocus?gold:'#80ffc0');
 txt(t(previewFocus?'focus':'preview').toUpperCase(),x+w/2+6,y+title/2+1,mobile?12:15,white,'center',w-33);
 for(let i=0;i<4;i++){
  let xx=x+9+(i%2)*(w-18),yy=i>1?y+h-9:y+title+9;
  line(xx,yy,xx+(i%2?-11:11),yy,ice,1.6);line(xx,yy,xx,yy+(i>1?-11:11),ice,1.6)
 }
 button('radar',t('preview')+' / '+t('focus'),x,y,w,h,()=>{previewFocus=!previewFocus},previewFocus)
}
function detail(x,y,w,h){
 let m=mobile,top=m?46:76,sz=m?15:21,a=HUES[maid],lw=w*(m?.6:.564);
 frame(x,y,w,h,ice,vert(y,h,'#312641','#162742','#17233f'),16);
 txt('No. '+pad(maid+1),x+(m?14:23),y+top*.55,sz+2,ice,'left',w*.117,900,true);
 gloss(NAMES[maid].toUpperCase(),x+w*.165,y+top*.5+2,m?28:47,w*.35,a,'left',true,INK[maid]);
 if(maid!==1&&lang===0)txt(['モモ','クロハ','ユズ','アオイ','リナ'][maid],x+w*.53,y+top*.55,sz-3,a,'center',w*.098);
 let rx=x+w*.62,rw=w*.345;
 box(rx,y+top*.28,rw,top*.48,7,'#543849',gold,1.6);
 txt(t('role',maid).toUpperCase(),rx+rw/2,y+top*.53,m?12:17,'#fff4cc','center',rw-12);
 line(x+16,y+top,x+w-16,y+top,'#6fcfe5',1.5);
 let p=m?14:23;
 stats(maid,x+p,y+top+(m?22:31),lw-p*1.65,m?24:34,sz);
 let gy=y+top+(m?91:127),gw=lw-p*1.5,gh=h-top-(m?104:149);
 let by=gy+gh*.56;
 box(x+p,gy,gw,gh,9,'#0d1b34','#5583a0',1.5);
 line(x+p+6,by,x+p+gw-6,by,'#395975',1.5);
 sprite('gun'+maid,x+p+gw*.15,gy+gh*.28,gw*.228,null,.31);
 sprite('bomb',x+p+gw*.15,by+gh*.22,gw*(m?.14:.136));
 for(let j=0;j<2;j++){
  let xx=x+p+gw*.298, yy=j?by+gh*.22:gy+gh*.28;
  txt(t(j?'bomb':'weapon').toUpperCase(),xx,yy-(m?9:14),m?11:15,j?pink:ice,'left',gw*.63);
  txt(t(j?'special':'gun',maid),xx,yy+(m?8:12),m?14:20,white,'left',gw*.675,800)
 }
 radar(x+lw+p*.2,y+top+p,w-lw-p*1.2,h-top-2*p)
}
function difficultyPicker(x,y,w,h){
 frame(x,y,w,h,'#87bdd8','#172848',10);
 const labels=['easy','normal','hard'];
 for(let i=0;i<3;i++){
  let xx=x+6+(w-12)*i/3,ww=(w-12)/3,chosen=difficulty===i;
  if(chosen||hot('diff'+i))chamfer(xx,y+6,ww,h-12,8,chosen?'#ffc968':'#303c60',chosen?'#fff5bb':ice,1.5);
  txt(t(labels[i]).toUpperCase(),xx+ww/2,y+h/2+1,mobile?15:19,chosen?'#361d34':white,'center',ww-8,900,false,'',0,boldFont);
  button('diff'+i,t('difficulty')+' '+t(labels[i]),xx,y,ww,h,()=>{difficulty=i;save()},chosen)
 }
}
function drawSelect(){
 let key=[maid,W,H].join(':');
 if(key!==cacheKey){selectionCache=buffer(W,H,selectionBackground);cacheKey=key}
 c.drawImage(selectionCache,0,0,W,H);
 let tm=uiTime(),bob=4*Math.sin(tm*2);
 for(let i=0;i<20;i++){
  let x=24+(i*143.1)%(mobile?421:666),y=135+(i*39.7)%(mobile?260:451);
  star(x,y,(.8+Math.sin(tm*2+i)*.38)*(i%3?9:17),i%2?'#fff1b7':white)
 }
 const rise=settings.reduced?0:Math.max(0,1-selectionAge*4)**3*45;
 let cut=mobile?H-489:666;
 c.save();c.beginPath();c.rect(0,90,W,cut-60);c.clip();
 let art=pic['hero'+maid],aw=mobile?Math.min(419,(cut-94)*(maid===0?1.3:1.47)):maid===0?611:663;
 let ax=(mobile?230:364)-aw*.5-rise,ay=(mobile?114:123)+bob;
 glow('#140e29',17,6);
 c.drawImage(art,ax,ay,aw,aw*art.height/art.width);off();
 if(!mobile){
  sprite('pet0',85,452-bob,113,null,-.25);
  sprite('pet1',622,518+bob,141,null,.18);
  sprite('pet2',517,616-bob,81,null,.14);
  star(141,393,16,gold);star(671,413,20,gold);star(547,510,9,white)
 }else{
  sprite('pet0',49,cut-74+bob,75,null,-.23);
  sprite('pet1',402,cut-74-bob,88,null,.2)
 }
 c.restore();
 selectHeader();
 if(mobile){
  detail(13,cut,434,261);roster(14,cut+280,432,79,6);
  difficultyPicker(12,H-116,206,52);
  btn('play',t('start'),230,H-120,218,60,startRun,true,21);
  menuLinks(0,H-47,W,43)
 }else{
  detail(719,140,672,405);difficultyPicker(720,573,295,65);
  btn('play',t('start'),1040,569,350,74,startRun,true,32);
  roster(61,672,1318,119,13);
  menuLinks(768,797,640,42);
  rect(0,800,670,40,'#0b172e'); txt('JOLLY CHUBBY STUDIO',43,819,15,'#a3bfd4','left',223,800,true);
  txt('◆',277,818,12,pink);txt(t('high').toUpperCase()+'   '+points(settings.high[difficulty]),297,819,17,gold,'left',370,900,true)
 }
}
function menuLinks(x,y,w,h){
 ['help','watch','setting'].forEach((id,i)=>{
  let xx=x+i*w/3;
  if(i)line(xx,y+11,xx,y+h-11,'#637598');
  let s=mobile?15:17;
  txt(['?   ','★   ','◆   '][i]+t(id).toUpperCase(),xx+w/6,y+h/2+1,s,hot(id)?pink:'#ddf4ff','center',w/3-13,800);
  button(id,t(id),xx,y,w/3,h,()=>openPage(id))
 })
}
