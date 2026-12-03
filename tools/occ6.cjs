// node tools/occ6.cjs <prefix> [mobile] — laser dot walking behind a foreground pillar (x=58.5): visible, hidden, visible again
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const pre=process.argv[2];const mob=process.argv[3]==='mobile';const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();if(mob){await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');await p.setViewport({width:844,height:390,isMobile:true,hasTouch:true,deviceScaleFactor:2,isLandscape:true})}else await p.setViewport({width:1280,height:720});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto((process.env.BASE||'http://127.0.0.1:8140/index.html')+'?test=1&wep=prim&pri='+(process.env.GUN||'carbine')+'&sid=p8&x=54.4&cb='+Date.now());await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(2000);
const ev=(s)=>p.evaluate("(()=>{"+s+"})()");
await ev("const P=__game.P;P.hp=999;P.cur='prim';P.showGun();P.place(54.4,1);__game.snapCam=true;document.getElementById('hud').classList.add('hidden');__game.photoCam=[3.6,0.9,6.0,4.1,0.7,"+(mob?46:42)+",0];return 1");await sleep(2500);
for(const [tx,n] of [[57.0,'visible'],[58.5,'behind-pillar'],[60.2,'past-pillar']]){let hx=0;for(let i=0;i<25;i++){hx=await ev("const P=__game.P;const m=P.muzzle;__game.forceAim=Math.atan2(0.03-m.y,("+tx+"-m.x));return P.laser.hit?P.laser.hit.x:0");await sleep(500);if(Math.abs(hx-tx)<0.12&&i>2)break}
 await sleep(900);const f=`/workspace/flooded-line/notes/shots/${pre}-dot-${n}.jpg`;await p.screenshot({path:f,type:'jpeg',quality:88});console.log('shot',f,'hit x',hx.toFixed?hx.toFixed(2):hx)}
console.log('errors',errs.length,errs.join('|'));await b.close()})();
