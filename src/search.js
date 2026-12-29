export function setupSearch() {
  const form = document.getElementById('finder');
  const field = document.getElementById('query');
  const clear = document.getElementById('clearQuery');
  const counter = document.getElementById('noteCount');
  const initial = counter.textContent;
  const rows = [...document.querySelectorAll('.note-row')];
  const groups = document.querySelectorAll('.series');
  const normalize = str => str.normalize('NFKC').toLowerCase().replace(/[\s·_-]+/g, '');
  const titles = rows.map(row => normalize(row.textContent));
  let fullText;
  let pending;

  function loadText() {
    if (pending) return pending;
    pending = fetch('./notes/search.json').then(response => {
      if (!response.ok) throw new Error('search index');
      return response.json();
    }).then(data => {
      fullText = rows.map((row, i) => titles[i] + normalize(data[row.dataset.slug] || ''));
    }).catch(() => { pending = undefined; });
    return pending;
  }

  function filter() {
    const raw = field.value.trim();
    const keys = raw.split(/\s+/).map(normalize).filter(Boolean);
    let n = 0;
    rows.forEach((row, i) => {
      row.hidden = !keys.every(key => (fullText || titles)[i].includes(key));
      if (!row.hidden) n++;
    });
    groups.forEach(group => group.hidden = !group.querySelector('.note-row:not([hidden])'));
    clear.hidden = !field.value;
    form.querySelector('kbd').hidden = !clear.hidden;
    counter.textContent = raw ? `找到 ${n} 篇笔记${fullText ? '' : pending ? ' · 正在检索正文' : ' · 正文暂不可用，仅搜索标题和摘要'}` : initial;
    document.getElementById('noResults').hidden = n !== 0 || (!fullText && !!pending);
  }

  function search() {
    if (field.value && !fullText) loadText().then(filter);
    filter();
    try { sessionStorage.setItem('zoe-last-search', field.value); } catch {}
  }
  field.addEventListener('input', search);
  field.addEventListener('focus', () => { if (!fullText) loadText().then(filter); });
  form.onsubmit = async event => {
    event.preventDefault();
    if (field.value && !fullText) await loadText();
    filter();
    document.querySelector('.note-row:not([hidden])')?.focus();
  };
  form.onreset = () => { field.value = ''; search(); field.focus(); };
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.metaKey || e.altKey || e.ctrlKey || e.target === field ||
        document.querySelector('dialog[open]') || document.body.classList.contains('immersive')) return;
    e.preventDefault();
    if (location.hash !== '#articles') location.hash = 'articles';
    field.focus({ preventScroll: true });
    document.getElementById('articles').scrollIntoView();
  });
  if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    try { field.value = sessionStorage.getItem('zoe-last-search') || ''; } catch {}
    search();
  }
}
