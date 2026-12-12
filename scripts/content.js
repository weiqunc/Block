const {papers, talks} = require('../research/papers.json');
const {POST, SIDE_PROJECT} = require('../posts-data.js');
const articles = POST.filter(p => p.article);
const projects = SIDE_PROJECT.filter(p => p.project);
const latest = papers.filter(p => p.status === 'Preprint')
  .sort((a,b) => b.date.localeCompare(a.date) || b.arxiv.localeCompare(a.arxiv))[0];
const escape = value => String(value).replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const link = (path, label) => `<a href="${escape(path)}">${escape(label)}</a>`;
const base = 'https://weiqunc.github.io/Block/';
function metadata(path, title, text, image) {
  const description = escape(text.replace(/\s+/g,' ').trim().slice(0,180));
  return `<link rel="canonical" href="${base}${path}" />
    <meta name="description" content="${description}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${base}${path}" />
    <meta property="og:image" content="${base}${image}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script src="../theme.js"></script>
    <link rel="stylesheet" href="../theme.css" />`;
}
function related(slug, isPaper) {
  const paper = papers.find(p=>p.slug===slug);
  const course = articles.find(p=>p.article.slug===slug)?.article.courseTable;
  const essay = p => link('../articles/'+p.article.slug+'.html',p.title);
  const research = p => link('../research/'+p.slug+'.html',p.title);
  const items = [];
  if (isPaper) {
    const matches = papers.filter(p=>p!==paper && p.direction===paper.direction);
    items.push(...matches.slice(0,2).map(research));
    if (paper.slug==='weak-imcf') {
      items.push(...articles.filter(p=>p.article.courseTable).slice(0,1).map(essay));
    }
    if (!items.length) items.push(link('../index.html#RESEARCH','All papers'));
  } else {
    const reading = articles.filter(p=>p.article.slug!==slug);
    if (course) reading.sort((a,b)=>Number(!!b.article.courseTable)-Number(!!a.article.courseTable));
    items.push(...reading.slice(0,2).map(essay));
    if (course) items.push(...papers.filter(p=>p.slug==='weak-imcf').map(research));
  }
  return `<section class="related"><h2>${isPaper?'Further reading':'延伸閱讀'}</h2>
        ${items.join('\n        ')}
      </section>`;
}
module.exports = {articles, projects, latest, papers, talks, escape, link, metadata, related};
