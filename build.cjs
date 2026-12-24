// Run "node build.cjs" with Node 18+ to rebuild the portable arcade.
const fs=require('node:fs'),path=require('node:path');
const here=(...p)=>path.join(__dirname,...p);
const read=p=>fs.readFileSync(here(p),'utf8');
const modules=['copy','art','audio','boss','combat','select','hud','dialogs','app'];
const assets={},urls={};
function add(dir){
 if(!fs.existsSync(here('assets',dir)))return;
 for(let file of fs.readdirSync(here('assets',dir)).sort()){
  const ext=file.split('.').at(-1), type={webp:'image/webp',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4'}[ext];if(!type)continue;
  const key=dir?dir+file:file.split('.')[0];
  urls[key]='assets/'+dir+file;
  assets[key]='data:'+type+';base64,'+fs.readFileSync(here('assets',dir,file)).toString('base64');
 }
}
add('');add('audio/');
const code=modules.map(n=>read('src/'+n+'.js')).join('\n\n');
function render(manifest) {
 return read('shell.html').replace('/*GAME*/',()=>'"use strict";\n(()=>{\nconst ASSETS='+JSON.stringify(manifest)+';\n'+code+'\n})();');
}
const html=render(assets);
const external=render(urls);
fs.writeFileSync(here('index.html'),external);
fs.writeFileSync(process.argv[2]||here('Cafe-Barrage.html'),html);
console.log('Café Barrage',Object.keys(assets).length,'assets',Buffer.byteLength(html),'bytes');
