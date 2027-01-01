import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { parseNumber, matchingRows, normalize } = require('../resources/manga-guide/guide.js');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFile(path.join(root, file), 'utf8');
const [page, resources, sitemap, build] = await Promise.all([
  read('resources/manga-guide/index.html'), read('resources/index.html'),
  read('sitemap.xml'), read('scripts/build.mjs')
]);
assert.equal((page.match(/<h1\b/g) || []).length, 1);
assert.ok(page.includes('id="main"'));
assert.ok(page.includes('rel="canonical" href="https://shinp-studio.com/resources/manga-guide/"'));
assert.ok(sitemap.includes('<loc>https://shinp-studio.com/resources/manga-guide/</loc>'));
assert.ok(resources.includes('href="/resources/manga-guide/"'));
assert.ok(resources.includes('download="privacy-checklist.pdf"'));
for (const file of ['resources/manga-guide/index.html', 'resources/manga-guide/guide.css', 'resources/manga-guide/guide.js']) {
  await fs.access(path.join(root, file));
  assert.ok(build.includes(`'${file}'`), `Not included in build: ${file}`);
}
assert.equal((page.match(/<img\b|<iframe\b|<video\b/g) || []).length, 0, 'Guide should not load third-party images or media');
const groups = {};
const video = { kingdom: '48BJw-D-YiE', hunter: 'S2UmsIqO6_o', tennis: 'OheQEL8W7SY', 'new-tennis': 'OheQEL8W7SY' };
for (const group of page.matchAll(/<section class="guide-work" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
  const series = group[1], body = group[2];
  const rows = [...body.matchAll(/<li id="([^"]+)" class="guide-row" data-volume="(\d*)" data-start="(\d+)" data-end="(\d+)" data-words="([^"]*)"[^>]*>([\s\S]*?)<\/li>/g)].map(match => {
    const row = { id: match[1], volume: match[2] ? Number(match[2]) : null, start: +match[3], end: +match[4], words: match[5], body: match[6] };
    assert.ok(row.start > 0 && row.end >= row.start);
    assert.ok(row.body.includes('href="https://youtu.be/' + video[series]), 'Video association mismatch: ' + row.id);
    return row;
  });
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  groups[series] = rows;
}
assert.deepEqual(Object.fromEntries(Object.entries(groups).map(([key, rows]) => [key, rows.length])), { kingdom: 31, hunter: 40, tennis: 38, 'new-tennis': 41 });
assert.equal(groups.hunter.filter(row => row.volume === null).length, 1);
assert.ok(groups.hunter.filter(row => row.volume !== null).every((row, i) => i === 0 || row.start === groups.hunter[i - 1].end + 1));
assert.ok(groups.hunter.at(-1).start === 411 && groups.hunter.at(-1).end === 420);
assert.deepEqual(parseNumber('１７'), { value: 17, valid: true });
assert.deepEqual(parseNumber(''), { value: null, valid: true });
assert.equal(parseNumber('17abc').valid, false);
assert.equal(parseNumber('0').valid, false);
assert.equal(parseNumber('3.5').valid, false);
assert.equal(parseNumber('-1').valid, false);
assert.equal(parseNumber('9007199254740993').valid, false);
assert.equal(normalize('ＨＵＮＴＥＲ ハンター'), 'hunter はんたー');
const match = (series, fields = {}) => matchingRows(groups[series], { volume: null, chapter: null, keyword: '', allowNearby: true, ...fields });
assert.equal(match('kingdom', { volume: 17, chapter: 174 }).rows[0].id, 'kingdom-5');
assert.deepEqual(match('kingdom', { volume: 18 }).rows.map(r => r.volume), [17, 19]);
assert.equal(match('kingdom', { volume: 18 }).nearby, true);
assert.equal(match('kingdom', { volume: 999 }).rows.length, 0);
assert.equal(match('kingdom', { volume: 17, chapter: 175 }).rows.length, 0);
assert.equal(match('kingdom', { chapter: 174, keyword: '馬陽' }).rows.length, 1);
assert.equal(match('kingdom', { keyword: '合従軍' }).rows.length, 2);
assert.equal(match('hunter', { chapter: 340 }).rows[0].volume, 32);
assert.equal(match('hunter', { chapter: 420 }).rows[0].volume, null);
assert.equal(match('hunter', { chapter: 421 }).rows.length, 0);
assert.equal(match('hunter', { keyword: 'どこにもない語' }).rows.length, 0);
assert.equal(match('hunter', { keyword: '天空闘技場' }).rows[0].volume, 6);
assert.equal(match('tennis', { chapter: 144 }).rows[0].volume, 17);
assert.ok(match('tennis', { keyword: '青学 氷帝' }).rows.length >= 1);
assert.equal(match('new-tennis', { chapter: 477 }).rows[0].volume, 48);
assert.equal(match('tennis', { chapter: 477 }).rows.length, 0);
assert.equal(match('new-tennis', { chapter: 1 }).rows[0].volume, 1);
assert.equal(match('tennis', { chapter: 1 }).rows[0].volume, 1);
assert.equal(match('tennis', { chapter: 7 }).rows.length, 2);
assert.equal(match('kingdom', { volume: 18, allowNearby: false }).rows.length, 0);
assert.ok(page.includes('href="https://youtu.be/S2UmsIqO6_o?t=266"')); // anime continuation, source chapter at 04:26
assert.ok(page.includes('href="https://youtu.be/OheQEL8W7SY?t=241"')); // new series chapter at 04:01
assert.ok(page.includes('href="https://youtu.be/OheQEL8W7SY?t=204"')); // old series final at 03:24
assert.equal((page.match(/class="guide-chapters"/g) || []).length, 3);
console.log('Checked 150 manga index rows, links, no-media policy, and 22 search/normalization cases.');

import { makeMangaWorkPages } from './manga-static.mjs';
const pages=makeMangaWorkPages(page);
assert.equal(pages.size,4);
for(const [series,rows] of Object.entries(groups)){
 const file='resources/manga-guide/'+series+'/index.html';
 const html=pages.get(file);
 assert.ok(html && html.includes('rel="canonical" href="https://shinp-studio.com/resources/manga-guide/'+series+'/"'));
 assert.ok(page.includes('href="/resources/manga-guide/'+series+'/"'));
 assert.ok(!/<script\b|<img\b|<iframe\b/i.test(html));
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert.equal((html.match(/class="guide-row"/g)||[]).length,rows.length);
 for(const row of rows){assert.ok(html.includes('id="'+row.id+'"'));assert.ok(html.includes(row.body));}
 assert.ok(html.includes('2026年12月23〜27日'));
 assert.ok(html.includes('href="/resources/manga-guide/?series='+series+'"'));
 assert.ok(html.includes('class="guide-sources" open'));
}
assert.equal([...pages.values()].reduce((n,s)=>n+(s.match(/class="guide-row"/g)||[]).length,0),150);
console.log('Checked four distinct crawlable manga pages, identical original rows, direct chapters, dates and sources.');
