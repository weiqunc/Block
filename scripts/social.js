// Optional local regeneration of the static share cards. Only the catalog is used.
const {chromium} = require('playwright');
const {mkdirSync} = require('node:fs');
const {join} = require('node:path');
const {articles, papers, escape} = require('./content.js');
const dir = join(__dirname,'../social');
async function generate() {
  mkdirSync(dir,{recursive:true});
  const cards = [
    ['home','Wei-Chun Chen','Mathematics · National Taiwan University','Research / Journal / Projects'],
    ...papers.map(p=>[p.slug,p.title,p.authors.join(', '),'Research / arXiv '+p.arxiv]),
    ...articles.map(p=>[p.article.slug,p.title,'陳偉群 · Wei-Chun Chen','Post / '+p.preview.date])
  ];
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined});
  try {
    const tab = await browser.newPage({viewport:{width:1200,height:630}});
    await tab.route(/^https?:/,route=>route.abort());
    for(const [slug,title,byline,section] of cards) {
      await tab.setContent(`<!doctype html><style>
        *{margin:0} body{font:27px Arial,sans-serif;background:#f4f4ee;color:#202923;height:630px;box-sizing:border-box;padding:60px 78px;display:flex;flex-direction:column;justify-content:space-between}
        header,footer{display:flex;align-items:center;justify-content:space-between;color:#395544}
        header{border-bottom:2px solid #a5b3aa;padding-bottom:24px} header b{color:#1b241e}
        h1{font:600 ${title.length>64?62:78}px/1.1 Georgia,serif;letter-spacing:-.035em;text-wrap:balance}
        footer{font-size:24px} i{font:italic 28px Georgia}
        </style><header><b>Wei-Chun Chen</b> ${escape(section)}</header><h1>${escape(title)}</h1><footer>${escape(byline)}<i>Block</i></footer>`);
      if (await tab.evaluate(()=>document.documentElement.scrollHeight>630)) throw Error('Card overflow '+slug);
      await tab.screenshot({path:join(dir,slug+'.png')});
    }
  } finally { await browser.close(); }
}
generate().catch(e=>{console.error(e);process.exitCode=1;});
