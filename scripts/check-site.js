const {readFileSync, existsSync} = require('node:fs');
const {dirname, join} = require('node:path');
const assert = require('node:assert/strict');
const {POST,SIDE_PROJECT} = require('../posts-data.js');
const {papers, articles} = require('./content.js');
const root = join(__dirname,'..');
const files = ['index.html', ...articles.map(a=>'articles/'+a.article.slug+'.html'),...papers.map(p=>'research/'+p.slug+'.html')];
const ids = new Map();
const links = [];
for (const name of files) {
  const html = readFileSync(join(root,name),'utf8');
  assert(!/class="katex-error"|data-article-math=|file:\/\/|Local preview of|<span>Local draft<\/span>/i.test(html), 'Failed math or local content in '+name);
  if (name==='index.html') {
    assert(!/bibtex/i.test(html), 'Keep citations on the paper pages.');
  } else if (name.startsWith('research/')) {
    assert(html.includes('id="bibtex"'), 'Missing BibTeX in '+name);
    assert.equal(html.includes('id="interactive"'), name==='research/first-heisenberg-isoperimetry.html', 'Unexpected model placement in '+name);
  }
  const pageIds = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(pageIds).size,pageIds.length, 'Duplicate id in '+name);
  ids.set(name,new Set(pageIds));
  for (const m of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) links.push([name,m[1]]);
  for (const m of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const option of m[1].split(',')) links.push([name,option.trim().split(/\s+/)[0]]);
  }
  const image=html.match(/property="og:image" content="https:\/\/weiqunc.github.io\/Block\/([^"]+)"/)?.[1];
  assert(image && existsSync(join(root,image)),'Missing share image for '+name);
}
for (const [from,link] of links) {
  if (/^(?:https?:|mailto:|data:|\/\/)/.test(link)) continue;
  const [path,fragment] = link.split('#');
  const target = path ? join(dirname(from),decodeURIComponent(path)) : from;
  assert(existsSync(join(root,target)),`${from} → ${target}`);
  if (fragment && ids.has(target)) {
    const [id,item,slide]=decodeURIComponent(fragment).split('/');
    assert(ids.get(target).has(id),`${from} → ${link}`);
    if(item) {
      const post = ({POST,SIDE_PROJECT})[id]?.find(p=>p.id===item);
      assert(post?.photos?.[Number(slide)-1], 'Broken album link '+link);
    }
  }
}
for (const group of [POST,SIDE_PROJECT]) {
  assert(new Set(group.map(p=>p.id)).size===group.length);
  for(const post of group) {
    assert(post.preview,'Unlisted post found in website data');
    for(const src of post.photos||[]) assert(existsSync(join(root,src.split('/').pop())),src);
  }
}
if (process.env.CI || existsSync(join(root,'.git'))) {
  assert(!existsSync(join(root,'.local-preview')),'Local-only preview');
  for(const p of ['index 2.html','main 2.js','style 2.css']) assert(!existsSync(join(root,p)),'Legacy file '+p);
}
console.log(`Checked ${files.length} pages, ${links.length} links and media references.`);
