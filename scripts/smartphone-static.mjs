import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { toRecords, deadlineText } = require('../resources/smartphone-support/support.js');
const base = '/resources/smartphone-support/';
const origin = 'https://shinp-studio.com';
const video = 'https://youtu.be/sAEdWs3vt-A';
export const brandSlugs = Object.freeze({Apple:'apple',Google:'google',Samsung:'samsung',シャープ:'sharp',ソニー:'sony',FCNT:'fcnt',京セラ:'kyocera',Xiaomi:'xiaomi',OPPO:'oppo',Motorola:'motorola',ASUS:'asus',Nothing:'nothing',ZTE:'zte',楽天モバイル:'rakuten-mobile',HUAWEI:'huawei',BALMUDA:'balmuda'});
export const escapeHTML = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e = escapeHTML;
const pathFor = slug => base+'by-brand/'+(slug ? slug+'/' : '');
const asFile = url => url.slice(1)+'index.html';
function page({url,title,description,body}) {
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f7f7f5"><title>${e(title)} | Shinp Studio</title><meta name="description" content="${e(description)}">
<link rel="canonical" href="${origin}${url}"><meta property="og:type" content="website"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="${origin}${url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/resources/resources.css"><link rel="stylesheet" href="${base}support.css">
</head><body><a class="skip-link" href="#main">本文へ移動</a>
<header class="site-header"><div class="shell header-inner"><a class="wordmark" href="/">Shinp Studio<span class="wordmark-dot">.</span></a><nav class="main-nav" aria-label="メインナビゲーション"><a href="/#products">Products</a><a href="/resources/" aria-current="page">Resources</a><a href="/#about">About</a></nav></div></header>
<main id="main" class="shell resources-main support-main support-static">${body}</main>
<footer class="site-footer"><div class="shell footer-inner"><div><a class="wordmark footer-wordmark" href="/">Shinp Studio<span class="wordmark-dot">.</span></a><p class="copyright">© Shinp Studio</p></div><nav class="footer-nav" aria-label="フッターナビゲーション"><a href="/resources/">Resources</a><a href="/provenance/">Provenance</a></nav></div></footer></body></html>\n`;
}
const label = s => s.type==='official'?'メーカー・販売元公式':s.type==='release'?'発表配信先':'参考・その他資料';
const sourceLink = s => `<li><a class="support-source-link" href="${e(s.url)}" rel="noopener noreferrer">${e(label(s))}：${e(s.host)}</a></li>`;
const dd = (k,v) => `<div class="support-detail-pair"><dt>${e(k)}</dt><dd>${e(v||'記載なし')}</dd></div>`;
function row(r) {
  return `<li class="support-card static-row" id="phone-row-${r.id}" data-record-id="${r.id}">
<div class="support-card-name"><p class="support-brand">${e(r.brand)}</p><h2>${e(r.model)}</h2><p class="support-variant">型番：${e(r.variant||'未特定')}　販売元／対象：${e(r.seller)}</p></div>
<div class="support-card-deadline"><p class="support-small-label">セキュリティ更新期限・目安</p><p class="support-deadline-value">${e(deadlineText(r.deadline))}</p><span class="support-badge support-badge-${e(r.statusGroup)}">${e(r.status)}</span><p class="support-basis-label">根拠：${e(r.basis)}</p></div>
<div class="support-card-advice"><p class="support-small-label">利用上の目安（編集判断）</p><p class="support-advice-text">${e(r.advice)}</p>${r.sources.some(s=>s.type==='official')?'':'<p class="support-reference-only">メーカー・販売元公式サイトの参照リンクなし</p>'}</div>
<div class="static-row-evidence"><dl class="support-detail-list">${dd('期限の根拠',r.basis)}${dd('確認できた更新・告知例',r.update)}${dd('補足',r.notes)}${dd('調査基準日',r.date)}</dl><ul class="support-row-sources">${r.sources.map(sourceLink).join('')}</ul></div></li>`;
}
const counts = rs => ({rows:rs.length,models:new Set(rs.map(r=>r.brand+'|'+r.model)).size,dated:rs.filter(r=>r.deadline).length,unknown:rs.filter(r=>!r.deadline).length});
const summary = c => `${c.models}機種名・${c.rows}行（期限／目安あり${c.dated}行、記載なし${c.unknown}行）`;
const warning = '<div class="support-warning"><strong>期限内でも安全を保証するものではありません。</strong><span>調査基準日時点の情報です。公式期限、参考推計、期限不明を区別し、実際の更新状況と最新のメーカー・販売元案内をご確認ください。期限後に臨時更新が行われる場合もあります。</span></div>';
const links = `<p class="static-actions"><a class="button button-primary" href="${base}">機種名・型番で検索</a> <a class="button" href="${video}">スマホの選び方・解説動画を見る</a></p>`;
export function makeStaticSupportPages(csv) {
  const records=toRecords(csv); const groups=new Map();
  for(const r of records){if(!Object.hasOwn(brandSlugs,r.brand))throw new Error('Unmapped brand '+r.brand);if(!groups.has(r.brand))groups.set(r.brand,[]);groups.get(r.brand).push(r);}
  const pages=new Map(); const all=counts(records);
  const nav=`<ul class="static-brand-links">${[...groups].map(([brand,rs])=>`<li><a href="${pathFor(brandSlugs[brand])}">${e(brand)}<span>${rs.length}件</span></a></li>`).join('')}</ul>`;
  const info='<p>集計元は検索ガイドと同じ公開CSVです。国内正規販売の主に2019年以降の機種と、中古流通・長期利用が考えられる旧機種を対象に、メーカー・販売元・型番別の情報を整理しています。網羅性を保証するものではありません。</p><p>「期限／目安あり」は確定した公式期限だけではなく、公式年数からの算出や参考推計を含みます。調査基準日は2026年12月28日。最新の告知は各行の出典から確認できます。</p>';
  pages.set(asFile(pathFor('')),page({url:pathFor(''),title:'メーカー別 スマホのセキュリティ更新期限一覧',description:summary(all)+'。国内機種・型番別、公式出典・参考推計・期限不明を区別。2026年12月28日調査。',body:`<a class="resource-back" href="${base}">← スマホ更新期限の検索ガイド</a><p class="eyebrow">SMARTPHONE SECURITY DATA</p><h1>メーカー別 スマホのセキュリティ更新期限</h1><p class="support-lead">${summary(all)}。${groups.size}メーカー・ブランドの一覧を、JavaScriptなしでも確認できます。</p>${links}${warning}<h2>メーカー・ブランド一覧</h2>${nav}<section class="support-about"><h2>調査範囲と数え方</h2>${info}<p><a class="resource-text-link" href="${base}smartphone_support_jp_2026-12-28.csv">集計元CSV（全${all.rows}行）</a></p></section>`}));
  for(const [brand,rs] of groups){
    const slug=brandSlugs[brand], url=pathFor(slug), c=counts(rs);
    pages.set(asFile(url),page({url,title:brand+'のスマホ セキュリティ更新期限・サポート終了日一覧',description:brand+'の国内スマホ '+summary(c)+'。機種名・型番・販売元・根拠・公式出典を確認。2026年12月28日調査。',body:`<a class="resource-back" href="${pathFor('')}">← メーカー別一覧</a><p class="eyebrow">SMARTPHONE SECURITY DATA</p><h1>${e(brand)}のスマホ セキュリティ更新期限一覧</h1><p class="support-lead">${summary(c)}。調査基準日：<time datetime="2026-12-28">2026年12月28日</time>。</p>${links}${warning}<p class="resource-fineprint">機種名が同じでも型番・販売元で異なる場合があります。端末の設定からモデル番号を確認してください。</p><ul class="support-list" aria-label="${e(brand)}の機種別更新期限">${rs.map(row).join('')}</ul><section class="support-about"><h2>調査範囲と数え方</h2>${info}<p><a class="resource-text-link" href="${pathFor('')}">他メーカーのデータを見る</a>　<a class="resource-text-link" href="${base}smartphone_support_jp_2026-12-28.csv">全件CSV</a></p></section>`}));
  }
  return pages;
}
export function addStaticSupportSitemap(sitemap,pages) {
  if(!sitemap.includes('</urlset>'))throw new Error('Invalid sitemap');
  const additions=[...pages.keys()].map(file=>origin+'/'+file.replace(/index\.html$/,''));
  if(additions.some(url=>sitemap.includes('<loc>'+url+'</loc>')))throw new Error('Duplicate sitemap URL');
  return sitemap.replace('</urlset>', additions.map(url=>'  <url><loc>'+url+'</loc></url>').join('\n')+'\n</urlset>');
}
