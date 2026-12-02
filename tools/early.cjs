// node tools/early.cjs  -> early preview screenshots
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.setViewport({width:1280,height:720});const logs=[];p.on('console',m=>{if(m.type()!=='log')logs.push(m.type()+': '+m.text())});p.on('pageerror',e=>logs.push('ERR '+e.message));
const shots=(process.argv[2]||'60:-0.2:early-1,85:0.3:early-2,12:0:early-3').split(',');
for(const s of shots){const [x,aim,name]=s.split(':');await p.goto(`http://127.0.0.1:8140/index.html?test=play&x=${x}&aim=${aim}`);await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(+(process.env.WAIT||4000));
await p.screenshot({path:`notes/shots/${name}.jpg`,type:'jpeg',quality:85});console.log('shot',name, await p.evaluate('JSON.stringify({x:__game.P.x,y:__game.P.y,d:__game.P.depth,fps:__game.frames/__game.t})'));}
console.log(logs.slice(0,30).join('\n'));await b.close();})();
