// Düzenleyici ve karakter ekranını gerçek tıklamalarla dener (veri/ klasörünün kopyasında)
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
const D='veri/bolumler/kapali-carsi.json', once=readFileSync(D,'utf8');for(const k of ['SIGTERM','SIGINT'])process.on(k,()=>{writeFileSync(D,once);process.exit(1)});
const s=await createServer({server:{port:5192,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1100,height:640}});p.setDefaultTimeout(90000);
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log('CON',m.text()));
const bas=t=>p.locator('#editor button',{hasText:t}).first().click(), dur=()=>p.locator('#editor .ds').first().textContent();
try{
await p.goto('http://localhost:5192/');await p.waitForFunction('window.game');await p.click('#duzenle');await p.waitForSelector('#editor');
await p.mouse.click(545,350);console.log(await p.locator('#editor p').first().textContent());await bas('Araba');console.log(await dur());await bas('Araba');console.log(await dur());
await p.mouse.click(530,460);await bas('Zombi grubu');console.log(await dur());
await p.mouse.click(735,440);console.log(await p.locator('#editor p').first().textContent());await p.fill('#editor textarea','Kestaneci');await bas('Sığınak dükkân');console.log(await dur());
await p.fill('#editor textarea','Buraya simit tezgâhı koy');await bas('Not olarak');console.log(await dur());await p.screenshot({path:'qa/e1.png'});
await Promise.all([p.waitForEvent('load'),bas('Uygula')]);await p.waitForFunction('window.game');await p.waitForSelector('#editor');await p.waitForTimeout(1500);await p.screenshot({path:'qa/e2.png'});
const y=JSON.parse(readFileSync(D,'utf8'));console.log('dosya:',y.nesneler.at(-1),y.gruplar,y.siginaklar.at(-1).ad,y.notlar, 'duzen ayni:',Object.keys(y).join()===Object.keys(JSON.parse(once)).join());
{const n=x=>p.evaluate(()=>0);await p.mouse.click(545,350);await bas('Binilen araba');console.log(await dur());await p.fill('#editor textarea','Tezgâha git');await bas('Buraya git');console.log(await dur());await p.mouse.click(735,440);await p.fill('#editor textarea','Kestane Han');await bas('Girilen bina');console.log(await dur());await p.fill('#editor textarea','Hanı temizle');await bas('Binayı temizle');console.log(await dur());await p.screenshot({path:'qa/e3.png'})}
await bas('Kapat');await p.click('#karakterler');await p.waitForSelector('#kform label');await p.waitForTimeout(1500);await p.screenshot({path:'qa/k1.png'});
await p.locator('#galeri button',{hasText:'Kopyala'}).first().click();await p.locator('#kform input').first().fill('Dev kasap');await p.locator('#kform button',{hasText:'Kaydet'}).click();await p.waitForTimeout(800);console.log(await p.locator('#kform .ds').textContent());
const f='veri/karakterler';const {readdirSync}=await import('node:fs');const yeni=readdirSync(f).filter(x=>x.includes('-2'));console.log('karakter dosyasi:',yeni);yeni.forEach(x=>rmSync(f+'/'+x));
}finally{writeFileSync(D,once);await b.close();await s.close()}
