// Gerçekçi caddeyi çizim yapmadan oynar: kaçan, düz koşan ve duran oyuncu. Kullanım: node tools/gercek-deneme.mjs
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5197,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true});p.setDefaultTimeout(400000);p.on('pageerror',e=>console.log('HATA',e.stack));
await p.goto('http://localhost:5197/gercek.html?test');await p.waitForFunction('window.gercek');
console.log(await p.evaluate(()=>{const g=window.gercek,out=[];for(const tip of ['kacan','duz','duran'])for(let n=0;n<3;n++){g.basla();for(let i=0;i<n*40;i++)g.Z.forEach(q=>q.r());let t=0;while(document.getElementById('perde').hidden&&t<240){const [x,z]=g.konum();g.tus.clear();if(tip!=='duran'){g.tus.add('KeyW');let kay=0,yak=99;for(const q of g.Z){const dz=z-q.z,dx=q.x-x;if(dz>-1&&dz<9){const d=Math.hypot(dx,dz);yak=Math.min(yak,d);kay-=(dx>=0?1:-1)*Math.max(0,3-Math.abs(dx))/(.5+d)}}kay+=-(x+.5)*.06;if(tip==='kacan'){if(kay>.12)g.tus.add('KeyD');if(kay<-.12)g.tus.add('KeyA');if(yak<6)g.tus.add('ShiftLeft')}else g.tus.add('ShiftLeft')}g.adim(1/60);t+=1/60}out.push(tip+': '+document.getElementById('baslik').textContent+' | '+document.getElementById('alt').textContent)}return out.join('\n')}));
await p.evaluate(()=>{gercek.tus.clear();gercek.basla();gercek.yer(-3,60);for(let i=0;i<10;i++)gercek.adim(.02);gercek.kare(.02);gercek.kare(.02)});await p.screenshot({path:'qa/g-telefon.png'});
await b.close();await s.close();
