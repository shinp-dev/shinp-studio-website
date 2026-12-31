import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { parseCSV, toRecords, filterRecords, safeSource, deadlineText, pageSlice } = require('../resources/smartphone-support/support.js');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFile(path.join(root,file),'utf8');
const base = 'resources/smartphone-support/';
const [csv,page,script,css,resources,sitemap,build] = await Promise.all([read(base+'smartphone_support_jp_2026-12-28.csv'),read(base+'index.html'),read(base+'support.js'),read(base+'support.css'),read('resources/index.html'),read('sitemap.xml'),read('scripts/build.mjs')]);
assert.equal(csv.charCodeAt(0),0xFEFF, 'CSV must preserve BOM');
assert.ok(csv.includes('\r\n'),'CSV CRLF must be preserved');
assert.deepEqual(parseCSV('\uFEFF"a","b"\r\n"quoted, comma","line\r\nbreak \"\"quote\"\""\r\n'),[['a','b'],['quoted, comma','line\r\nbreak "quote"']]);
assert.throws(()=>parseCSV('"unclosed'),/unclosed/);
assert.throws(()=>parseCSV('"closed"bad'),/unexpected/);
const all=toRecords(csv);
assert.equal(all.length,518);
assert.equal(new Set(all.map(r=>r.brand)).size,16);
assert.equal(new Set(all.map(r=>r.brand+'|'+r.model)).size,438);
assert.equal(all.filter(r=>r.deadline).length,387);
assert.equal(all.filter(r=>!r.deadline).length,131);
assert.ok(all.every(r=>r.date==='2026-12-28'&&r.sources.length&&r.sources.every(x=>x.url.startsWith('https://'))));
assert.equal(new Set(parseCSV(csv).slice(1).map(r=>JSON.stringify(r))).size,518);
assert.ok(parseCSV(csv).slice(1).every(r=>r.length===14));
const filter=q=>filterRecords(all,q);
assert.equal(filter({os:'iphone'}).length,47);
assert.equal(filter({os:'android'}).length,471);
assert.equal(filter({brand:'シャープ'}).length,116);
assert.equal(filter({status:'within'}).length,111);
assert.equal(filter({status:'past'}).length,97);
assert.equal(filter({status:'ended'}).length,13);
assert.equal(filter({status:'product-end'}).length,5);
assert.equal(filter({status:'estimated-within'}).length,91);
assert.equal(filter({status:'estimated-past'}).length,51);
assert.equal(filter({status:'conflict'}).length,24);
assert.equal(filter({status:'unknown'}).length,119);
assert.equal(filter({status:'not-listed'}).length,7);
assert.equal(filter({basis:'official'}).length,179);
assert.equal(filter({basis:'derived'}).length,29);
assert.equal(filter({basis:'official-ended'}).length,13);
assert.equal(filter({basis:'estimate'}).length,142);
assert.equal(filter({basis:'conflict'}).length,24);
assert.equal(filter({basis:'unknown'}).length,126);
assert.equal(filter({basis:'product-end'}).length,5);
assert.equal(filter({query:'Ｐｉｘｅｌ ８ａ'})[0].deadline,'2031-05');

