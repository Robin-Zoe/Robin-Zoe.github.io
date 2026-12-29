import fs from 'node:fs';
import { marked } from 'marked';
import katex from 'katex';
import { plate } from './plates.js';

const sources = new URL('../notes/', import.meta.url);
const names = ['UE5 Ray Tracing', 'UE5 Lumen', 'UE 与 NVIDIA 光线追踪', 'ReSTIR 原理'];
const captions = ['Ray Tracing', 'Lumen', 'NVIDIA RTX', 'ReSTIR'];
const esc = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const dateLabel = date => date.replaceAll('-', '.');
const mark = fs.readFileSync(new URL('../src/mark.svg', import.meta.url), 'utf8');

function readNotes() {
  return fs.readdirSync(sources).filter(file => file.endsWith('.md')).sort().map(file => {
    const date = file.slice(0, 10), slug = file.slice(11, -3);
    const [heading, blurb, ...lines] = fs.readFileSync(new URL(file, sources), 'utf8').trim().split(/\r?\n/);
    const part = names.findIndex(name => heading.startsWith('# ' + name));
    const title = heading.slice(2), short = title.split('）').at(-1).trim();
    if (part < 0 || !short || !blurb || !/^[a-z0-9-]+$/.test(slug)) throw new Error(file);
    const markdown = lines.join('\n');
    const sections = [];
    const content = marked.parse(markdown.replace(/^\$\$\n([\s\S]+?)\n\$\$$/gm, (_, tex) =>
      '<div class="equation">' + katex.renderToString(tex,{output:'mathml', displayMode:true, strict:'error'}) + '</div>\n'))
      .replace(/<h2>(.*?)<\/h2>/g, (_, text) => {
        const id = 's' + (sections.length+1);
        sections.push(`<a href="#${id}">${text}</a>`);
        return `<h2 id="${id}">${text}</h2>`;
      })
      .replace(/<table>[\s\S]*?<\/table>/g, table => '<div class="table-scroll">'+table+'</div>');
    const search = markdown.split('## 延伸阅读')[0].replace(/<[^>]*>/g,' ').replace(/\]\([^)]*\)/g,']');
    const prefix = title.slice(0,-short.length).trim();
    return {date, part, slug, title, prefix, short, blurb, content, sections, search};
  });
}

function listing(notes) {
  return names.map((name,i) => `<div class="series">
    <figure class="plate">${plate(i)}<figcaption><b>0${i+1}</b>${captions[i]}</figcaption></figure>
    <div>${notes.filter(n => n.part===i).map(n => `<a class="note-row" data-slug="${n.slug}" href="./notes/${n.slug}/">
      <time datetime="${n.date}">${dateLabel(n.date)}</time>
      <span class="note-copy"><span class="note-name"><span>${esc(n.prefix)}</span>${esc(n.short)}</span><span class="note-blurb">${esc(n.blurb)}</span></span>
      <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
    </a>`).join('')}</div></div>`).join('\n');
}

function article(n, i, notes) {
  const link = (other, label) => other ? `<a href="../${other.slug}/" rel="${other === notes[i+1] ? 'next' : 'prev'}"><small>${label}</small>${esc(other.short)}</a>` : '';
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(n.title)} · Zoe</title>
  <meta name="description" content="${esc(n.blurb)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(n.title)}">
  <meta property="og:description" content="${esc(n.blurb)}">
  <link rel="canonical" href="https://robin-zoe.github.io/notes/${n.slug}/">
  <link rel="icon" href="data:image/svg+xml,${encodeURIComponent(mark)}">
  <script>try{if(localStorage.getItem('zoe-skin')==='dark')document.documentElement.dataset.skin='dark'}catch{}</script>
  <link rel="stylesheet" href="../reader.css">
  <script src="../reader.js" defer></script>
</head>
<body>
  <header><a class="brand" href="../../" aria-label="Zoe 主页">${mark}Zoe</a>
    <a href="../../#articles">学习笔记</a><button id="skin" type="button">深色模式</button></header>
  <main>
    <div class="hero">
      <div><div class="byline">Zoe <span>/</span> <time datetime="${n.date}">${dateLabel(n.date)}</time></div>
        <h1><span>${esc(n.prefix)}</span>${esc(n.short)}</h1></div>
      ${plate(n.part)}
    </div>
    <div class="layout">
      <aside><nav aria-label="本文目录"><span>本文目录</span>${n.sections.join('')}</nav></aside>
      <article>${n.content}
        <div class="neighbors">${link(notes[i-1],'← 上一篇')}${link(notes[i+1],'下一篇 →')}</div>
      </article>
    </div>
  </main>
  <footer><a href="../../#articles">← 全部学习笔记</a><a href="#top">回到顶部 ↑</a></footer>
</body>
</html>
`;
}

function pages(notes) {
  const index = Object.fromEntries(notes.map(n => [n.slug, n.search]));
  const urls = new Map(notes.map((n,i) => [`notes/${n.slug}/index.html`, article(n,i,notes)]));
  urls.set('notes/search.json',JSON.stringify(index));
  return urls;
}

export function notebook() {
  let notes;
  return {
    name: 'zoe-notes',
    buildStart() { notes = readNotes(); },
    transformIndexHtml(html) {
      const range = [notes[0],notes.at(-1)].map(n => dateLabel(n.date).slice(0,7)).join(' — ');
      return html.replace('<!-- note-count -->', `${range}　·　${notes.length} 篇`)
        .replace('<!-- note-list -->', listing(notes));
    },
    generateBundle() {
      for (const [fileName,source] of pages(notes)) this.emitFile({type:'asset',fileName,source});
    },
    configureServer(server) {
      let files;
      server.watcher.on('all', (_, file) => {
        if (file.endsWith('.md')) {
          notes = readNotes();
          files = null;
          server.ws.send({type:'full-reload'});
        }
      });
      server.middlewares.use((req,res,next) => {
        const url = req.url.split('?')[0].slice(1);
        if (!url.startsWith('notes/') || !notes) return next();
        files ??= pages(notes);
        const body = files.get(url.endsWith('/') ? url+'index.html' : url);
        if (body === undefined) return next();
        res.setHeader('Content-Type', (url.endsWith('json')?'application/json':'text/html')+';charset=utf-8');
        res.end(body);
      });
    },
  };
}
