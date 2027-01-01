import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const required = ['index.html', 'styles.css', 'product-pages.css', 'script.js', 'assets/hero.png', 'assets/hero.webp', 'assets/og.png', 'assets/spotlock-camera.png', 'assets/kaulist.png', 'assets/chanriva.png', 'assets/pc-renamer.png', 'fonts/IBMPlexSansJP-Regular.woff2', 'fonts/IBMPlexSansJP-Medium.woff2', 'fonts/IBMPlexSansJP-SemiBold.woff2', 'fonts/OFL.txt', 'provenance/index.html', 'robots.txt', 'sitemap.xml'];
for (const relative of required) await fs.access(path.join(root, relative));
const html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
if ((html.match(/<h1\b/g) || []).length !== 1) throw new Error('index.html must contain exactly one h1');
if (!html.includes('id="products"') || !html.includes('id="about"')) throw new Error('Required anchors are missing');
if (!html.includes('type="image/webp"')) throw new Error('Optimized hero source is missing');
if (!html.includes('https://spotlock.shinp-studio.com/') || !html.includes('https://kaulist.shinp-studio.com/') || !html.includes('https://chanriva.shinp-studio.com/') || !html.includes('https://pc-renamer.shinp-studio.com/')) throw new Error('Product links are missing');
if (!html.includes('>KauList<')) throw new Error('KauList spelling is missing');
if (!html.includes('>ちゃんりば | CHANRIVA<')) throw new Error('CHANRIVA spelling is missing');
if (!html.includes('>PC Renamer<')) throw new Error('PC Renamer spelling is missing');
if (!html.includes('alt="盤面を見つめながら碁石入れに手を伸ばす人物の線画"')) throw new Error('Hero alt text is missing');
if (!html.includes('property="og:image"') || !html.includes('summary_large_image')) throw new Error('Social preview metadata is missing');
console.log(`Checked ${required.length} required files.`);

const sitemap = await fs.readFile(path.join(root, 'sitemap.xml'), 'utf8');
const build = await fs.readFile(path.join(root, 'scripts/build.mjs'), 'utf8');
const pages = [...html.matchAll(/href="\/products\/([a-z0-9-]+)\/"/g)].map(match => match[1]);
if (pages.length === 0 || new Set(pages).size !== pages.length) throw new Error('Product links are missing or duplicated');
for (const slug of pages) {
  const file = `products/${slug}/index.html`;
  const page = await fs.readFile(path.join(root, file), 'utf8');
  const canonical = `https://shinp-studio.com/products/${slug}/`;
  if ((page.match(/<h1\b/g) || []).length !== 1 || !page.includes('id="main"')) throw new Error(`Invalid page structure: ${file}`);
  if (!page.includes(`rel="canonical" href="${canonical}"`) || !sitemap.includes(`<loc>${canonical}</loc>`) || !build.includes(`'${file}'`)) throw new Error(`Missing canonical, sitemap, or build entry: ${file}`);
  if (!/<a class="button button-primary" href="https:\/\//.test(page)) throw new Error(`Missing supported product entry point: ${file}`);
}
console.log(`Checked ${pages.length} product landing pages.`);

// Resources are public, static and included in the same attested artifact.
const resources = [
  'resources/index.html', 'resources/resources.css',
  'resources/privacy-checklist/index.html', 'resources/privacy-checklist/privacy-checklist.pdf',
  'resources/privacy-checklist/preview.png'
];
for (const file of resources) {
  await fs.access(path.join(root, file));
  if (!build.includes(`'${file}'`)) throw new Error(`Resource missing from build: ${file}`);
}
for (const file of ['resources/index.html', 'resources/privacy-checklist/index.html']) {
  const page = await fs.readFile(path.join(root, file), 'utf8');
  const canonical = `https://shinp-studio.com/${file.replace('index.html','')}`;
  if ((page.match(/<h1\b/g) || []).length !== 1 || !page.includes('id="main"') || !page.includes(`rel="canonical" href="${canonical}"`) || !sitemap.includes(`<loc>${canonical}</loc>`)) throw new Error(`Invalid resource page: ${file}`);
  if (!page.includes('href="/resources/privacy-checklist/privacy-checklist.pdf"') || !page.includes('download="privacy-checklist.pdf"')) throw new Error(`Missing PDF download: ${file}`);
}
if (!html.includes('href="/resources/">Resources</a>')) throw new Error('Resources navigation missing');
const pdf = await fs.readFile(path.join(root, 'resources/privacy-checklist/privacy-checklist.pdf'));
if (pdf.subarray(0,5).toString('ascii') !== '%PDF-') throw new Error('Invalid PDF header');
console.log('Checked resources, canonical URLs, PDF, and build entries.');

await import('./check-manga-guide.mjs');

await import('./check-smartphone-support.mjs');

const checklist=await fs.readFile(path.join(root,'resources/privacy-checklist/index.html'),'utf8');
for(const phrase of ['ゲスト購入','運営会社・利用目的・退会方法','多要素認証','予備コード','通知内のリンクを使わず','身分証の画像','本人申告','#9110','188','2026年12月22日版'])
 assertChecklist(checklist.includes(phrase),phrase);
function assertChecklist(ok,message){if(!ok)throw new Error('Missing HTML checklist item: '+message);}
assertChecklist(checklist.includes('id="checklist"')&&checklist.includes('href="#checklist"'),'visible HTML checklist');
console.log('Checked HTML version of the existing PDF checklist.');
await import('./check-tama-storm.mjs');

const batteryPath='resources/mobile-battery-comparison/index.html';
const battery=await fs.readFile(path.join(root,batteryPath),'utf8');
const batteryCSV=await fs.readFile(path.join(root,'resources/mobile-battery-comparison/comparison_2026-12-29.csv'),'utf8');
if((battery.match(/<th scope="row">/g)||[]).length!==13 || batteryCSV.trim().split(/\r?\n/).length!==14 || (battery.match(/<h1\b/g)||[]).length!==1 || !battery.includes('rel="canonical" href="https://shinp-studio.com/resources/mobile-battery-comparison/"') || !sitemap.includes('https://shinp-studio.com/resources/mobile-battery-comparison/') || !build.includes(batteryPath) || !battery.includes('https://youtu.be/p3o5bivwqMY') || !battery.includes('調査基準日') || !battery.includes('発火しないわけではありません')) throw new Error('Battery resource data, source or metadata mismatch');
console.log('Checked battery comparison: 13 rows, CSV, date, safety context and canonical.');
