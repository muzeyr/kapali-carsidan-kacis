// Silah, rol, görev ve ara sahne görüntüleri (qa/ içine). Kullanım: node tools/gercek-ozellik.mjs [ad...]
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5196,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(400000);p.on('pageerror',e=>console.log('HATA',e.stack));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,300))});
await p.goto('http://localhost:5196/gercek.html?test');await p.waitForFunction('window.gercek');
const on=(rol,sil,t)=>({rol,sil,t});
const SAHNE={
 'menu-bicakci':{rol:'bicakci',menu:1},'menu-itfaiyeci':{rol:'itfaiyeci',menu:1},'menu-doktor':{rol:'doktor',menu:1},
 'el-bicak':on('bicakci','bicak',9),'el-sopa':on('doktor','sopa',9),'el-balta':on('itfaiyeci','balta',9),'el-tabanca':on('bicakci','tabanca',9),
 'vur-kaldir':on('bicakci','bicak',.09),'vur-orta':on('doktor','sopa',.25),'vur-son':on('itfaiyeci','balta',.34),
 'yerde':{rol:'bicakci',yerde:1},'vurus':{rol:'bicakci',vurus:1},'sahne1':{rol:'bicakci',sahne:1.6},'sahne2':{rol:'bicakci',sahne:3.7},'sahne3':{rol:'bicakci',sahne:6.2},'grup':{rol:'itfaiyeci',sahne:99}};
const sec=process.argv.slice(2);for(const [ad,o] of Object.entries(SAHNE)){if(sec.length&&!sec.includes(ad))continue;
 if(o.menu&&!await p.evaluate(()=>gercek.durum()==='menu')){await p.reload();await p.waitForFunction('window.gercek')}
 await p.evaluate(o=>{const g=gercek;g.rolSec(o.rol);if(o.menu){g.tramvay(58);g.kare(.05);g.kare(.05);return}g.basla();document.getElementById('mesaj').hidden=true;
  if(o.sil){g.Z.forEach(q=>{if(q.z>-60)q.z-=40});g.yer(.5,30,0+Math.PI,.08);g.kusan(o.sil);g.yer(.5,30,Math.PI,.08);for(let i=0;i<10;i++)g.kare(.03);g.bakis(Math.PI-2.5);g.vurus(o.t);const e=g.cam;for(let i=0;i<2;i++)g.kare(0);}
  if(o.yerde){g.yer(-2.4,17.5,Math.PI,.15);for(let i=0;i<6;i++){g.adim(.03);g.kare(.03)}}
  if(o.vurus){g.yer(.6,60,Math.PI,.1);g.Z.slice(0,4).forEach((q,i)=>{q.x=.6+[0,-1.6,1.5,-.4][i];q.z=-(60+[1.35,2.6,3,4.5][i]);q.yon=q.hedef=0;q.kovala=5;q.uyku=false});for(let i=0;i<4;i++){g.adim(.02);g.kare(.02)}g.vur();for(let i=0;i<16;i++){g.adim(.02);g.kare(.001)}g.kare(.02)}
  if(o.sahne){g.sahneBasla();for(let i=0;i<Math.min(o.sahne,8)/.05;i++){g.adim(.05);if(i%3===0){for(const q of g.T)q.i.mik.update(.15)}}if(o.sahne>8){for(let i=0;i<20;i++)g.adim(.05)}for(let i=0;i<3;i++)g.kare(.03)}
 },o);await p.screenshot({path:`qa/o-${ad}.png`});console.log(ad)}
await b.close();await s.close();
