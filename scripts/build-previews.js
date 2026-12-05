const {existsSync, readFileSync, writeFileSync} = require('node:fs');
const {basename, extname, join} = require('node:path');
const collections = require('../posts-data.js');

const root = join(__dirname, '..');
const indexPath = join(root, 'index.html');
const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\u00a0': '&nbsp;'};

function escapeHTML(value) {
  return String(value).replace(/[&<>"\u00a0]/g, char => entities[char]);
}

function renderPreview(post, archive = false) {
  const {cover, width, height, date, lines} = post.preview;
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
  const kind = archive ? (post.article ? ' post-archive-article' : ' post-archive-album') : '';
  const copy = archive
    ? renderArchiveCopy(post, articleHref)
    : `<p class="helloword">${lines.map(escapeHTML).join('<br />')}</p>`;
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
    const cards = records.map(post => renderPreview(post, true)).join('').replace(/^ {14}/gm, '                  ');
    return `              <section class="post-year-group" data-archive-year="${year}">
                <h2 class="post-year-heading">${year || '日期未標記'}</h2>
                <div class="post-year-items">
${cards}                </div>
              </section>\n`;
  }).join('');
}

const original = readFileSync(indexPath, 'utf8');
let updated = original;
for (const [page, posts] of Object.entries(collections)) {
  const startMarker = `              <!-- BEGIN ${page} previews -->\n`;
  const endMarker = `              <!-- END ${page} previews -->`;
  const start = updated.indexOf(startMarker);
  const end = updated.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) throw new Error(`Missing preview markers for ${page}`);
  const visible = posts.filter(post => post.preview);
  const previews = page === 'POST' ? renderArchive(visible) : visible.map(post => renderPreview(post)).join('');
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
