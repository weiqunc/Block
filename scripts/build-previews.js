const {existsSync, readFileSync, writeFileSync} = require('node:fs');
const {basename, extname, join} = require('node:path');
const collections = require('../posts-data.js');

const root = join(__dirname, '..');
const indexPath = join(root, 'index.html');
const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\u00a0': '&nbsp;'};

function escapeHTML(value) {
  return String(value).replace(/[&<>"\u00a0]/g, char => entities[char]);
}

function renderPreview(post) {
  const {cover, width, height, date} = post.preview;
  const stem = basename(cover, extname(cover));
  const thumbnail = post.preview.thumbnail || `thumbnails/${stem}.webp`;
  const source = existsSync(join(root, thumbnail))
    ? `\n                  <source srcset="${escapeHTML(thumbnail)}" type="image/webp" />`
    : '';
  const articleHref = post.article && `articles/${escapeHTML(post.article.slug)}.html`;
  const linkStart = articleHref
    ? `<a class="cover-link" href="${articleHref}" aria-label="閱讀全文：${escapeHTML(post.title)}">\n                `
    : '';
  const linkEnd = articleHref ? '\n                </a>' : '';
  const readLink = articleHref
    ? `\n                  <a class="read-post" href="${articleHref}">閱讀全文</a>`
    : '';
  const kind = post.article ? ' post-archive-article' : ' post-archive-album';
  const copy = renderArchiveCopy(post, articleHref);
  return `              <div class="addtext${kind}">
                ${linkStart}<picture>${source}
                  <img
                    width="${escapeHTML(width)}"
                    height="${escapeHTML(height)}"
                    src="${escapeHTML(cover)}"
                    class="cover-img"
                    alt="貼文"
                    data-post-id="${escapeHTML(post.id)}"
                    loading="lazy"
                    decoding="async"
                  />
                </picture>${linkEnd}
                <div class="blocktext">
                  ${copy}
                  <p class="date">${escapeHTML(date)}</p>${readLink}
                </div>
              </div>\n`;
}

function renderArchiveCopy(post, articleHref) {
  const [firstLine, ...excerptLines] = post.preview.lines.map(line => line.trim()).filter(Boolean);
  const title = escapeHTML(post.title || firstLine || '貼文');
  const label = articleHref ? `<a class="post-archive-title-link" href="${articleHref}">${title}</a>` : title;
  const excerpt = excerptLines.length
    ? `\n                  <p class="post-archive-excerpt">${escapeHTML(excerptLines.join(' '))}</p>`
    : '';
  return `<h3 class="post-archive-card-title">${label}</h3>${excerpt}`;
}

function renderArchive(posts) {
  const years = new Map();
  for (const post of posts) {
    const year = post.preview.date.match(/^\d{4}(?=年)/)?.[0] || '';
    if (!years.has(year)) years.set(year, []);
    years.get(year).push(post);
  }
  return [...years].map(([year, records]) => {
    const cards = records.map(renderPreview).join('').replace(/^ {14}/gm, '                  ');
    return `              <section class="post-year-group" data-archive-year="${year}">
                <h2 class="post-year-heading">${year || '日期未標記'}</h2>
                <div class="post-year-items">
${cards}                </div>
              </section>\n`;
  }).join('');
}

function renderProject(post) {
  const {cover, width, height, date, lines} = post.preview;
  const {name, featured, link, linkLabel, story, tools, period, github, highlight} = post.project;
  const slide = Math.max(1, post.photos.indexOf(cover) + 1);
  const albumHref = `#SIDE_PROJECT/${escapeHTML(post.id)}/${slide}`;
  const stem = basename(cover, extname(cover));
  const variants = [640, 1280].flatMap(size => {
    const src = `media/album/${stem}-${size}.webp`;
    return existsSync(join(root, src)) ? [`${escapeHTML(src)} ${size}w`] : [];
  });
  const source = variants.length
    ? `\n                    <source srcset="${variants.join(', ')}" sizes="(max-width: 700px) calc(100vw - 48px), (max-width: 1150px) 62vw, 720px" type="image/webp" />`
    : '';
  const description = lines.slice(1).map(line => line.trim()).filter(Boolean).map(escapeHTML).join('');
  const external = link
    ? `\n                    <a class="project-primary" href="${escapeHTML(link)}" target="_blank" rel="noopener noreferrer">${escapeHTML(linkLabel)} <span aria-hidden="true">↗</span></a>`
    : '';
  const storyHref = story ? escapeHTML(story) : `#SIDE_PROJECT/${escapeHTML(post.id)}/1`;
  return `              <article class="addtext project-card${featured ? ' project-featured' : ''}">
                <a class="cover-link project-frame" href="${albumHref}" aria-label="查看 ${escapeHTML(name)} 的畫面" aria-haspopup="dialog">
                  <picture>${source}
                    <img class="cover-img" src="${escapeHTML(cover)}" width="${width}" height="${height}" loading="lazy" decoding="async" data-post-id="${escapeHTML(post.id)}" alt="" />
                  </picture>
                </a>
                <div class="blocktext project-copy">
                  <p class="project-status">${escapeHTML(date)} · ${escapeHTML(period)} 站內紀錄</p>
                  <h2>${escapeHTML(name)}</h2>
                  <p class="project-description">${description}</p>
                  <p class="project-note">${escapeHTML(highlight)}</p>
                  <p class="project-tools">${tools.map(escapeHTML).join(' · ')}</p>
                  <div class="project-actions">${external}
${github ? `                    <a href="${escapeHTML(github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>` : ''}
                    <a class="project-detail" data-story="${escapeHTML(post.id)}" href="${storyHref}" aria-haspopup="dialog">製作過程 <span aria-hidden="true">→</span></a>
                  </div>
                </div>
              </article>\n`;
}

function renderHome() {
  const {articles, projects, papers, latest, link} = require('./content.js');
  const home = require('../home.json');
  const paper = home.paper ? papers.find(p=>p.slug===home.paper) : latest;
  const project = projects.find(p=>p.id===home.project);
  const pinned = home.pinnedArticles.map(slug => articles.find(a=>a.article.slug===slug));
  if (!paper || !project || pinned.some(p=>!p)) throw Error('Unknown selection in home.json');
  const stories = [...new Set([...pinned, ...articles])].slice(0,home.articleLimit).map(post=>{
    const {article, title, preview} = post;
    const image = preview.thumbnail || 'thumbnails/' + basename(preview.cover,extname(preview.cover)) + '.webp';
    const intro = article.homeExcerpt ?? preview.lines.slice(1).join('').trim();
    const iso = preview.date.match(/\d+/g).map(n=>n.padStart(2,'0')).join('-');
    return `<article class="home-story">
                <a href="articles/${escapeHTML(article.slug)}.html">
                  <picture><source srcset="${escapeHTML(image)}" type="image/webp" />
                    <img width="${preview.width}" height="${preview.height}" src="${escapeHTML(preview.cover)}" alt="" loading="lazy" decoding="async" />
                  </picture>
                  <div><time datetime="${iso}">${escapeHTML(preview.date)}</time>
                    <h3>${escapeHTML(title)}</h3>${intro?`<p>${escapeHTML(intro)}</p>`:''}
                  </div>
                </a>
              </article>`;
  }).join('\n              ');
  const cover = project.preview.cover;
  const thumb = 'media/album/' + basename(cover,extname(cover)) + '-640.webp';
  const date = new Intl.DateTimeFormat('en-US',{timeZone:'UTC',dateStyle:'medium'}).format(new Date(paper.date));
  return `          <div class="home-reading">
            <section aria-labelledby="home-reading-heading">
              <div class="home-label"><h2 id="home-reading-heading">近期文章</h2><a href="#POST">所有貼文 →</a></div>
              ${stories}
            </section>
            <div class="home-selection">
              <section lang="en" aria-labelledby="home-research">
                <div class="home-label"><h2 id="home-research">Research</h2><a href="#RESEARCH">All papers →</a></div>
                <p class="home-kicker">${home.paper?'Selected paper':'Latest preprint'} · <time datetime="${paper.date}">${date}</time></p>
                <h3>${link('research/'+paper.slug+'.html',paper.title)}</h3>
                <p class="home-byline">${escapeHTML(paper.authors.join(', '))}</p>
              </section>
              <section aria-labelledby="home-project">
                <div class="home-label"><h2 id="home-project">Selected project</h2><a href="#SIDE_PROJECT">All projects →</a></div>
                <a href="#SIDE_PROJECT" class="selected-project">
                  <img src="${escapeHTML(existsSync(join(root,thumb))?thumb:cover)}" width="560" height="319" alt="" loading="lazy" />
                  <div><h3>${escapeHTML(project.project.name)}</h3><p>${escapeHTML(project.preview.lines.slice(1).join('').trim())}</p></div>
                </a>
              </section>
            </div>
          </div>`;
}

const original = readFileSync(indexPath, 'utf8');
const homeRange = /<!-- BEGIN HOME highlights -->[\s\S]*?<!-- END HOME highlights -->/;
if (!homeRange.test(original)) throw Error('Missing HOME markers');
let updated = original.replace(homeRange, () => `<!-- BEGIN HOME highlights -->
${renderHome()}
          <!-- END HOME highlights -->`);
for (const [page, posts] of Object.entries(collections)) {
  const startMarker = `              <!-- BEGIN ${page} previews -->\n`;
  const endMarker = `              <!-- END ${page} previews -->`;
  const start = updated.indexOf(startMarker);
  const end = updated.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) throw new Error(`Missing preview markers for ${page}`);
  const visible = posts.filter(post => post.preview);
  const previews = page === 'POST' ? renderArchive(visible) : visible.map(renderProject).join('');
  updated = updated.slice(0, start + startMarker.length) + previews + updated.slice(end);
}

if (updated !== original) {
  if (process.argv.includes('--check')) {
    console.error('Run node scripts/build-previews.js to update index.html.');
    process.exitCode = 1;
  } else {
    writeFileSync(indexPath, updated);
  }
}
