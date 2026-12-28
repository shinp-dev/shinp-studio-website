(() => {
  'use strict';
  const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 0x60)).trim();
  const parseNumber = value => {
    const normalized = normalize(value);
    if (!normalized) return { value: null, valid: true };
    if (!/^\d+$/.test(normalized)) return { value: null, valid: false };
    const n = Number(normalized);
    return { value: n, valid: Number.isSafeInteger(n) && n > 0 };
  };
  const matchingRows = (records, query) => {
    const terms = normalize(query.keyword).split(/\s+/).filter(Boolean);
    const volume = query.volume, chapter = query.chapter;
    const matched = records.filter(record =>
      (volume === null || record.volume === volume) &&
      (chapter === null || (chapter >= record.start && chapter <= record.end)) &&
      terms.every(term => normalize(record.words).includes(term)));
    if (matched.length || !query.allowNearby || terms.length || (volume === null) === (chapter === null)) {
      return { rows: matched, nearby: false };
    }
    // Show only nearest known earlier/later entries; never imply the queried chapter lies inside an unverified range.
    const field = volume !== null ? 'volume' : 'chapter';
    const target = volume !== null ? volume : chapter;
    const candidates = records.filter(record => field !== 'volume' || record.volume !== null);
    const low = record => field === 'volume' ? record.volume : record.start;
    const high = record => field === 'volume' ? record.volume : record.end;
    const earlier = candidates.filter(record => high(record) < target);
    const later = candidates.filter(record => low(record) > target);
    const earlierValue = earlier.length ? Math.max(...earlier.map(high)) : null;
    const laterValue = later.length ? Math.min(...later.map(low)) : null;
    const near = candidates.filter(record =>
      (earlierValue !== null && high(record) === earlierValue) ||
      (laterValue !== null && low(record) === laterValue));
    // Don't suggest nearest points outside the established span of a guide.
    // At least one known entry on each side is required.
    if (!earlier.length || !later.length) return { rows: [], nearby: false };
    return { rows: near, nearby: true };
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { normalize, parseNumber, matchingRows };
  }
  if (typeof document === 'undefined') return;
  const form = document.querySelector('#guide-search');
  if (!form) return;
  const fields = {
    series: document.querySelector('#guide-series'),
    volume: document.querySelector('#guide-volume'),
    chapter: document.querySelector('#guide-chapter'),
    keyword: document.querySelector('#guide-keyword')
  };
  const results = document.querySelector('#guide-results');
  const error = document.querySelector('#guide-error');
  const noResults = document.querySelector('#guide-no-results');
  const groups = [...document.querySelectorAll('.guide-work')].map(group => ({
    element: group,
    series: group.dataset.series,
    empty: group.querySelector('.guide-empty'),
    nearby: group.querySelector('.guide-nearby'),
    rows: [...group.querySelectorAll('.guide-row')].map(element => ({
      element,
      volume: element.dataset.volume === '' ? null : Number(element.dataset.volume),
      start: Number(element.dataset.start), end: Number(element.dataset.end), words: element.dataset.words
    }))
  }));
  function refresh() {
    const volume = parseNumber(fields.volume.value);
    const chapter = parseNumber(fields.chapter.value);
    fields.volume.setAttribute('aria-invalid', String(!volume.valid));
    fields.chapter.setAttribute('aria-invalid', String(!chapter.valid));
    const valid = volume.valid && chapter.valid;
    error.hidden = valid;
    error.textContent = valid ? '' : '巻・話数には1以上の整数を入力してください。';
    const series = fields.series.value;
    const query = { volume: volume.value, chapter: chapter.value, keyword: fields.keyword.value, allowNearby: Boolean(series) };
    let exactCount = 0, nearbyCount = 0;
    for (const group of groups) {
      const selected = !series || group.series === series;
      const matched = valid && selected ? matchingRows(group.rows, query) : { rows: [], nearby: false };
      const set = new Set(matched.rows);
      for (const row of group.rows) row.element.hidden = !set.has(row);
      group.element.hidden = !selected || !valid || (matched.rows.length === 0 && !series);
      group.empty.hidden = !valid || matched.rows.length > 0;
      group.nearby.hidden = !matched.nearby;
      if (matched.nearby) nearbyCount += matched.rows.length;
      else exactCount += matched.rows.length;
    }
    noResults.hidden = !valid || exactCount + nearbyCount > 0 || Boolean(series);
    results.textContent = !valid ? '検索条件を確認してください' :
      nearbyCount ? `一致 0件・前後の目安 ${nearbyCount}件` : `${exactCount}件`;
  }
  const params = new URLSearchParams(location.search);
  if ([...fields.series.options].some(option => option.value === params.get('series'))) fields.series.value = params.get('series');
  for (const key of ['volume', 'chapter', 'keyword']) {
    if (params.has(key)) fields[key].value = params.get(key).slice(0, 160);
  }
  form.addEventListener('input', refresh);
  form.addEventListener('change', refresh);
  form.addEventListener('submit', event => { event.preventDefault(); refresh(); });
  form.addEventListener('reset', () => setTimeout(refresh, 0));
  form.hidden = false;
  refresh();
})();