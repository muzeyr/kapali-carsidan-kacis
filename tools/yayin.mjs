// dist/ klasöründen sunucuya gidecek yayin/ klasörünü kurar: ana sayfa gerçekçi cadde, /carsi eski oyun. Kullanım: npm run yayin
import { cpSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
rmSync('yayin',{recursive:true,force:true});cpSync('dist','yayin',{recursive:true});renameSync('yayin/index.html','yayin/carsi.html');renameSync('yayin/gercek.html','yayin/index.html');
const b='<button id="ac" class="sade">',s=readFileSync('yayin/index.html','utf8');if(!s.includes(b))throw new Error('menü düğmesi bulunamadı');
writeFileSync('yayin/index.html',s.replace(b,'<button class="sade" onclick="location.href=\'carsi\'">Kapalı Çarşı oyunu</button>'+b));
writeFileSync('yayin/.htaccess',readFileSync('yayin/.htaccess','utf8')+'RewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteCond %{REQUEST_URI} !^/\\.well-known/\nRewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]\nRewriteRule ^carsi/?$ carsi.html [L]\n');console.log('yayin/ hazır');
