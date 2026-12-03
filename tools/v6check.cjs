// node tools/v6check.cjs [mobile]  — functional check of v6 features against the local server
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const mob=process.argv[2]==='mobile';const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();if(mob){await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');await p.setViewport({width:844,height:390,isMobile:true,hasTouch:true,deviceScaleFactor:2,isLandscape:true})}else await p.setViewport({width:1280,height:720});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});p.on('pageerror',e=>errs.push('PE '+e.message));
const base=process.env.BASE||'http://127.0.0.1:8140/index.html';
await p.goto(base+'?test=1&x=-3&wep=prim&pri=carbine&sid=p8&cb='+Date.now());await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(2500);
const ev=async(s)=>p.evaluate("(()=>{"+s+"})()");
console.log('start',await ev("const P=__game.P;P.hp=999;return JSON.stringify({cur:P.cur,prim:P.guns.prim.id,mag:P.guns.prim.mag,semi:!!P.guns.prim.semi,name:document.getElementById('wName').textContent})"));
// full-auto burst via held fire
console.log('auto',await ev("const P=__game.P;P.cur='prim';P.showGun();P.cool=0;const m0=P.guns.prim.mag;window.__n=0;return m0"));
await p.evaluate("(()=>{const In=window.__In;})()");
// use the real input path: mouse down for ~0.5 s
await p.mouse.move(900,300);await sleep(300);await p.mouse.down();await sleep(3500);await p.mouse.up();
console.log('after auto hold, mag',await ev("return __game.P.guns.prim.mag"));
// toggle semi with V and hold again
await p.keyboard.press('KeyV');await sleep(600);
console.log('semi',await ev("return JSON.stringify({semi:__game.P.guns.prim.semi,name:document.getElementById('wName').textContent})"));
const m1=await ev("return __game.P.guns.prim.mag");await p.mouse.down();await sleep(3500);await p.mouse.up();
console.log('after semi hold, mag',m1,'->',await ev("return __game.P.guns.prim.mag"));
// reload
await p.keyboard.press('KeyR');await sleep(12000);
console.log('reloaded',await ev("const g=__game.P.guns.prim;return JSON.stringify({mag:g.mag,res:g.reserve,reloading:!!__game.P.reload})"));
// rifle reload + bolt cycle
console.log('rifle',await ev("__loadout.primary='rifle';__game.P.setLoadout();__game.P.cur='prim';__game.P.showGun();const g=__game.P.guns.prim;g.mag=2;__game.P.startReload();return 'started'"));await sleep(25000);
console.log('rifle after',await ev("const g=__game.P.guns.prim;return JSON.stringify({id:g.id,mag:g.mag,res:g.reserve,reloading:!!__game.P.reload})"));
// laser data
console.log('laser',await ev("const P=__game.P;P.cool=0;return JSON.stringify(P.laser.hit)"));
console.log('errors',errs.length,errs.join(' | '));await b.close()})();
