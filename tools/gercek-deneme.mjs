// Gerçekçi caddeyi çizim yapmadan oynar: her rolle dövüşen oyuncu, hiç vurmadan koşan ve hiç kımıldamayan oyuncu. Kullanım: node tools/gercek-deneme.mjs
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5197,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true});p.setDefaultTimeout(900000);p.on('pageerror',e=>console.log('HATA',e.stack));
await p.goto('http://localhost:5197/gercek.html?test');await p.waitForFunction('window.gercek');
console.log(await p.evaluate(()=>{const g=window.gercek,out=[];
 for(const [tip,rol,tekrar] of [['dovusen','bicakci',3],['dovusen','itfaiyeci',3],['dovusen','doktor',3],['kosan','bicakci',2],['duran','doktor',2]])for(let n=0;n<tekrar;n++){
  g.rolSec(rol);g.basla();for(let i=0;i<n*40;i++)g.Z.forEach(q=>q.r());let t=0,sahne=0,iz=[],son=-1,secilen=[],takili=0,sx=0,sz=0;
  while(g.durum()!=='son'&&t<1100){if(g.durum()==='sahne')sahne+=1/60;if(g.gorev()!==son){son=g.gorev();iz.push(Math.round(t))}
   if(g.durum()==='secim'){secilen.push(g.sunulan()[n%3]);g.gucSec(Math.min(n%3,g.sunulan().length-1))}
   const [x,z]=g.konum(),h=g.yonlen();g.tus.clear();if(tip!=='duran'){
    let yak=null,d0=99;for(const q of g.Z){if(q.olu||q.uyku)continue;const d=Math.hypot(q.x-x,q.z-z);if(d<d0){d0=d;yak=q}}
    let hx=h?h[0]:x,hz=h?-h[1]:z+(d0<8?8:-4);if(tip==='dovusen'&&yak&&d0<([1,3,6,10].includes(g.gorev())?16:g.gorev()===8?6:3.4)&&g.dik.duzYol(x,z,yak.x,yak.z)){hx=yak.x;hz=yak.z}
    g.bakis(Math.atan2(hx-x,hz-z));if(tip==='kosan'||d0>7)g.tus.add('ShiftLeft');
    if(tip==='dovusen'&&d0<2.3&&t*60%4<1)g.vur();if(tip==='dovusen'&&d0<1.25)g.tus.add('KeyS');else if(Math.hypot(hx-x,hz-z)>.5)g.tus.add('KeyW');
    if(Math.round(t*60)%200<25&&d0>3)g.tus.add('KeyD');const k=Math.round(t*60);if(k%90===0){takili=Math.hypot(x-sx,z-sz)<.8?takili+1:0;sx=x;sz=z}if(takili&&d0>3){g.tus.add(takili%2?'KeyD':'KeyA');if(k%40===0)g.zipla()}}
   g.adim(1/60);t+=1/60}
  out.push(`${tip} ${rol}: ${document.getElementById('baslik').textContent} | ${Math.round(t)} sn | can ${g.can()} | zombi ${g.oldurulen()} | puan ${g.puan()} | güç ${secilen} | görev ${g.gorev()} başlangıçları ${iz} | ara sahne ${sahne.toFixed(1)} | konum ${g.konum().map(Math.round)}`)}
 g.rolSec('bicakci');g.basla();g.yer(-2,70);g.gorevGec();if(g.durum()==='secim')g.gucSec(0);g.yer(0,90);const q=g.Z.find(q=>!q.uyku&&!q.olu);for(let i=0;i<900&&g.durum()==='oyun';i++){q.x=g.konum()[0]+.3;q.z=g.konum()[1];g.adim(1/60)}const a=[g.durum(),g.gorev(),document.getElementById('alt').textContent,document.getElementById('basla').textContent];g.devam();out.push('kaybet ve devam: '+JSON.stringify([...a,g.durum(),g.gorev(),g.can(),g.konum()]));
 return out.join('\n')}));
await p.evaluate(()=>{gercek.tus.clear();gercek.rolSec('doktor');gercek.basla();gercek.yer(-3,60);for(let i=0;i<10;i++)gercek.adim(.02);gercek.kare(.02);gercek.kare(.02)});await p.screenshot({path:'qa/g-telefon.png'});await p.reload();await p.waitForFunction('window.gercek');await p.evaluate(()=>{gercek.kare(.02);gercek.kare(.02)});await p.screenshot({path:'qa/g-telefon-menu.png'});
await b.close();await s.close();
