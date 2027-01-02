// Vuruş, devrilme ve zıplamayı kare kare çeker (qa/d-*.png). Kullanım: node tools/gercek-dovus.mjs
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5186,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:520,height:460}});p.setDefaultTimeout(900000);p.on('pageerror',e=>console.log('HATA',e.stack));await p.goto('http://localhost:5186/gercek.html?test');await p.waitForFunction('window.gercek');await p.addStyleTag({content:'#hud,#ust,#mini,#mesaj,#kombo{display:none!important}'});
const cek=async(ad,d=0)=>{await p.evaluate(d=>{const g=gercek,[x,z]=g.konum(),k=g.kam;k.position.set(x+.9,1.35,z-4.1);k.lookAt(x+.9+d,.95,z);k.updateMatrixWorld();g.r.info.reset();g.bes.render(.016)},d);return p.screenshot({path:`qa/d-${ad}.png`})};
for(const [sil,zi] of [['sopa',2],['balta',5],['bicak',8],['tabanca',1]]){await p.evaluate(([sil,zi])=>{const g=gercek;g.rolSec('itfaiyeci');g.basla();g.kusan(sil);g.Z.forEach(q=>{q.uyku=true;q.i.kok.visible=false});g.yer(236,62,Math.PI*.5,.12);const q=g.Z[zi],u=sil==='tabanca'?2.6:1.5;q.uyku=false;q.i.kok.visible=true;q.x=236+u;q.z=-62;q.yon=q.hedef=-Math.PI/2;q.kovala=5;q.vurus=3;for(let i=0;i<4;i++)g.adim(1/60);g.yer(236,62,Math.PI*.5,.12);g.vur();g.kare(1/60)},[sil,zi]);
 for(let f=0;f<6;f++){await p.evaluate(n=>{for(let i=0;i<n;i++){gercek.adim(1/60);if(i>n-3)gercek.kare(1/60);else gercek.Z}},[8,8,8,10,20,50][f]);await cek(`${sil}${f}`)}}
await p.evaluate(()=>{const g=gercek;g.rolSec('bicakci');g.basla();g.Z.forEach(q=>{q.uyku=true;q.i.kok.visible=false});g.yer(236,62,Math.PI*.5,.1);for(let i=0;i<20;i++){g.tus.add('KeyW');g.tus.add('ShiftLeft');g.adim(1/60);g.kare(1/60)}g.bakis(Math.PI*.5+2.4);g.tus.clear();g.zipla()});
for(let f=0;f<6;f++){await p.evaluate(()=>{for(let i=0;i<8;i++){gercek.adim(1/60);gercek.kare(1/60)}});await cek('zipla'+f)}
await b.close();await s.close();