// Spoken Japanese model names should return the same records as compact Latin spellings.
for (const [japanese,latin] of [
  [
    "アイフォン１１",
    "iPhone11"
  ],
  [
    "アイホン11",
    "iPhone11"
  ],
  [
    "アイフォーン １１",
    "iPhone11"
  ],
  [
    "ピクセル６",
    "Pixel6"
  ],
  [
    "ピクセル８ａ",
    "Pixel8a"
  ],
  [
    "アクオスウィッシュ2",
    "AQUOS wish2"
  ],
  [
    "アクオス ウィッシュ２ docomo",
    "AQUOS wish2 docomo"
  ],
  [
    "アクオス ウィッシュ２ SHG08",
    "AQUOS wish2 SHG08"
  ],
  [
    "ギャラクシーＳ２２",
    "GalaxyS22"
  ],
  [
    "ギャラクシーａ２２ ５ｇ",
    "GalaxyA22 5G"
  ],
  [
    "ＳＨ−５１Ｃ",
    "SH-51C"
  ]
]) {
  const expected=filter({query:latin}).map(r=>r.id);
  assert.ok(expected.length>0,latin+' must match');
  assert.deepEqual(filter({query:japanese}).map(r=>r.id),expected,japanese);
}
assert.equal(filter({query:'アクオスウィッシュ2',brand:'シャープ'}).length,3);
assert.equal(filter({query:'アクオスウィッシュ2',brand:'Apple'}).length,0);
assert.equal(filter({query:'SH-51C'})[0].deadline,'2027-03');
assert.equal(filter({query:'AQUOS wish2 docomo'})[0].variant,'SH-51C');
assert.equal(filter({query:'AQUOS wish2 SHG08'})[0].deadline,'2025-05');
assert.equal(filter({query:'AQUOS wish2 A204SH'})[0].deadline,'2025-05');
assert.equal(filter({query:'Rakuten BIG s',status:'product-end'})[0].variant,'ZR02');
assert.ok(filter({query:'iPhone 11',os:'iphone'}).length>=3);
assert.equal(filter({query:'Pixel 8a',os:'iphone'}).length,0);
assert.equal(filter({query:'<script>alert(1)</script>'}).length,0);
assert.equal(filter({query:'絶対に存在しない機種XYZ002'}).length,0);
assert.equal(filter({query:'POCO F8 Pro',basis:'conflict'})[0].basis,'資料差あり');
assert.ok(filter({query:'Galaxy A22 5G',basis:'estimate'})[0].sources.some(x=>x.type==='reference'));
assert.equal(deadlineText('2031-05'),'2031年5月');
assert.equal(deadlineText('2031'),'2031年');
assert.equal(deadlineText(''),'記載なし');
for(const u of ['javascript:alert(1)','data:text/html,xxx','https://evil.example/x','https://support.apple.com@evil.example/','https://x@support.apple.com/x','https://support.apple.com:22/x','http://support.apple.com/x','https://support.apple.com/ x','\nhttps://support.apple.com/x'])assert.equal(safeSource(u),null);
assert.equal(safeSource('https://support.apple.com/ja-jp/100100').type,'official');
assert.equal(safeSource('https://endoflife.date/samsung-mobile').type,'reference');
assert.equal(pageSlice(all,1).items.length,25);
assert.equal(pageSlice(all,99).page,21);
assert.equal(pageSlice(all,21).items.length,18);
assert.equal(pageSlice([],1).items.length,0);
assert.ok(!script.includes('innerHTML')&&!script.includes('eval('),'Only DOM text rendering, no eval');
assert.ok(script.includes('textContent=txt')&&script.includes("rel='noopener noreferrer'"));
assert.ok(css.includes('[hidden]'));
assert.ok(page.includes('id="main"')&&(page.match(/<h1\b/g)||[]).length===1);
const canonical='https://shinp-studio.com/resources/smartphone-support/';
assert.ok(page.includes('rel="canonical" href="'+canonical+'"')&&sitemap.includes('<loc>'+canonical+'</loc>'));
assert.ok(resources.includes('href="/resources/smartphone-support/"')&&resources.includes('download="privacy-checklist.pdf"')&&resources.includes('href="/resources/manga-guide/"'));
assert.ok(page.includes('download="smartphone_support_jp_2026-12-28.csv"'));
for(const f of ['index.html','support.css','support.js','smartphone_support_jp_2026-12-28.csv'])assert.ok(build.includes("'"+base+f+"'"));
assert.ok(!/github\.com\/shinp-dev\/For-dots|libfile_|@gmail\.com|@jec\.ac\.jp/.test(csv+page+script));
console.log('Checked smartphone support: 518 CSV rows, 438 models, 16 brands, status/basis totals, representative filters, source URL safety, pagination, and existing resources.');

import { makeStaticSupportPages, addStaticSupportSitemap, brandSlugs, escapeHTML } from './smartphone-static.mjs';
const staticPages=makeStaticSupportPages(csv);
assert.equal(staticPages.size,17);
const allIds=[];
for(const [file,contents] of staticPages) {
  const url='https://shinp-studio.com/'+file.replace(/index\.html$/,'');
  assert.ok(contents.includes('rel="canonical" href="'+url+'"'));
  assert.equal((contents.match(/<h1\b/g)||[]).length,1);
  assert.ok(!/<script\b/i.test(contents));
  assert.ok(contents.includes('https://youtu.be/sAEdWs3vt-A'));
  assert.ok(contents.includes('調査基準日'));
  allIds.push(...[...contents.matchAll(/data-record-id="(\d+)"/g)].map(m=>Number(m[1])));
}
assert.deepEqual(allIds.sort((a,b)=>a-b),all.map(r=>r.id));
const rootStatic=staticPages.get(base+'by-brand/index.html');
for(const [brand,slug] of Object.entries(brandSlugs)){
 const file=base+'by-brand/'+slug+'/index.html', contents=staticPages.get(file);
 assert.ok(contents && rootStatic.includes('href="/'+file.replace(/index\.html$/,'')+'"'));
 for(const r of all.filter(r=>r.brand===brand)){
  assert.ok(contents.includes('id="phone-row-'+r.id+'"'));
  assert.ok(contents.includes(escapeHTML(r.model)) && contents.includes(escapeHTML(deadlineText(r.deadline))) && contents.includes(escapeHTML(r.basis)));
  for(const source of r.sources)assert.ok(contents.includes('href="'+escapeHTML(source.url)+'"'));
 }
}
assert.ok(page.includes('href="/'+base+'by-brand/"'));
assert.equal(escapeHTML('<img src=x onerror="a">&'), '&lt;img src=x onerror=&quot;a&quot;&gt;&amp;');
const expandedSitemap=addStaticSupportSitemap(sitemap,staticPages);
for(const file of staticPages.keys())assert.ok(expandedSitemap.includes('<loc>https://shinp-studio.com/'+file.replace(/index\.html$/,'')+'</loc>'));
assert.ok(!/github\.com\/shinp-dev\/For-dots|libfile_|@gmail\.com|@jec\.ac\.jp/.test([...staticPages.values()].join('')));
console.log('Checked 17 static smartphone pages: 518 unique row IDs, all brands and source URLs, escaping, canonical links, no JS dependency, sitemap.');
