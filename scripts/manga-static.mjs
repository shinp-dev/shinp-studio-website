const origin='https://shinp-studio.com';
const base='/resources/manga-guide/';
const titles={kingdom:'キングダム',hunter:'HUNTER×HUNTER（ハンターハンター）',tennis:'テニスの王子様', 'new-tennis':'新テニスの王子様'};
const notes={
  kingdom:'キングダムの31の再開地点を、巻・話数・場面・信の階級から確認できます。例えば馬陽防衛戦の終戦は17巻・第174話。全ての話を網羅した一覧ではありません。',
  hunter:'2011年版アニメの続きは32巻 No.340から。39巻までの収録範囲と、本誌No.411〜420の未収録情報（調査時点）を確認できます。',
  tennis:'旧作の42巻・38地点を収録。旧作はGenius（本編通算番号）で、新テニスの王子様とは話数が別です。最終巻は42巻・第372〜379話。',
  'new-tennis':'新テニスの王子様の48巻・41地点を収録。Golden age（本編通算番号）で、旧作のGeniusとは別です。48巻は第470〜477話。'
};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function makeMangaWorkPages(source){
 const pages=new Map();
 for(const m of source.matchAll(/<section class="guide-work" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
  const id=m[1], title=titles[id];
  if(!title||!notes[id]||pages.has(base.slice(1)+id+'/index.html'))throw Error('Unknown or duplicate manga series '+id);
  const url=base+id+'/', canonical=origin+url;
  const count=(m[2].match(/class="guide-row"/g)||[]).length;
  const heading=title+'は何巻・何話から？ 漫画の再開ガイド';
  const body=m[2].replace(/<p class="guide-(?:nearby|empty)" hidden>[\s\S]*?<\/p>\s*/g,'').replace(/<details class="guide-(sources|chapters)">/g,'<details class="guide-$1" open>');
  const nav=Object.entries(titles).filter(([k])=>k!==id).map(([k,t])=>`<a href="${base}${k}/">${esc(t)}</a>`).join('');
  const page=`<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f7f7f5">
<title>${esc(heading)} | Shinp Studio</title><meta name="description" content="${esc(notes[id])}（2026年12月23〜27日調査）"><link rel="canonical" href="${canonical}">
<meta property="og:type" content="website"><meta property="og:locale" content="ja_JP"><meta property="og:title" content="${esc(heading)}"><meta property="og:description" content="${esc(notes[id])}"><meta property="og:url" content="${canonical}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/resources/resources.css"><link rel="stylesheet" href="${base}guide.css"></head>
<body><a class="skip-link" href="#main">本文へ移動</a><header class="site-header"><div class="shell header-inner"><a class="wordmark" href="/">Shinp Studio<span class="wordmark-dot">.</span></a><nav class="main-nav" aria-label="メインナビゲーション"><a href="/#products">Products</a><a href="/resources/" aria-current="page">Resources</a><a href="/#about">About</a></nav></div></header>
<main id="main" class="shell resources-main manga-main"><a class="resource-back" href="${base}">← 全作品の検索ガイド</a><p class="eyebrow">MANGA RESTART GUIDE</p><h1>${esc(heading)}</h1>
<p class="resources-lead">${esc(notes[id])}</p><div class="guide-meta"><span>${count}地点・情報</span><span>調査基準日：2026年12月23〜27日</span><span>Shinp Studio独自索引</span></div>
<p><a class="button button-primary" href="${base}?series=${id}">巻・話数・場面で絞り込み検索</a></p><p class="guide-disclaimer">原作の場面名や展開に触れます。ネタバレにご注意ください。出版社・原作者の公式ガイドではありません。</p>
<section class="guide-work" id="${id}" data-series="${id}" aria-labelledby="${id}-title">${body}</section>
<p class="resource-fineprint">通常版単行本・各作品の本編番号をもとにした再開の目安。電子版などによって異なる場合があります。原作画像・本文・コマは掲載していません。</p><h2>他作品の再開ガイド</h2><nav class="guide-nav" aria-label="他作品">${nav}</nav></main>
<footer class="site-footer"><div class="shell footer-inner"><div><a class="wordmark footer-wordmark" href="/">Shinp Studio<span class="wordmark-dot">.</span></a><p class="copyright">© Shinp Studio</p></div><nav class="footer-nav" aria-label="フッターナビゲーション"><a href="/resources/">Resources</a><a href="/provenance/">Provenance</a></nav></div></footer></body></html>\n`;
  pages.set(url.slice(1)+'index.html',page);
 }
 if(pages.size!==Object.keys(titles).length)throw Error('Manga coverage changed; update series metadata');
 return pages;
}
