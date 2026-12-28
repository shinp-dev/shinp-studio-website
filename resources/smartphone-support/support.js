(() => {
  'use strict';
  const headers = ["メーカー・ブランド","機種名","国内型番例","販売元・対象","更新状況","セキュリティ更新期限・目安","期限の根拠","利用上の目安","確認できた更新・告知例","補足","根拠URL","補足URL1","補足URL2","調査基準日"];
  const csvPath = '/resources/smartphone-support/smartphone_support_jp_2026-12-28.csv';
  const countPerPage = 25;
  function parseCSV(s){s=s.replace(/^\uFEFF/,'');let rows=[],row=[],field='',q=false,closed=false;for(let i=0;i<s.length;i++){let c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){field+='"';i++}else {q=false;closed=true}}else field+=c;continue;}if(c===','||c==='\n'||c==='\r'){row.push(field);field='';closed=false;if(c!==','){if(c==='\r'&&s[i+1]==='\n')i++;rows.push(row);row=[];}continue;}if(closed)throw Error("unexpected after quote "+i);if(c==='"'&&field===''){q=true;continue;}if(c==='"')throw Error("unexpected quote "+i);field+=c;}if(q)throw Error("unclosed quote");if(field!==''||closed||row.length){row.push(field);rows.push(row);}return rows}
  const normalize = v => String(v ?? '').normalize('NFKC').toLowerCase().replace(/[\u2010-\u2015\u2212]/g,'-').trim();
  const compact = v => normalize(v).replace(/[\s\-・_]/g,'');
  const statusGroups = {
    '公表期限内':'within','算出期限内':'within',
    '公表期限を経過':'past','算出期限を経過':'past',
    '更新終了を確認':'ended','製品サポート終了':'product-end',
    '参考期限内':'estimated-within','参考期限を経過':'estimated-past','参考期限の月':'estimated-past',
    '資料差あり・要確認':'conflict','旧iOSのみ・期限不明':'unknown','現行iOS対応・期限不明':'unknown','期限不明':'unknown',
    '定期更新一覧に記載なし':'not-listed'
  };
  const basisGroups = {
    '公式期限':'official','公式予定':'official','公式年数から算出':'derived','公式終了':'official-ended','公式終了・月は参考':'official-ended',
    '参考推計':'estimate','資料差あり':'conflict','旧OSの更新実績':'unknown','現行OS対応':'unknown','更新実績のみ':'unknown','期限不明':'unknown',
    '定期更新一覧に記載なし':'unknown','製品サポート終了':'product-end'
  };
  const officialHosts = new Set(['support.apple.com','support.google.com','security.samsungmobile.com','www.samsung.com','www.docomo.ne.jp','k-tai.sharp.co.jp','corporate.jp.sharp','www.ymobile.jp','www.uqwimax.jp','www.au.com','www.softbank.jp','www.sony.jp','www.fcnt.com','network.mobile.rakuten.co.jp','www.kyocera.co.jp','trust.mi.com','www.mi.com','www.oppo.com','rog.asus.com','jp.nothing.tech','www.nubia.com','www.balmuda.com']);
  const referenceHosts = new Set(['endoflife.date','used-lab.jp','pcfreebook.com','www.bohan.or.jp','www.oppo-lab.jp','www.ciopages.com','bbs.kakaku.com','androidanswers.com','appllio.com','smhn.info','prtimes.jp']);
  function safeSource(raw) {
    if(typeof raw!=='string'||!raw||/[\u0000-\u0020\u007f]/.test(raw))return null;
    try {const url=new URL(raw); if(url.protocol!=='https:'||url.username||url.password||url.port||(!officialHosts.has(url.hostname)&&!referenceHosts.has(url.hostname)))return null;
      return {url:url.href,host:url.hostname,type:officialHosts.has(url.hostname)?'official':url.hostname==='prtimes.jp'?'release':'reference'};
    } catch {return null;}
  }
  const aliases = {Apple:'アップル iphone アイフォン アイホン',Google:'グーグル pixel ピクセル',Samsung:'サムスン galaxy ギャラクシー',シャープ:'sharp aquos アクオス',ソニー:'sony xperia エクスペリア',FCNT:'arrows 富士通 アローズ',京セラ:'kyocera',Xiaomi:'シャオミ redmi poco',OPPO:'オッポ',Motorola:'モトローラ',ASUS:'エイスース アスース',Nothing:'ナッシング',ZTE:'ゼットティーイー nubia',楽天モバイル:'rakuten',HUAWEI:'ファーウェイ',BALMUDA:'バルミューダ'};
  function carrierAlias(s){return [['ドコモ','docomo NTT'],['au','エーユー'],['Y!mobile','ワイモバイル ymobile'],['UQ','ユーキューモバイル uqmobile'],['SoftBank','ソフトバンク softbank'],['楽天モバイル','rakuten'],['SIMフリー','sim free simfree']].filter(([name])=>normalize(s).includes(normalize(name))).map(x=>x[1]).join(' ');}
  function toRecords(text) {
    const table=parseCSV(text),first=table.shift();
    if(!first||first.length!==headers.length||first.some((v,i)=>v!==headers[i])) throw Error('CSV header mismatch');
    return table.map((r,i)=>{
      if(r.length!==headers.length||!r[0]||!r[1]||!r[3]||!statusGroups[r[4]]||!basisGroups[r[6]]||!r[7]||!r[10]||r[13]!=='2026-12-28'||(r[5]&&!/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/.test(r[5])))throw Error('Invalid data row '+(i+1));
      const sources=r.slice(10,13).filter(Boolean).map(safeSource);
      if(sources.some(x=>!x))throw Error('Invalid source URL at row '+(i+1));
      const [brand,model,variant,seller,status,deadline,basis,advice,update,notes]=r;
      return {id:i+1,brand,model,variant,seller,status,deadline,basis,advice,update,notes,sources,date:r[13],os:brand==='Apple'?'iphone':'android',statusGroup:statusGroups[status],basisGroup:basisGroups[basis],words:compact([brand,model,variant,seller,aliases[brand]??'',carrierAlias(seller)].join(' '))};
    });
  }
  function filterRecords(records, q={}) {
    // Normalize common spoken Japanese model names without splitting model numbers.
    const terms=normalize(q.query)
      .replace(/アイ[フホ]ォ?ー?ン[\s-]*(?=\d)/g,'iphone')
      .replace(/ピクセル[\s-]*(?=\d)/g,'pixel')
      .replace(/アクオス\s*(?=ウ[ィイ]ッシュ)/g,'aquos ')
      .replace(/ウ[ィイ]ッシュ[\s-]*(?=\d)/g,'wish')
      .replace(/ギャラクシー[\s-]*([sa])[\s-]*(?=\d)/g,'galaxy$1')
      .split(/\s+/).map(compact).filter(Boolean);
    return records.filter(r=>(!q.os||r.os===q.os)&&(!q.status||r.statusGroup===q.status)&&(!q.basis||r.basisGroup===q.basis)&&(!q.brand||r.brand===q.brand)&&terms.every(t=>r.words.includes(t)));
  }
  function deadlineText(v){return v?(v.length===4?v+'年':v.slice(0,4)+'年'+Number(v.slice(5))+'月'):'記載なし';}
  function pageSlice(records,page,size=countPerPage){
    const totalPages=Math.max(1,Math.ceil(records.length/size));const n=Math.max(1,Math.min(totalPages,Number.isInteger(page)?page:1));const start=(n-1)*size,end=Math.min(start+size,records.length);return {page:n,totalPages,start,end,items:records.slice(start,end)};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={parseCSV,toRecords,filterRecords,safeSource,deadlineText,pageSlice,statusGroups,basisGroups};
  if(typeof document==='undefined')return;
  const el=id=>document.getElementById(id);
  const form=el('support-search'),loading=el('support-loading'),error=el('support-error'),resultSection=el('support-results'),list=el('support-list'),empty=el('support-empty'),pager=el('support-pager'),count=el('support-count'),range=el('support-range'),pageText=el('support-page'),prev=el('support-prev'),next=el('support-next');
  if(!form)return;
  const fields={query:el('support-query'),os:el('support-os'),status:el('support-status'),basis:el('support-basis'),brand:el('support-brand')};
  let records=[],matched=[],page=1;
  const create=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const makeSource=source=>{
    const a=create('a','support-source-link', (source.type==='official'?'メーカー・販売元公式':source.type==='release'?'発表配信先':'参考・その他資料')+'：'+source.host+' ↗');
    a.href=source.url;a.rel='noopener noreferrer';a.target='_blank';return a;
  };
  const detailPair=(dt,dd)=>{const wrap=create('div','support-detail-pair');wrap.append(create('dt','',dt),create('dd','',dd||'記載なし'));return wrap;};
  function rowCard(r){
    const li=create('li','support-card');li.id='phone-row-'+r.id;
    const heading=create('div','support-card-name');
    heading.append(create('p','support-brand',r.brand),create('h3','',r.model),create('p','support-variant','型番：'+(r.variant||'未特定')+'　販売元／対象：'+r.seller));
    const date=create('div','support-card-deadline');
    date.append(create('p','support-small-label','セキュリティ更新期限・目安'),create('p','support-deadline-value',deadlineText(r.deadline)),create('span','support-badge support-badge-'+r.statusGroup,r.status),create('p','support-basis-label','根拠：'+r.basis));
    const advice=create('div','support-card-advice');
    advice.append(create('p','support-small-label','利用上の目安（編集判断）'),create('p','support-advice-text',r.advice));
    if(r.sources[0])advice.append(makeSource(r.sources[0]));
    if(!r.sources.some(x=>x.type==='official'))advice.append(create('p','support-reference-only','メーカー・販売元公式サイトの参照リンクなし'));
    const detail=create('details','support-row-details');detail.append(create('summary','','更新例・補足・根拠リンクを確認'));
    const dl=create('dl','support-detail-list');dl.append(detailPair('期限の根拠',r.basis),detailPair('確認できた更新・告知例',r.update),detailPair('補足',r.notes),detailPair('調査基準日',r.date));detail.append(dl);
    const links=create('ul','support-row-sources');r.sources.forEach(s=>{const item=create('li');item.append(makeSource(s));links.append(item);});detail.append(links);li.append(heading,date,advice,detail);return li;
  }
  function render(moveFocus=false){
    const v=pageSlice(matched,page);page=v.page;
    const frag=document.createDocumentFragment();v.items.forEach(r=>frag.append(rowCard(r)));list.replaceChildren(frag);
    count.textContent=matched.length+'件 / 全'+records.length+'件';
    range.textContent=matched.length?(v.start+1)+'〜'+v.end+'件目':'0件';
    empty.hidden=matched.length!==0;pager.hidden=v.totalPages<=1;prev.disabled=page<=1;next.disabled=page>=v.totalPages;pageText.textContent=page+' / '+v.totalPages+'ページ';
    if(moveFocus){el('support-results-title').setAttribute('tabindex','-1');el('support-results-title').focus();}
  }
  function refresh(){matched=filterRecords(records,Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value])));page=1;render();}
  function init(){
    loading.hidden=false;
    fetch(csvPath,{cache:'no-cache',credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('CSV fetch failed');return r.text();}).then(text=>{
      records=toRecords(text);if(records.length!==518)throw Error('CSV count mismatch');
      [...new Set(records.map(r=>r.brand))].forEach(brand=>{const option=create('option','',brand);option.value=brand;fields.brand.append(option);});
      form.addEventListener('input',refresh);form.addEventListener('change',refresh);
      form.addEventListener('submit',event=>{event.preventDefault();refresh();});
      form.addEventListener('reset',()=>setTimeout(refresh,0));
      prev.addEventListener('click',()=>{page--;render(true);});next.addEventListener('click',()=>{page++;render(true);});
      form.hidden=false;resultSection.hidden=false;loading.hidden=true;refresh();
    }).catch(()=>{loading.hidden=true;error.hidden=false;form.hidden=true;resultSection.hidden=true;});
  }
  init();
})();