// node tools/custom.cjs jobs.json outdir  — jobs: [{name, look:{...}, views:[[dx,dy,dz,tx,ty,fov]...]}]
// Redresses the live player through the real `char` store (same path as the menu) and photographs each view.
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const fs=require('fs');
(async()=>{const [jf,out]=process.argv.slice(2);const jobs=JSON.parse(fs.readFileSync(jf,'utf8'));fs.mkdirSync(out,{recursive:true});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.setViewport({width:+(process.env.W||640),height:+(process.env.H||480)});const logs=[];p.on('console',m=>{if(m.type()!=='log')logs.push(m.type()+': '+m.text())});p.on('pageerror',e=>logs.push('ERR '+e.message));
await p.goto('http://127.0.0.1:8140/index.html?'+(process.env.Q||'test=1&studio=1&wep=side&x=20'));await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(1500);
await p.evaluate(`(async()=>{const S=await import('/src/save.js');window.__char=S.char;for(const id of ['hud','cross','radio'])document.getElementById(id)?.classList.add('hidden');__game.forceAim=0.0001;})()`);
for(const j of jobs){if(j.pre)await p.evaluate(j.pre);await p.evaluate(`(()=>{Object.assign(window.__char,${JSON.stringify(j.look)});__game.P.redress();})()`);await sleep(+(process.env.WAIT||900));
 for(let i=0;i<j.views.length;i++){const v=j.views[i];await p.evaluate(`__game.photoCam=${JSON.stringify(v)};null`);await sleep(350);await p.screenshot({path:`${out}/${j.name}__${i}.jpg`,type:'jpeg',quality:86});}
 console.log('done',j.name);}
console.log([...new Set(logs)].slice(0,20).join('\n'));await b.close();})();
