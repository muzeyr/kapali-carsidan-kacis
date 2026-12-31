import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5196,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log(e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));
for(const a of process.argv.slice(2)){const [n,q]=a.split('@');await p.goto('http://localhost:5196/figur.html?'+q);await p.waitForFunction('window.ok',null,{timeout:40000}).catch(()=>console.log('zaman'));await p.screenshot({path:`qa/${n}.png`})}
await b.close();await s.close();
