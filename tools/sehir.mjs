// Şehrin belli yerlerinden görüntü alır (qa/ içine). Kullanım: node tools/sehir.mjs
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5198,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(120000);p.on('pageerror',e=>console.log('ERR',e.stack));
const t0=Date.now();await p.goto('http://localhost:5198/?test');await p.waitForFunction('window.game');console.log('yükleme sn',(Date.now()-t0)/1000);
const yer=[['s-sur',30,19.6,.9,4],['s-kapi',33,20.6,-.05,4],['s-zafer',37,21.2,Math.PI/2+.3,4],['s-cumhuriyet',38.5,45,0,5],['s-tram3',39,56.5,.1,5],['s-altiparmak',53.7,17.6,0,7],['s-ipek',54,19.6,.45,7],['s-sakarya',48,17,0,7],['s-ataturk',1.6,42,0,3],['s-cemal',12,19.6,-Math.PI/2,4],['s-dede',12.2,50.6,-1.2,3],['s-ulucami',28,36.5,Math.PI/2,2]];
const sec=process.argv.slice(2);
for(const [n,c,r,y,g] of yer){if(sec.length&&!sec.includes(n))continue;await p.evaluate(([c,r,y,g])=>{game.start(3,false);game.goto(c,r,y);game.gorev(g);for(let i=0;i<4;i++)game.advance(.15)},[c,r,y,g]);await p.screenshot({path:`qa/${n}.png`});const q=await p.evaluate(()=>game.state());console.log(n,q.calls,q.tris,'ulaşım',q.dist,'zombi',q.inWall)}
await b.close();await s.close();
