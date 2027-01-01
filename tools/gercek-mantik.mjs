// Mantık denetimi: silah elde mi, eşyaya ulaşılıyor mu, zombi duvarda mı, tramvay gelmeden oyun bitiyor mu. Kullanım: node tools/gercek-mantik.mjs
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5185,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:160,height:90}});p.setDefaultTimeout(900000);p.on('pageerror',e=>console.log('HATA',e.stack));
await p.goto('http://localhost:5185/gercek.html?test');await p.waitForFunction('window.gercek');
const o=await p.evaluate(()=>{const g=gercek,out=[],V=g.elde().constructor,bak=(ad,ok,ek='')=>out.push((ok?'✓ ':'✗ ')+ad+(ek?': '+ek:''));g.hava.acik=false;g.parla.enabled=false;
 const yer=(i,ad)=>{const k=i.kemik.get('Bip01_'+ad);k.updateWorldMatrix(true,false);return new V().setFromMatrixPosition(k.matrixWorld)};
 // silah her rolde ve vuruşun her anında avucun içinde, kol kopmadan
 for(const rol of ['bicakci','itfaiyeci','doktor'])for(const sil of ['bicak','sopa','balta','tabanca']){g.rolSec(rol);g.basla();g.yer(.5,40,0,.1);g.kusan(sil);const i=g.oyuncular[rol];let enR=0,enL=0,ust=0;for(let t=0;t<.6;t+=.03){g.vurus(t);g.kare(.016);const e=g.elde();
   const a=yer(i,'R_Hand').distanceTo(e);enR=Math.max(enR,a);if(sil==='sopa'||sil==='tabanca')enL=Math.max(enL,yer(i,'L_Hand').distanceTo(e));ust=Math.max(ust,yer(i,'R_UpperArm').distanceTo(yer(i,'R_Hand')))}
  bak(`${rol} ${sil} elde`,enR<.11&&enL<.24,`sağ bilek-sap ${(enR*100).toFixed(0)} cm${enL?`, sol ${(enL*100).toFixed(0)} cm`:''}`)}
 // bekleyince gövde dönmeye devam etmiyor
 g.rolSec('bicakci');g.basla();g.yer(.5,40,0,.1);g.vurus(.1);for(let k=0;k<30;k++)g.kare(0);const i=g.oyuncular.bicakci,so=yer(i,'L_UpperArm').sub(yer(i,'R_UpperArm'));bak('gövde birikerek dönmüyor',Math.abs(Math.atan2(so.z,so.x))<1,Math.atan2(so.z,so.x).toFixed(2));
 // eşyalar: engelin içinde değil, üstüne yürünebiliyor
 g.basla();const esya=[];for(let n=0;n<5;n++){if(n)g.yerdeTum();for(const y of g.yerdeTum())if(!esya.some(q=>q.x===y.y.x&&q.z===y.y.z))esya.push({x:y.y.x,z:y.y.z,t:y.y.tur});if(n<4){if(g.durum()==='sahne')g.sahneBitir();g.gorevGec();if(g.durum()==='secim')g.gucSec(0)}}
 for(const e of esya){const k=g.engel.find(q=>Math.hypot(q.x-e.x,q.z-e.z)<q.r-.45);const ulas=!k&&e.x>=-8.0+.7-.9&&e.x<=7-.7+.9;if(!ulas)bak('eşyaya ulaşılıyor',false,JSON.stringify(e))}bak('yerdeki eşya sayısı '+esya.length,esya.length===15,esya.map(e=>e.t).join(' '));
 // başlangıçtaki silah iki kez verilmiyor
 for(const rol of ['bicakci','itfaiyeci','doktor']){g.rolSec(rol);g.basla();const ilk=g.yerdeTum().find(y=>y.grup==='ilk').y.tur,bas={bicakci:'bicak',itfaiyeci:'balta',doktor:'sopa'}[rol];bak(`${rol} yeni silah buluyor`,ilk!==bas,ilk)}
 // duran oyuncuya da gelirler
 g.rolSec('bicakci');g.basla();let t=0;while(g.durum()==='oyun'&&t<240){g.adim(1/30);t+=1/30}bak('duran oyuncu güvende değil',g.durum()==='son',`${t.toFixed(0)} sn`);
 // zombiler caddenin içinde, düşenler de
 let dis=0;g.basla();g.olumsuz();for(let k=0;k<1500;k++){g.adim(1/30);if(k%100===0){const q=g.Z.find(q=>!q.olu&&!q.uyku);if(q)g.indir(q)}for(const q of g.Z)if(!q.uyku&&(q.x<-8||q.x>7))dis++}bak('zombiler duvara girmiyor',dis===0,String(dis));
 // tramvay gelmeden bitmiyor
 g.basla();g.olumsuz();for(let n=0;n<4;n++){if(g.durum()==='sahne')g.sahneBitir();g.gorevGec();if(g.durum()==='secim')g.gucSec(0)}g.tramvay(40);g.yer(-2,278);g.adim(1/30);const erken=g.durum();let w=0;g.Z.forEach(q=>{q.uyku=true;q.i.kok.visible=false});while(g.durum()==='oyun'&&w<90){g.yer(-2.2,278);g.adim(1/30);w+=1/30}bak('tramvayı bekliyor, sonra biniyor',erken==='oyun'&&g.durum()==='son',`${w.toFixed(0)} sn, tramvay ${g.tz().toFixed(0)}`);
 return out});
console.log(o.join('\n'));await b.close();await s.close();if(o.some(x=>x[0]==='✗'))process.exitCode=1;
