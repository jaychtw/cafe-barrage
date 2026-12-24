const PILOTS=[
  [77,115,35,84,62,5],[79,119,35,88,66,3],[77,112,29,83,63,5],[98,112,35,81,65,8],[95,114,41,82,74,7]
].map(([w,h,anchorX,anchorY,muzzleX,muzzleY])=>({w,h,anchorX,anchorY,muzzleX,muzzleY}));
const pic={}, TAU=Math.PI*2, PI=Math.PI, white='#fff9fc',ice='#9beeff',pink='#ff91cc',gold='#ffdc87',navy='#131530';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), pad=n=>('0'+n).slice(-2), points=n=>Math.floor(n).toLocaleString('en-US',{minimumIntegerDigits:8});
const faceXY=[[.277,.181],[.293,.169],[.295,.174],[.299,.172],[.285,.175]];
function drawSprite(ctx,id,x,y,w,h) {
 const im=pic[id]; if(!im)return;
 h=h||w*im.height/im.width;
 ctx.drawImage(im,x-w/2,y-h/2,w,h)
}
function sprite(id,x,y,w,h,a=0){
 if(!a)return drawSprite(c,id,x,y,w,h);
 c.save();c.translate(x,y);c.rotate(a);drawSprite(c,id,0,0,w,h);c.restore()
}
function buffer(w,h,fun,scale=1){
 let cache=document.createElement('canvas'); cache.width=Math.round(w*scale); cache.height=Math.round(h*scale);
 let old=c;c=cache.getContext('2d');c.scale(scale,scale);fun();c=old;return cache
}
function ramp(x,y,xx,yy,...colors){
 let g=c.createLinearGradient(x,y,xx,yy);
 colors.forEach((col,i)=>Array.isArray(col)?g.addColorStop(...col):g.addColorStop(i/(colors.length-1),col));return g
}
function vert(y,h,...cols){return ramp(0,y,0,y+h,...cols)}
function glow(color,n=10,y=0){c.shadowColor=color;c.shadowBlur=n;c.shadowOffsetY=y}
function off(){c.shadowBlur=0;c.shadowColor='transparent';c.shadowOffsetY=0}
function finish(fill,line,bw=1){if(fill){c.fillStyle=fill;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=bw;c.stroke()}}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function box(x,y,w,h,r,fill,line,bw){c.beginPath();c.roundRect(x,y,w,h,r);finish(fill,line,bw)}
function disk(x,y,r,fill,line,bw){c.beginPath();c.arc(x,y,r,0,TAU);finish(fill,line,bw)}
function poly(coords,fill,line,bw,closed=true){c.beginPath();c.moveTo(...coords[0]);for(let i=1;i<coords.length;i++)c.lineTo(...coords[i]);if(closed)c.closePath();finish(fill,line,bw)}
function line(x,y,u,v,col,w=1){poly([[x,y],[u,v]],null,col,w,false)}
function chamfer(x,y,w,h,d,fill,edge,bw=1){
 poly([[x+d,y],[x+w-d,y],[x+w,y+d],[x+w,y+h-d],[x+w-d,y+h],[x+d,y+h],[x,y+h-d],[x,y+d]],fill,edge,bw)
}
function slant(x,y,w,h,s,fill,edge,bw){poly([[x+s,y],[x+w+s,y],[x+w-s,y+h],[x-s,y+h]],fill,edge,bw)}
function star(x,y,r,col=white,n=4){
 let p=[];for(let i=0;i<2*n;i++){let a=PI*i/n-PI/2,k=i%2?r*(n==4?.28:.51):r;p.push([x+Math.cos(a)*k*(n==4?.79:1),y+Math.sin(a)*k])}
 poly(p,col)
}
const mainFont='"Helvetica Neue",Arial,"Hiragino Sans","Microsoft JhengHei","Microsoft YaHei",sans-serif';
const boldFont='"Arial Black","Avenir Next","Helvetica Neue",Arial,"Hiragino Sans",sans-serif';
function txt(str,x,y,size,col=white,align='center',mw=1800,weight=800,sloped=false,outline='',sw=2,family=mainFont){
 if(!str&&str!==0)return;
 c.save();c.translate(x,y);if(sloped)c.transform(1,0,-.155,1,0,0);
 let han=/[\u3000-\u9fff]/.test(str);
 if(han){let cn=lang===3||str==='简',jp=lang===2&&str!=='繁'&&str!=='简';
 family=(jp?'"Hiragino Sans","Yu Gothic","Noto Sans JP"':cn?'"PingFang SC","IBM Plex Sans SC","Microsoft YaHei","Hiragino Sans GB","Noto Sans SC"':'"PingFang TC","IBM Plex Sans TC","Microsoft JhengHei","Noto Sans TC","Hiragino Sans GB"')+','+family}
 c.font=weight+' '+size+'px '+family; c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
 if(outline){c.lineWidth=sw;c.strokeStyle=outline;c.strokeText(str,0,0,mw)}
 c.fillStyle=col;c.fillText(str,0,0,mw);c.restore()
}
function gloss(str,x,y,size,max,accent=pink,align='center',tilt=true,edge='#701644'){
 c.save();c.translate(x,y);if(tilt)c.transform(1,0,-.14,1,0,0);
 const draw=(dy,color,border,sw)=>txt(str,0,dy,size,color,align,max,900,false,border,sw,boldFont);
 glow(accent,11);draw(size*.07,edge,'#090f27',size*.22);off();
 draw(size*.05,edge,accent,size*.13);draw(0,white,edge,size*.102);
 draw(0,vert(-size*.4,size*.88,'#fffaff','#fff8ff',[.5,accent],'#fffcff'),null,0);c.restore()
}
function block(str,x,y,w,sz,lh,col=white,align='center',maxLines=8){
 c.save();c.font='bold '+sz+'px '+mainFont;
 let words=lang===0?str.split(/(\s+)/):Array.from(str);
 let out=[],row='';
 for(let word of words){
  if(row&&c.measureText(row+word).width>w&&!/^[。？！、，]/.test(word)){out.push(row.trim());row=word.trim()}else row+=word
 }
 if(row)out.push(row.trim());
 if(out.length>maxLines&&sz>10){c.restore();return block(str,x,y,w,sz-1,lh,col,align,maxLines)}
 out.forEach((r,i)=>txt(r,x,y+(i-(out.length-1)/2)*lh,sz,col,align,w,700));c.restore();
}
function lace(x,y,w,r=12,color='#ffe9fbad',flip=false){
 c.save();c.translate(x,y);if(flip)c.scale(1,-1);
 line(0,0,w,0,color,2);line(0,3,w,3,color,1);
 for(let i=r;i<=w;i+=2*r){
  c.beginPath();c.arc(i,0,r,0,PI);c.arc(i,0,r*.74,PI,0,true);c.strokeStyle=color;c.lineWidth=1;c.stroke();
  for(let j=0;j<7;j++){let a=(.12+j*.127)*PI;disk(i+Math.cos(a)*r*.91,Math.sin(a)*r*.91,1.3,color)}
  disk(i,r*.5,1.8,color);disk(i+r,3,r*.25,color);
 }c.restore()
}
function pips(x,y,w,h,num,col){
 const m=w/5;
 for(let i=0;i<5;i++){
  let on=i<num,bx=x+i*m+2;
  slant(bx,y,m-6,h,h*.18,'#0c132e',on?white:'#5984a2',1.6);
  if(on)slant(bx+2,y+2,m-10,h-4,(h-4)*.18,vert(y,h,white,col,col,'#ffdfee'))
 }
}
function bar(x,y,w,h,ratio,col){
 box(x,y,w,h,h/2,'#0a1028','#7a9bb2',1.5);
 const len=(w-5)*clamp(ratio,0,1);
 if(len>2){box(x+2.5,y+2.5,len,h-5,Math.min(len/2,(h-5)/2),vert(y,h,'#fff',col,col,'#704d8e'))}
}
function grid(x,y,w,h,gap=26,color='#74ddeb22'){
 for(let i=x;i<x+w;i+=gap)line(i,y,i,y+h,color);
 for(let i=y;i<y+h;i+=gap)line(x,i,x+w,i,color)
}
function frame(x,y,w,h,col=ice,inner='#152443',d=15){
 c.save();c.lineJoin='round';chamfer(x,y+5,w,h,d,'#0b0d26','#0b0d26',6);
 glow(col+'88',11);chamfer(x,y,w,h,d,inner,col,3);off();
 chamfer(x+5,y+5,w-10,h-10,d-3,null,col+'5f',1.5);
 for(let k=0;k<2;k++){let bx=k?x+w-26:x+20;line(bx,y+3,bx+6,y+3,white,2);line(bx,y+h-3,bx+6,y+h-3,white,2)}
 c.restore()
}
function portrait(i,x,y,w,h,zoom=1,dx=0,dy=0){
 let m=pic['hero'+i],z=w*zoom,ih=z*m.height/m.width;
 c.drawImage(m,x+w*.5-z*faceXY[i][0]+dx,y+h*.45-ih*faceXY[i][1]+dy,z,ih)
}
function deco(x,y,w,h,col){
 const grad=ramp(x,y+h,x+w*.9,y,'#151933',col,'#202044');
 rect(x,y,w,h,grad);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 for(let i=0;i<31;i++){let q=Math.sin(i*3542)*.48+.5,k=Math.sin(i*231+3)*.48+.5;
 star(x+w*q,y+h*k,(i%4+2)*1.9,'#fffdfa93')}
 c.restore()
}
let scrollArt=[],clouds=[];
function prepareArt(){
 for(let i=0;i<5;i++){
  const im=pic['bg'+i],h=Math.round(540*im.height/im.width),seam=92;
  scrollArt[i]=buffer(540,h-seam,()=>{
   c.drawImage(im,0,-seam,540,h);
   c.globalCompositeOperation='destination-out';
   rect(0,h-seam*2,540,seam,vert(h-seam*2,seam,'#fff0','#fff'));
   c.globalCompositeOperation='destination-over';c.drawImage(im,0,h-seam*2,540,h)
  })
 }
 for(let j=0;j<3;j++)clouds.push(buffer(340,156,()=>{
  for(let i=0;i<42;i++){
   let a=i*.91+j, x=170+102*Math.sin(a)*Math.cos(i*.17), y=80+30*Math.sin(i*.73), r=28+17*Math.cos(i*.92);
   let g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'#fffaff93');g.addColorStop(.61,'#f6fbff4a');g.addColorStop(1,'#fff0');disk(x,y,r,g)
  }
 }))
}
function drawBackground(ctx,i,seconds){
 let img=scrollArt[i],h=img.height,tm=settings.reduced?seconds*.24:seconds;
 let speed=[105,115,102,145,68][i],pos=tm*speed%h;
 ctx.drawImage(img,0,Math.round(pos)-h);ctx.drawImage(img,0,Math.round(pos));if(pos+h<881)ctx.drawImage(img,0,Math.round(pos)+h);
 ctx.save();
 if(i<3){
  ctx.globalAlpha=.65;
  for(let j=0;j<7;j++){
   let cx=(j%2===0?-189:338)+70*Math.sin(j+tm*.24),cy=(j*185+tm*(j%2?149:210))%1280-185;
   ctx.drawImage(clouds[j%3],cx,cy)
  }
 }
 ctx.globalAlpha=1;ctx.fillStyle=settings.contrast?'#10142fd1':['#1f214578','#1a173272','#33214889','#16173c65','#17183c77'][i];
 ctx.fillRect(0,0,540,880);
 let dark=ctx.createLinearGradient(0,0,540,0);dark.addColorStop(0,'#1117365c');dark.addColorStop(.18,'#26204100');dark.addColorStop(.82,'#26204100');dark.addColorStop(1,'#1117365c');
 ctx.fillStyle=dark;ctx.fillRect(0,0,540,880);ctx.restore()
}
