// Yan görevleri otomatik oyuncuyla dener
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5184,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:480,height:270}});p.setDefaultTimeout(200000);p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
await p.goto('http://localhost:5184/?test');await p.waitForFunction('window.game');
const yer=[[38.4,57],[24,20.4],[39,48],[50,29]];
for(let i=0;i<4;i++){const q=await p.evaluate(([i,[c,r]])=>{game.start(5,true);game.gorev(8);game.goto(c,r,0);game.yanAl(i);const l=[];for(let t=0;t<300&&game.state().mode==='play';t+=2){game.can(4);game.advance(2,false);const s=game.state();if(s.yan<0){return ['TAMAM',s.time,'can',s.lives,'erzak',s.erzak,'silah',s.inv]}if(t%60===0)l.push([Math.round(s.x),Math.round(s.z),s.arabada,s.ezilen,Math.round(s.hedef.x),Math.round(s.hedef.z)].join())}return ['OLMADI',...l]},[i,yer[i]]);console.log(i,q.join(' '))}
await b.close();await s.close();
