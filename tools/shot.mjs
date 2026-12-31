// Oyunu görünmez tarayıcıda açar, kuralları dener, qa/ içine görüntü alır. Çalıştır: npm run shot
// Denge ölçümü: npm run shot -- 20   (bot 20 farklı oyunu oynar)
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { existsSync, mkdirSync } from 'node:fs';

const games = Number(process.argv[2] ?? 1);
mkdirSync('qa', { recursive: true });
const server = await createServer({ server: { port: 5199, open: false }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({
  ...(existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome' } : {}),
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errors = [], need = (ok, msg) => { if (!ok) errors.push(msg); };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(120000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(server.resolvedUrls.local[0] + '?test');
  await page.waitForFunction('window.game', null, { timeout: 120000 });
  const run = (s, draw = false) => page.evaluate(([s, d]) => { game.advance(s, d); return game.state(); }, [s, draw]);
  const start = (seed, bot) => page.evaluate(([s, b]) => game.start(s, b), [seed, bot]);
  await page.screenshot({ path: 'qa/01-menu.png' });

  await start(1, false);
  const a = await run(.3);
  await page.keyboard.down('KeyW'); const walk = await run(1);
  await page.keyboard.down('ShiftLeft'); const sprint = await run(1);
  await page.keyboard.press('Space'); await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft');
  const jump = await run(.3);
  need(a.z - walk.z > 3, 'Yürüme çalışmıyor');
  need(walk.z - sprint.z > (a.z - walk.z) * 1.25, 'Koşma yürümeden hızlı değil');
  need(jump.y > .5, 'Zıplama çalışmıyor');
  await start(1, false);
  await page.evaluate(() => game.goto(26, 54, 0));
  const idle = await run(60);
  need(idle.mode === 'lose', 'Yerinde duran oyuncu yakalanmıyor');

  const results = [];
  for (let s = 1; s <= games; s++) {
    await start(s, true);
    let st, walls = 0, olum = 0;
    for (let t = 0; t < 1600; t += 2) {
      st = await run(2, s === 1 && [6, 14, 22, 30].includes(t)); walls = Math.max(walls, st.inWall);
      if (s === 1 && [6, 14, 22, 30].includes(t)) await page.screenshot({ path: `qa/bot-${String(t).padStart(2, '0')}.png` });
      if (st.mode === 'lose' && olum++ < 6) { await page.evaluate(() => game.devam()); continue; }
      if (st.mode !== 'play') break;
    }
    need(walls === 0, `Tohum ${s}: duvarın içinde ${walls} kişi`);
    results.push({ tohum: s, sonuç: st.mode, ölüm: olum, can: st.lives, kalan: st.dist });
  }
  console.table(results);
  need(results.some(r => r.sonuç === 'win'), 'Bot hiçbir oyunu bitiremedi');
  console.log('Botun kazandığı:', results.filter(r => r.sonuç === 'win').length, '/', games);
} finally {
  await browser.close();
  await server.close();
}
if (errors.length) { console.error('HATA:', [...new Set(errors)].join('\n')); process.exit(1); }
console.log('TAMAM: görüntüler qa/ içinde');
