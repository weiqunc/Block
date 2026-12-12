const {metadata, related} = require('./content.js');
const {createHash} = require('node:crypto');
const {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} = require('node:fs');
const {basename, dirname, join} = require('node:path');
const MarkdownIt = require('markdown-it');
const container = require('markdown-it-container');
const footnote = require('markdown-it-footnote');
const texmath = require('markdown-it-texmath');
const katex = require('katex');
const sanitize = require('sanitize-html');
const collections = require('../posts-data.js');

const root = join(__dirname, '..');
const articles = join(root, 'articles');
const check = process.argv.includes('--check');
const markdown = new MarkdownIt({html: true, breaks: true, linkify: true, typographer: true})
  .use(footnote)
  .use(texmath, {engine: katex, delimiters: 'dollars', katexOptions: {trust: false}});
const escape = markdown.utils.escapeHtml;

for (const type of ['info', 'success', 'warning', 'danger']) {
  markdown.use(container, type, {
    render(tokens, index) {
      return tokens[index].nesting === 1 ? `<div class="article-callout ${type}">\n` : '</div>\n';
    }
  });
}
markdown.use(container, 'spoiler', {
  render(tokens, index) {
    if (tokens[index].nesting < 0) return '</details>\n';
    const label = tokens[index].info.trim().slice('spoiler'.length).trim();
    return `<details><summary>${escape(label || '展開')}</summary>\n`;
  }
});
markdown.use(container, 'derivation', {
  render(tokens, index, options, env) {
    if (tokens[index].nesting < 0) return '</div></details>\n';
    const label = tokens[index].info.trim().slice('derivation'.length).trim();
    const equation = markdown.renderInline(label || 'Derivation', env);
    const id = 'eq-' + createHash('sha256').update(label).digest('hex').slice(0,12);
    if (env.equations.has(id)) throw Error('Duplicate derivation: ' + label);
    env.equations.add(id);
    return `<details id="${id}" class="research-derivation"><summary><span class="research-derivation-formula">${equation}</span></summary>\n<div class="research-derivation-body">\n`;
  }
});

const readInlineText = markdown.inline.ruler.getRules('')[0];
markdown.inline.ruler.at('text', (state, silent) => {
  const limit = state.posMax;
  const marker = state.src.indexOf('||', state.pos);
  if (marker === state.pos) return false;
  if (marker > state.pos && marker < limit) state.posMax = marker;
  try {
    return readInlineText(state, silent);
  } finally {
    state.posMax = limit;
  }
});
markdown.inline.ruler.before('emphasis', 'article_spoiler', (state, silent) => {
  if (!state.src.startsWith('||', state.pos)) return false;
  const start = state.pos + 2;
  const end = state.src.indexOf('||', start);
  if (end <= start || end + 2 > state.posMax || state.src.slice(start, end).includes('\n')) return false;
  if (!silent) state.push('article_spoiler', 'label', 0).content = state.src.slice(start, end);
  state.pos = end + 2;
  return true;
});
markdown.renderer.rules.article_spoiler = (tokens, index, options, env) => (
  `<label class="article-inline-spoiler"><input type="checkbox" aria-label="顯示隱藏文字" /><span>${markdown.renderInline(tokens[index].content, env)}</span></label>`
);
markdown.core.ruler.after('replacements', 'hackmd-dashes', state => {
  for (const block of state.tokens) {
    for (const token of block.children || []) {
      if (token.type === 'text') token.content = token.content.replace(/(?<!-)----(?!-)/g, '––');
    }
  }
});

for (const type of [...texmath.inlineRuleNames, ...texmath.blockRuleNames]) {
  markdown.renderer.rules[type] = (tokens, index, options, env) => {
    const token = tokens[index];
    const displayMode = type !== 'math_inline';
    const rendered = katex.renderToString(token.content, {displayMode, trust: false});
    const label = type === 'math_block_eqno' ? `<span>(${escape(token.info)})</span>` : '';
    const tag = type.startsWith('math_block') ? 'p' : 'span';
    const math = displayMode ? `<${tag} class="article-equation">${rendered}${label}</${tag}>` : rendered;
    return `<span data-article-math="${env.math.push(math) - 1}"></span>`;
  };
}

