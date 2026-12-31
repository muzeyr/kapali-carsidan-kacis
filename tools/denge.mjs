import { chromium } from 'playwright'; import { createServer } from 'vite'; import { existsSync } from 'node:fs';
const s=await createServer({server:{port:5195,open:false},logLevel:'error'});await s.listen();
const b=await chromium.launch({...(existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const z of [process.argv[2]??24]){const p=await b.newPage({viewport:{width:320,height:180}});p.setDefaultTimeout(120000);await p.goto('http://localhost:5195/?test&zombi='+z+(process.argv[3]?'&bolum='+process.argv[3]:'')+(process.argv[4]?'&kahraman='+process.argv[4]:''));await p.waitForFunction('window.game');
const o=await p.evaluate(N=>{const o=[];for(let s=1;s<=N;s++){game.start(s,true);for(let t=0;t<1100&&game.state().mode==='play';t+=5)game.advance(5,false);const g=game.state();o.push([g.mode,g.time,g.lives,g.dist,g.kills,g.states,'gorev'+g.gorev,'x'+g.x,'z'+g.z,'erzak'+g.erzak])}return o},+process.argv[5]||14);
console.log(z,'kazanma',o.filter(x=>x[0]==='win').length,'/'+o.length+' süre',(o.filter(x=>x[0]==='win').reduce((a,x)=>a+x[1],0)/Math.max(1,o.filter(x=>x[0]==='win').length)).toFixed(0),'kalan',o.map(x=>x[0]==='win'?'✓'+x[2]:x[3]).join(' '));console.log(o.map(x=>x.join(' ')).join('\n'));await p.close()}
await b.close();await s.close();
