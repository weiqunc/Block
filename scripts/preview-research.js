// Always build in a fresh directory outside the checkout. No draft is staged or served.
const {copyFileSync, cpSync, realpathSync, mkdtempSync, writeFileSync, existsSync} = require('node:fs');
const {join, basename, delimiter, sep} = require('node:path');
const {tmpdir} = require('node:os');
const {execFileSync} = require('node:child_process');
const {papers} = require('./content.js');
const root = realpathSync(join(__dirname,'..'));
const [source, pdf] = process.argv.slice(2);
if (!source || !source.endsWith('.md')) throw Error('Provide an external <paper-slug>.md and optionally a local PDF.');
const slug = basename(source,'.md');
if (!papers.some(p=>p.slug===slug)) throw Error('Choose an existing paper slug.');
const external = value => {
  const file = realpathSync(value);
  if (file===root || file.startsWith(root+sep)) throw Error('Use a path outside the project.');
  return file;
};
const draft = external(source);
const preview = mkdtempSync(join(external(tmpdir()), 'block-local-'));
const data = {title: process.env.PREVIEW_TITLE, pdf: pdf ? external(pdf) : undefined};
if (data.pdf && !/\.pdf$/i.test(data.pdf)) throw Error('Expected a PDF.');
writeFileSync(join(preview,'.local-preview'),JSON.stringify({[slug]:data}));
for (const name of ['scripts','index.html','research','articles','style.css','theme.css','theme.js','research.css','favicon.svg',
  'main.js','posts-data.js','post-archive.js','post-archive.css','project-showcase.css','album.js','home.css','home.json','media','thumbnails','social']) {
  if (existsSync(join(root,name))) cpSync(join(root,name),join(preview,name),{recursive:true,dereference:true});
}
copyFileSync(draft,join(preview,'research/_source',slug+'.md'));
const NODE_PATH = [join(root,'node_modules'),process.env.NODE_PATH].filter(Boolean).join(delimiter);
execFileSync(process.execPath,[join(preview,'scripts/build-research.js')],{cwd:preview,stdio:'inherit',env:{...process.env,NODE_PATH}});
console.log(join(preview,'research',slug+'.html'));
