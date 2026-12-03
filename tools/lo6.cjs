// node tools/lo6.cjs <prefix> [mobile]  — loadout preview shots for each gun (non-test page; splash click first)
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const pre=process.argv[2];const mob=process.argv[3]==='mobile';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();
if(mob){await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mobile/15E148 Safari/604.1'.replace('like Mobile','like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile'));await p.setViewport({width:844,height:390,isMobile:true,hasTouch:true,deviceScaleFactor:2,isLandscape:true})}else await p.setViewport({width:1280,height:720});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});p.on('pageerror',e=>errs.push('PE '+e.message));
const base=process.env.BASE||'http://127.0.0.1:8140/index.html';
await p.goto(base+'?cb='+Date.now());await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(1500);
await p.evaluate("(()=>{const s=document.getElementById('splashGo');s&&s.click();return 1})()");await sleep(1500);
await p.evaluate("__game.openLoadout('menu');1");await sleep(3500);
const shot=async(n)=>{const f=`/workspace/flooded-line/notes/shots/${pre}-${n}.jpg`;await p.screenshot({path:f,type:'jpeg',quality:88});console.log('shot',f)};
const pick=async(sel,txt)=>{const r=await p.evaluate(`(()=>{const c=[...document.querySelectorAll('${sel} .card')].find(c=>c.textContent.includes(${JSON.stringify(txt)}));if(!c)return 'none';c.click();return 'ok'})()`);console.log('pick',txt,r);await sleep(3200)};
await shot('loadout-default');
for(const [sel,txt,n] of [['#loPrimary','CARBINE','carbine'],['#loPrimary','BOLT','rifle'],['#loPrimary','SHOTGUN','shotgun'],['#loSidearm','STEEL','p8'],['#loSidearm','9MM','pistol']]){await pick(sel,txt);await shot('loadout-'+n)}
console.log('errors',errs.length,errs.join(' | '));await b.close()})();
