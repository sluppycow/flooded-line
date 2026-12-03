// node tools/v7check.cjs [mobile] — v7: director (one monster per area), doors + mini game, floats. BASE env for live.
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const mob=process.argv[2]==='mobile';const tag=process.env.TAG||'a';const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();if(mob){await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');await p.setViewport({width:844,height:390,isMobile:true,hasTouch:true,deviceScaleFactor:2,isLandscape:true})}else await p.setViewport({width:1280,height:720});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});p.on('pageerror',e=>errs.push('PE '+e.message+' '+(e.stack||'').slice(0,300)));
const base=process.env.BASE||'http://127.0.0.1:8140/index.html';const pre=(mob?'m':'d')+tag;
await p.goto(base+'?test=1&x=94&cb='+Date.now());await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(3000);
const ev=async(s)=>p.evaluate("(()=>{"+s+"})()");const shot=async(n)=>{const f='notes/shots/v7_'+pre+'_'+n+'.jpg';await p.screenshot({path:f,type:'jpeg',quality:86});console.log('shot',f)};
const dirs="const g=__game;const a=g.enemies.filter(e=>!e.dirOff&&!e.dead).map(e=>e.type+'@'+e.x.toFixed(0)+(e.gone?'(gone)':''));const vis=g.enemies.filter(e=>!e.dead&&e.h.root.visible).map(e=>e.type+'@'+e.x.toFixed(0));return JSON.stringify({mode:g.dir&&g.dir.mode,px:g.P.x.toFixed(1),active:a,visible:vis})";
console.log('dry@94',await ev("__game.P.hp=999;"+dirs));
// door d2 at 97: walk up and use it
await ev("const P=__game.P;P.place(96.3,0);P.facing=1;");await sleep(1500);
console.log('prompt',await ev("return document.getElementById('prompt').textContent"));
await ev("const it=__L.interact.find(i=>i.id==='bdoor_d2');__game.interact(it)");await sleep(800);
await shot('door_mini');
console.log('mg',await ev("const m=__game.mg;return m&&JSON.stringify({type:m.type,zone:m.zone.toFixed(2),pos:m.pos.toFixed(2)})"));
// cheat-time the presses: put needle in zone then press via real key/tap
for(let i=0;i<3;i++){await ev("const m=__game.mg;if(m){m.pos=m.zone;m.dir=0;m.cool=0}");if(mob){const bb=await p.$eval('#mgBtn',e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.touchscreen.tap(bb[0],bb[1]);}else await p.keyboard.press('Space');await sleep(500);}
console.log('after pry',await ev("const d=__L.bdoors.find(d=>d.id==='d2');return JSON.stringify({state:d.state,wall:d.wall.on,mg:!!__game.mg,flags:__game.flags.doors})"));
await sleep(2500);await shot('door_open');
// barge door d3
await ev("const P=__game.P;P.place(152.3,0);");await sleep(1200);await ev("__game.interact(__L.interact.find(i=>i.id==='bdoor_d3'))");await sleep(600);await shot('door_barge');
for(let i=0;i<7;i++){await ev("if(__game.mg)__game.mg.cool=0");await p.keyboard.press('Space');await sleep(150);}
console.log('after barge',await ev("const d=__L.bdoors.find(d=>d.id==='d3');return JSON.stringify({state:d.state,mg:!!__game.mg})"));
await sleep(2000);await shot('door_broken');
// water zone: crawler only
await ev("const P=__game.P;P.place(70,3.2);");await sleep(2500);console.log('dry catwalk@70',await ev(dirs));
await ev("const P=__game.P;P.place(76,0.3);");await sleep(4000);console.log('water@76',await ev(dirs));await shot('water_area');
await ev("const P=__game.P;P.place(95,0);");await sleep(5000);console.log('left water@95',await ev(dirs));
// floats: stand next to a pallet in the 131-148 flood
await ev("const P=__game.P;const b=__L.bobs.find(b=>b.cx>133);P.place(b.cx-1.6,0.1);window.__bb=b;__game.snapCam=true;");await sleep(7000);
console.log('bob',await ev("const b=window.__bb;return JSON.stringify({cx:b.cx.toFixed(1),op:b.hm.opacity.toFixed(2)})"));await shot('pallet_hl');
// land on a pallet from above
await ev("const P=__game.P;const b=window.__bb;P.place(b.cx,b.base+1.2);P.vy=-6;P.grounded=false;");await sleep(2500);
console.log('landed',await ev("const P=__game.P,b=window.__bb;return JSON.stringify({y:P.y.toFixed(2),top:b.s.y0.toFixed(2),gr:P.grounded})"));
console.log('ERRORS',errs.length,errs.slice(0,8).join(' | '));await b.close()})();
