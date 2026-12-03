const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8140/tools/lab/bbox.html?f='+encodeURIComponent(process.argv[2]));await p.waitForFunction('window.done',{timeout:60000});console.log((await p.evaluate('window.info')).join('\n'));await b.close();})();
