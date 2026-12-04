// node tools/seq.cjs "url-query" steps.json  — steps: [{eval:"js", wait:ms, shot:"path.jpg"}]
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const fs=require('fs');
(async()=>{const [q,file]=process.argv.slice(2);const steps=JSON.parse(fs.readFileSync(file,'utf8'));
const W=+(process.env.W||1280),H=+(process.env.H||720);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();if(process.env.MOBILE){await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');await p.setViewport({width:W,height:H,isMobile:true,hasTouch:true,deviceScaleFactor:2,isLandscape:W>H});}else await p.setViewport({width:W,height:H});const logs=[];p.on('console',m=>{if(m.type()!=='log'||process.env.V)logs.push(m.type()+': '+m.text())});p.on('pageerror',e=>logs.push('ERR '+e.message));
await p.goto((process.env.BASE||'http://127.0.0.1:8140/index.html')+'?'+q);await p.waitForFunction("window.gameReady",{timeout:600000});await sleep(1500);
for(const s of steps){ if(s.eval){const r=await p.evaluate("(()=>eval("+JSON.stringify(s.eval)+"))()");if(r!==undefined&&r!==null)console.log('>',String(r).slice(0,+(process.env.MAXC||400)));} if(s.wait)await sleep(s.wait); if(s.shot){await p.screenshot({path:s.shot,type:'jpeg',quality:88});console.log('shot',s.shot);} }
console.log([...new Set(logs)].slice(0,30).join('\n'));await b.close();})();
