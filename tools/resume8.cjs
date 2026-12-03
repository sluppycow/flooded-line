// node tools/resume8.cjs [mobile] — a mid-game page reload must never show the loading screen and must resume play
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const mob=process.argv[2]==='mobile';const BASE=process.env.BASE||'http://127.0.0.1:8140';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();if(mob){await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mobile/15E148 Safari/604.1');await p.setViewport({width:844,height:390,isMobile:true,hasTouch:true,deviceScaleFactor:1});}else await p.setViewport({width:1280,height:720});
const errs=[];p.on('pageerror',e=>errs.push('ERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(BASE+'/index.html?test=1&x=101');await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(2000);
await p.evaluate("__game.save();__game.beginPlay();1");const st1=await p.evaluate("sessionStorage.getItem('hp.live')+' '+(localStorage.getItem('fl.save.v1')?'save':'nosave')");console.log('before reload',st1);
await p.goto(BASE+'/index.html');
// sample the boot overlay visibility as early as possible
let seen=[];for(let i=0;i<40;i++){const v=await p.evaluate("(()=>{const b=document.getElementById('boot');return b?(getComputedStyle(b).display+'|'+b.classList.contains('hidden')):'none'})()").catch(()=>'nav');seen.push(v);await sleep(500);if(await p.evaluate("!!window.gameReady").catch(()=>false))break;}
await sleep(3000);console.log('boot samples',[...new Set(seen)].join(' ; '));
console.log('state',await p.evaluate("__game.state+' x='+__game.P.x.toFixed(1)"),'bootVisible',await p.evaluate("getComputedStyle(document.getElementById('boot')).display"));
console.log('ERRORS',[...new Set(errs)].filter(e=>!/AudioContext/.test(e)).join('|')||0);await b.close();})();
