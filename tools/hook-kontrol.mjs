// Claude Code hook'u: veri/ altında bir dosya değişince kuralları denetler, hatayı Claude'a geri verir.
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
let g = ''; for await (const p of process.stdin) g += p;
let yol = ''; try { yol = JSON.parse(g).tool_input?.file_path ?? ''; } catch { /* başka biçim */ }
if (/[\\/]veri[\\/].+\.json$/.test(yol)) { const s = spawnSync(process.execPath, [fileURLToPath(new URL('./kontrol.mjs', import.meta.url))], { encoding: 'utf8' }); if (s.status) { console.error(s.stdout); process.exit(2); } }
