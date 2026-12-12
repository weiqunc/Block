const {existsSync, readFileSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
const {renderArticle, copyMathAssets} = require('./build-articles.js');
const {directions, papers, talks} = require('../research/papers.json');

const root = join(__dirname, '..');
const research = join(root, 'research');
const check = process.argv.includes('--check');
const dateFormatter = new Intl.DateTimeFormat('en', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC'
});
const byDate = (a, b) => b.date.localeCompare(a.date) || b.arxiv.localeCompare(a.arxiv);
const ordered = [...papers].sort(byDate);
const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
const escape = value => String(value).replace(/[&<>"']/g, character => entities[character]);
const publicLink = (href, label) => `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
const arxivLink = (paper, type) => `https://arxiv.org/${type}/${paper.arxiv}`;
const paperLink = (paper, prefix = 'research/') => `${prefix}${paper.slug}.html`;
const time = value => `<time datetime="${escape(value)}">${dateFormatter.format(new Date(value))}</time>`;

const {metadata, related} = require('./content.js');
const {interactive, demoTitle} = require('./models.js');
const notes = new Map();
const local = existsSync(join(root,'.local-preview'));
const localFiles = local ? JSON.parse(readFileSync(join(root,'.local-preview'),'utf8')) : {};
if (local && (process.env.CI || existsSync(join(root,'.git')))) throw Error('A private preview cannot be built in Git or CI.');

function quickLinks(paper) {
  const base = paperLink(paper);
  const links = notes.get(paper.slug).headings.filter(h => h.level===2)
    .map(h=>`<a href="${base}#${encodeURIComponent(h.id)}">${escape(h.label)}</a>`);
  if (demoTitle(paper.slug)) links.push(`<a href="${base}#interactive">Interactive</a>`);
  if (talks.some(t=>t.paper===paper.slug && t.slides)) links.push(`<a href="${base}#paper-slides">Slides</a>`);
  links.push(publicLink(arxivLink(paper,'pdf'),'PDF'));
  return `<div class="paper-shortcuts">${links.join(' ')}</div>`;
}

function outline(authored) {
  const links = authored.headings.filter(h=>h.level<=3).map(h=>
    `<a class="depth-${h.level}" href="#${encodeURIComponent(h.id)}">${escape(h.label)}</a>`);
  return `<aside class="proof-outline"><nav aria-label="Proof outline">
          <strong>Proof outline</strong>
          ${links.join('\n          ')}
          <a href="#paper-resources">Paper</a>
        </nav></aside>`;
}
const readerActions = `<div class="reader-actions" hidden>
          <button type="button" id="resumeProof" hidden>Resume reading</button>
          <button type="button" id="expandProof">Expand all</button>
          <button type="button" id="collapseProof">Collapse all</button>
          <button type="button" id="splitProof" aria-pressed="false">Split view</button>
        </div>`;

function validateCatalog() {
  const slugs = new Set();
  const identifiers = new Set();
  for (const paper of papers) {
    const {slug, arxiv, date, direction} = paper;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slugs.has(slug)) {
      throw new Error(`Invalid research slug: ${slug}`);
    }
    if (!/^\d{4}\.\d{4,5}v[1-9]\d*$/.test(arxiv) || identifiers.has(arxiv.split('v')[0])) {
      throw new Error(`Invalid or duplicated arXiv identifier: ${arxiv}`);
    }
    if (!Object.hasOwn(directions, direction) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error(`Invalid research direction or date: ${slug}`);
    }
    slugs.add(slug);
    identifiers.add(arxiv.split('v')[0]);
  }
  for (const talk of talks) {
    if (!slugs.has(talk.paper) || new URL(talk.url).protocol !== 'https:') {
      throw new Error(`Invalid research talk: ${talk.event}`);
    }
    if (talk.slides && (!/^[a-z0-9-]+\.pdf$/.test(talk.slides) ||
        !existsSync(join(research, 'files', talk.slides)))) {
      throw new Error(`Invalid slide PDF: ${talk.slides}`);
    }
  }
}

function renderGroup(direction, title) {
  const records = ordered.filter(paper => paper.direction === direction);
  if (!records.length) return '';
  const rows = records.map(paper => `
                <li>
                  <p class="research-meta">${time(paper.date)} <span>${escape(paper.status)}</span></p>
                  <h3><a href="${paperLink(paper)}">${escape(paper.title)}</a></h3>
                  <p class="research-authors">${escape(paper.authors.join(', '))}</p>
                  ${quickLinks(paper)}
                </li>`).join('');
  return `
            <section class="research-group" aria-labelledby="direction-${direction}">
              <h2 id="direction-${direction}">${escape(title)}</h2>
              <ul class="research-list">${rows}
              </ul>
            </section>`;
}

function renderTalks() {
  if (!talks.length) return '';
  const rows = talks.map(talk => {
    const paper = papers.find(entry => entry.slug === talk.paper);
    return `
                <li>
                  <p class="research-meta">${time(talk.date)}</p>
                  <h3><a href="${paperLink(paper)}">${escape(paper.title)}</a></h3>
                  <p class="research-authors">${publicLink(talk.url, talk.event)}${talk.slides?` · <a href="${paperLink(paper)}#paper-slides">Slides</a>`:''}</p>
                </li>`;
  }).join('');
  return `
            <section class="research-group" aria-labelledby="research-talks">
              <h2 id="research-talks">Talks</h2>
              <ul class="research-list">${rows}
              </ul>
            </section>`;
}

function renderIndex() {
  const latest = ordered.find(paper => paper.status === 'Preprint');
  const feature = latest ? `
            <aside class="research-latest" aria-labelledby="research-latest-title">
              <h2 id="research-latest-title">Latest preprint</h2>
              <a href="${paperLink(latest)}">${escape(latest.title)}</a>
              ${time(latest.date)}
            </aside>` : '';
  return `
          <div class="research-heading">
            <div>
              <h1>Research</h1>
              <p>Wei-Chun Chen · National Taiwan University</p>
            </div>${feature}
          </div>
          <div class="research-groups">
            ${Object.entries(directions).map(([key, title]) => renderGroup(key, title)).join('').trimStart()}${renderTalks()}
          </div>
`;
}

function authoredSections(source) {
  const headings = ['Overview', 'Mathematics', 'Related Materials'];
  const blocks = source.replace(/\r\n/g, '\n').split(/^## (Overview|Mathematics|Related Materials)[ \t]*$/m);
  if (blocks[0].trim() || blocks.length !== 7 || !headings.every((heading, index) => blocks[1 + index * 2] === heading)) {
    throw new Error('Use the Overview, Mathematics and Related Materials headings from the research template.');
  }
  return headings.flatMap((heading, index) => {
    const content = blocks[2 + index * 2].replace(/<!--[\s\S]*?-->/g, '').trim();
    const hasBody = content.split('\n').some(line =>
      line.trim() && !/^ {0,3}#{1,6}(?:[ \t]|$)/.test(line)
    );
    return hasBody ? [`## ${heading}\n\n${content}`] : [];
  }).join('\n\n');
}

function bibtex(paper) {
  const year = paper.date.slice(0, 4);
  const title = paper.title.replace(/–/g, '--');
  return `@misc{chen${year}-${paper.slug},
  author = {${paper.authors.join(' and ')}},
  title = {{${title}}},
  year = {${year}},
  eprint = {${paper.arxiv}},
  archivePrefix = {arXiv},
  primaryClass = {${paper.category}},
  url = {${arxivLink(paper, 'abs')}}
}`;
}

function renderPdfPreview(url, title) {
  return `<iframe
          class="research-pdf-preview"
          src="${escape(`${url}#view=FitH&navpanes=0`)}"
          title="${escape(title)}"
          loading="lazy"
          referrerpolicy="no-referrer"
        ></iframe>`;
}

function renderSlides(paperTalks) {
  const decks = paperTalks.filter(talk => talk.slides);
  if (!decks.length) return '';
  const previews = decks.map(talk => {
    const url = `files/${talk.slides}`;
    const link = publicLink(url, decks.length === 1 ? 'Open slides PDF' : `Open ${talk.event} slides PDF`);
    return `
        <div class="research-resource-links">
          ${link}
        </div>
        ${renderPdfPreview(url, `Slides PDF preview — ${talk.event}`)}`;
  }).join('');
  return `
      <section class="research-paper-resources" id="paper-slides" aria-labelledby="paper-slides-title">
        <h2 id="paper-slides-title">Slides</h2>${previews}
      </section>`;
}

function renderPaper(paper, authored) {
  const math = authored.hasMath ? '\n    <link rel="stylesheet" href="../articles/katex/katex.min.css" />' : '';
  const model = interactive(paper.slug);
  const withNotes = !!authored.body.trim();
  const pdfUrl = arxivLink(paper, 'pdf');
  const draft = localFiles[paper.slug];
  const privatePdf = draft?.pdf ? require('node:url').pathToFileURL(draft.pdf).href : null;
  const heading = draft?.title || paper.title;
  const paperTalks = talks.filter(talk => talk.paper === paper.slug);
  const eventLinks = paperTalks.map(talk => publicLink(talk.url, talk.event));
  const slides = renderSlides(paperTalks);
  const frameSources = privatePdf ? "'self' file:" : slides ? "'self' https://arxiv.org" : 'https://arxiv.org';
  const sourceLinks = [
    privatePdf ? publicLink(privatePdf, 'Local PDF') : '',
    publicLink(arxivLink(paper, 'abs'), 'arXiv'), publicLink(pdfUrl, privatePdf ? 'Public PDF' : 'PDF'),
    slides ? '<a href="#paper-slides">Slides</a>' : '', ...eventLinks
  ].filter(Boolean).join('\n          ');
  const body = authored.body.trim()
    ? `\n      <div class="article-body research-paper-notes">\n${authored.body}      </div>` : '';
  const sectionLinks = authored.headings.filter(({level}) => level === 2)
    .map(({id, label}) => `<a href="#${encodeURIComponent(id)}">${escape(label)}</a>`);
  if (model) sectionLinks.push('<a href="#interactive">Interactive</a>');
  if (slides) sectionLinks.push('<a href="#paper-slides">Slides</a>');
  const navigation = sectionLinks.length ? `
        <nav class="research-resource-links" aria-label="Sections in this paper">
          ${sectionLinks.join('\n          ')}
          <a href="#paper-resources">Paper</a>
        </nav>` : '';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="Content-Security-Policy" content="script-src 'self'; object-src 'none'; base-uri 'none'; frame-src ${frameSources}" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <title>${escape(heading)} | Research | Block</title>
    <link rel="stylesheet" href="../style.css" />
    <link rel="stylesheet" href="../articles/article.css" />
    <link rel="stylesheet" href="../research.css" />${math}
    ${metadata('research/'+paper.slug+'.html',paper.title,paper.title+' · '+paper.authors.join(', ')+' · arXiv '+paper.arxiv,'social/'+paper.slug+'.png')}
    <meta name="robots" content="${local?'noindex,nofollow':'index,follow'}" />
    <script defer src="reader.js"></script>${model?'\n    <script defer src="geometry.js"></script>':''}
    <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
  </head>
  <body class="article-page research-paper-page">
    <header class="article-header">
      <a class="site-name" href="../index.html#HOME">Wei-Chun Chen</a>
      <nav aria-label="Paper navigation">
        <a href="../index.html#RESEARCH">Back to Research</a>
      </nav>
    </header>
    <main class="research-paper" data-paper="${paper.slug}" data-version="${paper.arxiv}${local?'-preview':''}">
${withNotes ? '      ' + outline(authored) : ''}
      <div class="paper-column">
      <div class="research-paper-heading">
        <p class="research-paper-direction">${escape(directions[paper.direction])}</p>
        <h1>${escape(heading)}</h1>
        <p class="research-paper-authors">${escape(paper.authors.join(', '))}</p>
        <p class="research-meta">${draft ? '<span>Local draft</span> <span>Public version · arXiv:'+escape(paper.arxiv)+'</span>' : time(paper.date)+' <span>'+escape(paper.status)+'</span> <span>arXiv:'+escape(paper.arxiv)+'</span>'}</p>${navigation}
${withNotes ? '        ' + readerActions : ''}
      </div>${body}
${model ? '      ' + model : ''}
      <section class="research-paper-resources" aria-labelledby="paper-resources">
        <h2 id="paper-resources">Paper</h2>
        <div class="research-resource-links">
          ${sourceLinks}
        </div>
        <details class="research-bibtex" id="bibtex">
          <summary>${draft?'BibTeX · public version':'BibTeX'}</summary>
          <pre><code>${escape(bibtex(paper))}</code></pre>
        </details>
        ${renderPdfPreview(privatePdf || pdfUrl, `PDF preview — ${heading}`)}
      </section>${slides}
      ${related(paper.slug,true)}
      </div>
    </main>
  </body>
</html>
`;
}

function output(file, content) {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return;
  if (check) {
    console.error(`Out of date: ${file.slice(root.length + 1)}`);
    process.exitCode = 1;
  } else {
    writeFileSync(file, content);
  }
}

validateCatalog();
let hasMath = false;
for (const paper of papers) {
  const source = readFileSync(join(research, '_source', `${paper.slug}.md`), 'utf8');
  if (!local && /<!--\s*local-only\s*-->|Local preview of/i.test(source)) throw Error(`Private draft: ${paper.slug}`);
  const authored = renderArticle(authoredSections(source));
  notes.set(paper.slug,authored);
  hasMath ||= authored.hasMath;
}
for (const paper of papers) {
  output(join(research, `${paper.slug}.html`), renderPaper(paper, notes.get(paper.slug)));
}
if (hasMath) copyMathAssets();

const index = join(root, 'index.html');
const html = readFileSync(index, 'utf8');
const begin = '          <!-- BEGIN RESEARCH LIBRARY -->';
const end = '          <!-- END RESEARCH LIBRARY -->';
const start = html.indexOf(begin);
const finish = html.indexOf(end, start + begin.length);
if (start === -1 || finish === -1) throw new Error('Research markers are missing from index.html.');
output(index, html.slice(0, start + begin.length) + renderIndex() + html.slice(finish));
