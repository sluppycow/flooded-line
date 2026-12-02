// node tools/eval.cjs "url-query" "expr" [shot]
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const [q,expr,shot]=process.argv.slice(2);const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.setViewport({width:1280,height:720});const logs=[];p.on('console',m=>{if(m.type()!=='log')logs.push(m.type()+': '+m.text())});p.on('pageerror',e=>logs.push('ERR '+e.message));
await p.goto('http://127.0.0.1:8140/index.html?'+q);await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(+(process.env.WAIT||3000));
console.log(await p.evaluate(expr));if(shot)await p.screenshot({path:shot,type:'jpeg',quality:85});console.log(logs.slice(0,20).join('\n'));await b.close();})();
