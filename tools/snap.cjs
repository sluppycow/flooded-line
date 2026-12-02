// node tools/snap.cjs url out.png [w h] [waitExpr] [timeoutMs]
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');
(async()=>{const [url,out,w=800,h=600,wait='window.done',to=90000]=process.argv.slice(2);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.setViewport({width:+w,height:+h});const logs=[];p.on('console',m=>{logs.push(m.type()+': '+m.text());if(process.env.V)console.log(m.text())});p.on('pageerror',e=>logs.push('ERR '+e.message));p.on('requestfailed',r=>logs.push('REQFAIL '+r.url()));
const t0=Date.now();await p.goto(url);await p.waitForFunction(wait,{timeout:+to,polling:500}).catch(e=>logs.push('timeout'));console.log('t',(Date.now()-t0)/1000);await new Promise(r=>setTimeout(r,300));
console.log(logs.join('\n'));await p.screenshot({path:out});console.log(JSON.stringify(await p.evaluate('window.info||null')));await b.close();})();
