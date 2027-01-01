import { defineConfig } from 'vite';
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Düzenleyici, yerel sunucu açıkken JSON dosyalarını doğrudan veri/ klasörüne yazar.
export default defineConfig({
  base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1500, rollupOptions: { input: { oyun: resolve(import.meta.dirname, 'index.html'), gercek: resolve(import.meta.dirname, 'gercek.html') } } },
  server: { watch: { ignored: ['**/veri/**', '**/istekler/**'] } },
  plugins: [{
    name: 'veri-yaz', apply: 'serve',
    configureServer(server) {
      let calisan = false;
      // Oyundan gelen istek. `npm run claude` ile açıldıysa Claude Code'u bu klasörde çalıştırır, yoksa istekler/ içinde bekletir.
      server.middlewares.use('/__istek', (req, res) => {
        const kaynak = req.headers.origin; let govde = ''; const son = (kod: number, mesaj: string, bitti = false) => { if (res.writableEnded) return; res.statusCode = kod; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ mesaj, bitti })); };
        if (req.method !== 'POST' || !kaynak || new URL(kaynak).host !== req.headers.host || !/^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host ?? '') || req.headers['content-type'] !== 'application/json') { son(403, 'izin yok'); return; }
        req.on('data', p => { govde += p; if (govde.length > 2e4) req.destroy(); });
        req.on('end', () => {
          let i: { konu: string; metin: string; bolum: string; c?: number; r?: number };
          try { i = JSON.parse(govde); if (typeof i.metin !== 'string' || !i.metin.trim()) throw new Error(); } catch { son(400, 'İstek okunamadı.'); return; }
          if (!process.env.CLAUDE_KOPRU) { const d = resolve(server.config.root, 'istekler'); mkdirSync(d, { recursive: true }); writeFileSync(resolve(d, `${Date.now()}.json`), JSON.stringify(i, null, 2)); son(200, "İstek kaydedildi. Claude Code'da /istekler yaz. Hemen yapılsın istersen oyunu npm run claude ile aç."); return; }
          if (calisan) { son(409, 'Claude önceki isteği yapıyor, bitince yeniden dene.'); return; }
          calisan = true; server.config.logger.info(`Claude çalışıyor: ${i.metin}`);
          const p = spawn('claude', ['-p', '--permission-mode', 'acceptEdits', '--permission-prompts', 'none', '--allowedTools', 'Bash(npm run kontrol)', '--output-format', 'json'], { cwd: server.config.root, stdio: ['pipe', 'pipe', 'pipe'], timeout: 15 * 60_000 }); let cikti = '', hata = '';
          p.stdout.on('data', q => { cikti += q; }); p.stderr.on('data', q => { hata += q; }); p.stdin.on('error', () => {});
          p.on('error', () => { calisan = false; son(500, 'claude komutu bulunamadı. Önce Claude Code kurulmalı.'); });
          p.on('close', kod => { calisan = false; server.moduleGraph.invalidateAll(); let mesaj = hata.slice(0, 300) || 'Claude durdu.', tamam = false; try { const j = JSON.parse(cikti) as { result?: string; is_error?: boolean }; mesaj = j.result ?? mesaj; tamam = kod === 0 && !j.is_error; } catch { /* metin çıktı */ } son(tamam ? 200 : 500, mesaj.slice(0, 900), tamam); });
          p.stdin.end(`Oyunun içinden bir istek geldi. ${i.konu === 'karakter' ? 'karakter-ekle' : 'bolum-duzenle'} becerisini izle, sonunda npm run kontrol çalıştır, en fazla iki cümleyle Türkçe özetle.\nBölüm dosyası: veri/bolumler/${String(i.bolum).replace(/[^a-z0-9-]/g, '')}.json. ${typeof i.c === 'number' && typeof i.r === 'number' ? `Tıklanan yer: c ${i.c}, r ${i.r}.` : 'Haritada yer seçilmedi.'}\nİstek: ${i.metin}`);
        });
      });
      server.middlewares.use('/__veri', (req, res) => {
        const kaynak = req.headers.origin, ayni = !!kaynak && new URL(kaynak).host === req.headers.host; let govde = '';
        req.on('data', p => { govde += p; if (govde.length > 2e6) req.destroy(); });
        req.on('end', () => {
          try {
            const { yol, metin } = JSON.parse(govde) as { yol: string; metin: string | null };
            if (req.method !== 'POST' || !ayni || !/^(bolumler|karakterler)\/[a-z0-9-]+\.json$/.test(yol)) throw new Error('izin yok');
            const hedef = resolve(server.config.root, 'veri', yol); if (metin === null) rmSync(hedef, { force: true }); else { JSON.parse(metin); writeFileSync(hedef, metin); }
            server.moduleGraph.invalidateAll(); res.end('tamam');
          } catch (e) { res.statusCode = 400; res.end(String(e)); }
        });
      });
    },
  }],
});
