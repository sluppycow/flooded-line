const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
p.on('console',m=>{if(m.type()!=='log')console.log(m.type(),m.text().slice(0,600))});p.on('pageerror',e=>console.log('ERR',e.message,e.stack&&e.stack.slice(0,800)));
await p.goto('http://127.0.0.1:8140/index.html?'+(process.argv[2]||''));await new Promise(r=>setTimeout(r,+(process.argv[3]||25000)));console.log('ready',await p.evaluate('!!window.gameReady'), await p.evaluate("document.getElementById('err')?.textContent||''"));await b.close();})();
