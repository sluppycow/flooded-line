// node tools/parity.cjs outprefix  — saved non-default character -> (a) customize preview, (b) in-game player, same close camera
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const out=process.argv[2];const CH={mask:'m50',filter:'yellow',jacket:'parka',head:'cap',gloves:'none',skin:4};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const logs=[];
for(const mode of ['char','game']){const p=await b.newPage();await p.setViewport({width:640,height:480});p.on('console',m=>{if(m.type()==='error')logs.push(m.text())});p.on('pageerror',e=>logs.push('ERR '+e.message));
 await p.evaluateOnNewDocument(`localStorage.setItem('fl.char.v1',${JSON.stringify(JSON.stringify(CH))});`);
 await p.goto('http://127.0.0.1:8140/index.html?'+(mode==='game'?'test=1&studio=1&wep=side&x=20':''));await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(1500);
 if(mode==='char'){await p.evaluate("document.getElementById('splashGo').click()");await sleep(2000);await p.evaluate("document.getElementById('mChar').click()");await sleep(2500);
  await p.evaluate("(()=>{__game.charSpin=0;__game.photoCam=[0,0,0,0,0,30];})()"); }
 // identical close camera on the player in both modes
 await p.evaluate("(()=>{for(const id of ['hud','cross','radio'])document.getElementById(id)?.classList.add('hidden');document.getElementById('character')?.classList.add('hidden');__game.forceAim=0.0001;__game.photoCam=[0.95,1.55,0.7,0,1.45,30];})()");
 await sleep(1500);await p.screenshot({path:`${out}_${mode}.jpg`,type:'jpeg',quality:88});
 console.log(mode,'char in store:',await p.evaluate("localStorage.getItem('fl.char.v1')"));await p.close();}
console.log('errors:',logs.length?logs.join('\n'):'none');await b.close();})();
