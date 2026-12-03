const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');
(async()=>{const base=process.argv[2]||'https://sluppycow.github.io/flooded-line/';const mob=!!process.env.MOBILE;
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=document-user-activation-required']});const p=await b.newPage();
if(mob){await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');await p.setViewport({width:844,height:390,isMobile:true,hasTouch:true})}
const bad=[];p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});p.on('console',m=>{if(m.type()!=='log')console.log(m.type(),m.text().slice(0,200))});
await p.goto(base+'?cb='+Date.now());await p.waitForFunction('window.gameReady',{timeout:600000});
console.log('before gesture', await p.evaluate("import('./src/audio.js').then(M=>{window._A=M;return M.AU.ctx?M.AU.ctx.state:'noctx'})"));
await new Promise(r=>setTimeout(r,500));console.log('before2', await p.evaluate("window._A.AU.ctx?window._A.AU.ctx.state:'noctx'"));
if(mob){await p.tap('#splashGo')}else await p.click('#splashGo');
await new Promise(r=>setTimeout(r,12000));
console.log('after', await p.evaluate("JSON.stringify({state:_A.AU.ctx&&_A.AU.ctx.state,ready:_A.AU.ready,bufs:Object.keys(_A.BUF).length,master:_A.AU.master&&_A.AU.master.gain.value,sfx:_A.AU.sfx&&_A.AU.sfx.gain.value,rate:_A.AU.ctx&&_A.AU.ctx.sampleRate})"));
console.log('bad responses',bad.length,bad.slice(0,10).join(' | '));await b.close();})();