function normalizeDocument(source) {
  return source.replace(/^\uFEFF/, '').replace(/^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, '');
}

function imageSource(src, original) {
  const url = new URL(src, original);
  if (url.hostname !== 'hackmd.io' || !/^\/_uploads\/[\w-]+\.(?:png|jpe?g|webp|gif)$/i.test(url.pathname)) {
    return url.href;
  }
  const name = basename(url.pathname);
  if (!existsSync(join(articles, 'images', name))) throw new Error(`Missing article image: ${name}`);
  return `images/${name}`;
}

function renderArticle(markdownText, original) {
  const env = {math: [], equations: new Set()};
  const intermediate = markdown.render(normalizeDocument(markdownText), env);
  const clean = sanitize(intermediate, {
    allowedTags: [...sanitize.defaults.allowedTags, 'img', 'center', 'details', 'summary', 'label', 'input'],
    allowedAttributes: {
      '*': ['id', 'class'],
      a: ['href', 'title', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding'],
      div: ['style'],
      span: ['style', 'data-article-math'],
      th: ['style', 'colspan', 'rowspan'],
      td: ['style', 'colspan', 'rowspan'],
      ol: ['start'],
      input: [{name: 'type', values: ['checkbox']}, 'aria-label']
    },
    allowedStyles: {
      '*': {'text-align': [/^(?:left|center|right)$/]},
      div: {padding: [/^\d+(?:px|%)$/]},
      span: {color: [/^(?:green|#[\da-f]{3,8})$/i]}
    },
    allowedSchemes: ['https', 'http', 'mailto'],
    transformTags: {
      a(tagName, attributes) {
        const href = attributes.href;
        if (original && href && !href.startsWith('#')) attributes.href = new URL(href, original).href;
        return {tagName, attribs: attributes};
      },
      img(tagName, attributes) {
        if (original && attributes.src) attributes.src = imageSource(attributes.src, original);
        return {tagName, attribs: {...attributes, loading: 'lazy', decoding: 'async'}};
      }
    }
  });
  const {body: anchored, headings} = articleHeadings(clean);
  const body = anchored.replace(/<span data-article-math="(\d+)"><\/span>/g, (placeholder, index) => env.math[index] || placeholder);
  return {body, headings, hasMath: env.math.length > 0};
}

function articleHeadings(html) {
  const headings = [];
  const usedIds = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(match => markdown.utils.unescapeAll(match[1])));
  // At this point both Markdown and embedded HTML headings have passed through the sanitizer.
  const body = html.replace(/<h([2-4])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g, (heading, level, attrs = '', content) => {
    const label = markdown.utils.unescapeAll(sanitize(content, {allowedTags: [], allowedAttributes: {}})).replace(/\s+/g, ' ').trim();
    if (!label) return heading;
    const existingId = attrs.match(/\sid="([^"]+)"/)?.[1];
    const slug = label.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    const base = `section-${slug || level}`;
    let id = existingId ? markdown.utils.unescapeAll(existingId) : base;
    if (!existingId) {
      for (let suffix = 2; usedIds.has(id); suffix++) id = `${base}-${suffix}`;
      usedIds.add(id);
    }
    headings.push({level: Number(level), id, label});
    return existingId ? heading : `<h${level}${attrs} id="${escape(id)}">${content}</h${level}>`;
  });
  return {body, headings};
}

function articleOutline(headings) {
  const baseLevel = Math.min(...headings.map(heading => heading.level));
  const links = headings.map(({level, id, label}) => (
    `          <li class="article-outline-level-${level - baseLevel}"><a href="#${encodeURIComponent(id)}">${escape(label)}</a></li>`
  )).join('\n');
  return `<nav aria-label="跳到章節">\n        <ul>\n${links}\n        </ul>\n      </nav>`;
}

function page(post, rendered) {
  const {article, title} = post;
  const original = article.sourceRequiresAccess
    ? ''
    : `\n        <a href="${escape(article.source)}" target="_blank" rel="noopener noreferrer">HackMD 原文</a>`;
  const mathCSS = rendered.hasMath ? '\n    <link rel="stylesheet" href="katex/katex.min.css" />' : '';
  const articleClass = article.courseTable ? 'article-body course-table' : 'article-body';
  const outline = rendered.headings.length ? articleOutline(rendered.headings) : '';
  const desktopOutline = outline ? `\n      <aside class="article-outline article-outline-desktop">
        <h2>文章目錄</h2>
        <button type="button" class="article-resume" hidden>繼續上次閱讀</button>
        ${outline}
      </aside>` : '';
  return `<!doctype html>
<html lang="zh-Hant">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="Content-Security-Policy" content="script-src 'self'; object-src 'none'; base-uri 'none'" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <title>${escape(title)} | Block</title>
    <link rel="stylesheet" href="../style.css" />
    <link rel="stylesheet" href="article.css" />${mathCSS}
    ${metadata('articles/'+article.slug+'.html',title,post.preview.lines.slice(1).join('').trim() || title+' · Wei-Chun Chen · NTU Math','social/'+article.slug+'.png')}
    <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
    <script defer src="reading.js"></script>
  </head>
  <body class="article-page">
    <header class="article-header">
      <a class="site-name" href="../index.html#HOME">Wei-Chun Chen</a>
      <nav aria-label="文章導覽">
        <a href="../index.html#POST">返回 POST</a>${original}
      </nav>
    </header>
    <main class="article-shell${outline ? ' article-with-outline' : ''}">${desktopOutline}
      <div class="article-main">
        <button type="button" class="article-resume article-resume-inline" hidden>繼續上次閱讀</button>
        <article class="${articleClass}" data-article="${escape(article.slug)}">
${rendered.body}
        </article>\n        ${related(article.slug, false)}
      </div>
    </main>
  </body>
</html>\n`;
}

function output(file, data) {
  const next = Buffer.from(data);
  if (existsSync(file) && readFileSync(file).equals(next)) return;
  if (check) {
    console.error(`Out of date: ${file.slice(root.length + 1)}`);
    process.exitCode = 1;
    return;
  }
  mkdirSync(dirname(file), {recursive: true});
  writeFileSync(file, next);
}

function copyMathAssets() {
  const distribution = dirname(require.resolve('katex'));
  const vendor = join(articles, 'katex');
  const css = readFileSync(join(distribution, 'katex.min.css'), 'utf8');
  const modernCSS = css.replace(/,url\(fonts\/[^)]+\.(?:woff|ttf)\) format\("[^"]+"\)/g, '');
  output(join(vendor, 'katex.min.css'), modernCSS);
  output(join(vendor, 'LICENSE'), readFileSync(join(distribution, '..', 'LICENSE')));
  for (const font of readdirSync(join(distribution, 'fonts')).filter(file => file.endsWith('.woff2'))) {
    output(join(vendor, 'fonts', font), readFileSync(join(distribution, 'fonts', font)));
  }
}

function buildArticles() {
  let hasMath = false;
  for (const post of collections.POST.filter(post => post.article)) {
    const {slug, source} = post.article;
    const markdownText = readFileSync(join(articles, '_source', `${slug}.md`), 'utf8');
    const rendered = renderArticle(markdownText, source);
    hasMath ||= rendered.hasMath;
    output(join(articles, `${slug}.html`), page(post, rendered));
  }
  if (hasMath) copyMathAssets();
}

if (require.main === module) buildArticles();
module.exports = {renderArticle, copyMathAssets};
