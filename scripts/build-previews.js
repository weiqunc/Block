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
  const {cover, width, height, date, lines} = post.preview;
  const stem = basename(cover, extname(cover));
  const thumbnail = `thumbnails/${stem}.webp`;
  const source = existsSync(join(root, thumbnail))
    ? `\n                  <source srcset="${escapeHTML(thumbnail)}" type="image/webp" />`
    : '';
  return `              <div class="addtext">
                <picture>${source}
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
                </picture>
                <div class="blocktext">
                  <p class="helloword">${lines.map(escapeHTML).join('<br />')}</p>
                  <p class="date">${escapeHTML(date)}</p>
                </div>
              </div>\n`;
}

const original = readFileSync(indexPath, 'utf8');
let updated = original;
for (const [page, posts] of Object.entries(collections)) {
  const startMarker = `              <!-- BEGIN ${page} previews -->\n`;
  const endMarker = `              <!-- END ${page} previews -->`;
  const start = updated.indexOf(startMarker);
  const end = updated.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) throw new Error(`Missing preview markers for ${page}`);
  const previews = posts.filter(post => post.preview).map(renderPreview).join('');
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
