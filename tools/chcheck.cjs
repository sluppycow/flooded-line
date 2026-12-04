// node tools/chcheck.cjs <chapter> [mobile] — walk the chapter route, screenshot sections, count console/page errors. BASE env for live.
const puppeteer=require('/tmp/pw/node_modules/puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const ch=+(process.argv[2]||2);const mob=process.argv[3]==='mobile';const tag=process.env.TAG||'a';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage();if(mob){await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');await p.setViewport({width:844,height:390,deviceScaleFactor:2,isMobile:true,hasTouch:true});}else await p.setViewport({width:1280,height:720});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto((process.env.BASE||'http://127.0.0.1:8140/index.html')+'?test=1&ch='+ch+'&cb='+Date.now());await p.waitForFunction('window.gameReady',{timeout:600000});await sleep(3000);
const ev=async(s)=>p.evaluate("(()=>{"+s+"})()");const pre=(mob?'m':'d')+'ch'+ch+tag;
const pts=JSON.parse(process.env.PTS||'[[-3,0,"office"],[18,0.6,"hall"],[41,0.6,"pit"],[66,0.6,"hallend"],[84,0,"yard"],[104,0,"trough"],[128,0,"yard2"],[176,0,"luis"],[194,0,"exit"]]');
for(const [x,y,n] of pts){await ev(`const P=__game.P;P.place(${x},${y});__game.snapCam=true;P.lightOn=true;`);await sleep(2500);const f=`notes/shots/${pre}_${n}.jpg`;await p.screenshot({path:f,type:'jpeg',quality:86});
 console.log(n,await ev("const P=__game.P;return JSON.stringify({x:+P.x.toFixed(1),y:+P.y.toFixed(2),hp:P.hp,obj:document.getElementById('objective').textContent.slice(0,70),surv:document.getElementById('survN').textContent+'/'+document.getElementById('survT').textContent})"),'shot',f);}
console.log('ERRORS',errs.length,errs.slice(0,5).join(' | '));await b.close();})();
