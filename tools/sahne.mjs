// Görev sahnelerinden görüntü: node tools/sahne.mjs (qa/g-*.png)
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5185,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(200000);p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
await p.goto('http://localhost:5185/?test');await p.waitForFunction('window.game');const sec=process.argv.slice(2);
const cek=async(n,f)=>{if(sec.length&&!sec.includes(n))return;await p.evaluate(f);await p.waitForTimeout(500);await p.screenshot({path:`qa/g-${n}.png`});const q=await p.evaluate(()=>game.state());console.log(n,q.calls,q.tris,'kat',q.kat)};
await p.screenshot({path:'qa/g-menu.png'});
await cek('otel',()=>{game.start(3,false);game.gorev(4);game.goto(1.4,28.2,-Math.PI/2);for(let i=0;i<40;i++)game.advance(.1)});
await cek('kat',()=>{game.start(3,false);game.gorev(4);game.goto(1.4,28.2,-Math.PI/2);game.advance(.3);game.kat(0);for(let i=0;i<20;i++)game.advance(.1)});
await cek('merdiven',()=>{game.start(3,false);game.gorev(4);game.goto(1.4,28.2,-Math.PI/2);game.advance(.3);game.kat(1);game.bagla(-142,103,-.5);for(let i=0;i<10;i++)game.advance(.05)});
await cek('araba',()=>{game.start(3,true);game.gorev(6);game.bin(0);for(let i=0;i<60;i++)game.advance(.1)});
await cek('araba2',()=>{for(let i=0;i<50;i++)game.advance(.1)});
await cek('jen',()=>{game.start(3,true);game.gorev(7);game.goto(35,25.7,0);for(let i=0;i<90;i++)game.advance(.1)});
await cek('kasap',()=>{game.start(3,false);game.gorev(10);game.goto(53.8,10.6,0);for(let i=0;i<14;i++)game.advance(.1)});
await cek('yan',()=>{game.start(3,false);game.gorev(8);game.goto(38.5,59.4,.5);for(let i=0;i<15;i++)game.advance(.1)});
await cek('son',()=>{game.start(3,false);game.gorev(11);game.goto(54,17,0);game.son();for(let i=0;i<34;i++)game.advance(.1)});
await b.close();await s.close();
