// Tek oyunu ayrıntılı izler: node tools/bot.mjs [tohum] [baslangic görevi]
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:+(process.env.P??5186),open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:480,height:270}});p.setDefaultTimeout(200000);p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));p.on('console',m=>m.type()==='error'&&console.log('CON',m.text()));
await p.goto('http://localhost:'+(process.env.P??5186)+'/?test'+(process.argv[5]?'&kahraman='+process.argv[5]:''));await p.waitForFunction('window.game');
const sure=+(process.argv[4]??900);await p.evaluate(([a,g])=>{game.start(a,true);if(g)game.gorev(g)},[+(process.argv[2]??1),+(process.argv[3]??0)]);let son='',olum=0;
for(let t=0;t<sure;t+=5){const q=await p.evaluate(()=>{game.advance(5,false);return game.state()});const k=q.gorev+'|'+q.mode;if(k!==son||t%60===0)console.log(`${q.time}s görev${q.gorev} x${q.x} z${q.z} kat${q.kat} can${q.lives} araba${q.arabada} ez${q.ezilen} öl${q.kills} hedef ${Math.round(q.hedef.x)},${Math.round(q.hedef.z)} silah${q.weapon}`);son=k;if(q.mode==='lose'&&olum++<12){await p.evaluate(()=>game.devam());continue}if(q.mode!=='play'){console.log('SON',q.mode,'ölüm',olum,'süre',q.time);break}}
await b.close();await s.close();
