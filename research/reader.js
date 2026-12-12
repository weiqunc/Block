(() => {
  const paper = document.querySelector('.research-paper');
  const notes = paper.querySelector('.research-paper-notes');
  const rows = [...paper.querySelectorAll('details.research-derivation')];
  const key = `block:proof:${paper.dataset.paper}:${paper.dataset.version}`;
  const actions = paper.querySelector('.reader-actions');
  const split = document.getElementById('splitProof');
  const wide = matchMedia('(min-width: 1120px)');
  const resume = document.getElementById('resumeProof');
  const resources = document.querySelector('#paper-resources').parentElement;
  const close = document.createElement('button');
  const blocks = notes ? [...notes.children] : [];
  const outline = [...paper.querySelectorAll('.proof-outline a')].map(link=>({
    link, target:document.getElementById(decodeURIComponent(link.hash.slice(1)))
  }));
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  let position = saved?.position;
  let timer;
  let writeQueued = false;
  function queueStore() {
    if (writeQueued) return;
    writeQueued = true;
    requestAnimationFrame(()=>{writeQueued=false;store();});
  }
  function store() {
    const open = rows.filter(row=>row.open).map(row=>row.id);
    try { localStorage.setItem(key,JSON.stringify({open,position})); } catch {}
  }
  function remember() {
    clearTimeout(timer);
    const block = blocks.findLast(el=>el.getBoundingClientRect().top<=90 && el.offsetHeight);
    if (!block || notes.getBoundingClientRect().bottom<80) return;
    const offset = (90-block.getBoundingClientRect().top)/block.offsetHeight;
    position = {id:block.id,index:blocks.indexOf(block),offset:Math.min(offset,1)};
    store();
  }
  function moveTo(el, offset=0) {
    scrollBy({top:el.getBoundingClientRect().top+offset*el.offsetHeight-90,behavior:'instant'});
  }
  function showHash() {
    let target;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return; }
    if (!target) return;
    if (resources.contains(target) && split) setSplit(false);
    if (target.matches('details')) target.open = true;
    if (target.matches('details, [id^="section-"], #paper-resources, #paper-slides, #interactive')) {
      requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
    }
  }
  function setSplit(on) {
    const anchor = blocks.find(b=>b.getBoundingClientRect().bottom>95);
    const top = anchor?.getBoundingClientRect().top;
    paper.classList.toggle('split',on && wide.matches);
    split.setAttribute('aria-pressed',String(paper.classList.contains('split')));
    if (anchor && top<100) scrollBy(0,anchor.getBoundingClientRect().top-top);
  }
  for (const [i,row] of rows.entries()) {
    if (Array.isArray(saved?.open) && saved.open.includes(row.id)) row.open=true;
    const copy = document.createElement('a');
    copy.className = 'equation-copy';
    copy.href = '#' + row.id;
    copy.textContent = 'Copy link';
    copy.setAttribute('aria-label',`Copy link to equation ${i+1}`);
    copy.addEventListener('click',async event=>{
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      try {
        await navigator.clipboard.writeText(copy.href);
        copy.textContent = 'Copied';
        setTimeout(()=>{ copy.textContent='Copy link'; },2000);
      } catch {
        location.hash = row.id;
        copy.textContent = 'Copy the address above';
      }
    });
    row.querySelector('.research-derivation-body').prepend(copy);
    row.addEventListener('toggle',queueStore);
  }
  if (actions) {
    actions.hidden = false;
    for (const [id,open] of [['expandProof',true],['collapseProof',false]]) {
      const button = document.getElementById(id);
      button.hidden = !rows.length;
      button.addEventListener('click',()=>{
        rows.forEach(row=>{row.open=open;});
        if (!open && location.hash.startsWith('#eq-')) history.replaceState(null,'',location.pathname+location.search);
        store();
      });
    }
    const marker = position && (document.getElementById(position.id) || blocks[position.index]);
    if (marker && !location.hash && Number.isFinite(position.offset)) {
      const offset = position.offset;
      resume.hidden = false;
      resume.addEventListener('click',()=>{
        resume.hidden = true;
        moveTo(marker,offset);
        marker.tabIndex=-1;
        marker.focus({preventScroll:true});
      });
    }
    split.addEventListener('click',()=>setSplit(!paper.classList.contains('split')));
    close.textContent = 'Close split';
    close.type = 'button';
    close.className = 'close-split';
    close.addEventListener('click',()=>{setSplit(false); split.focus({preventScroll:true});});
    resources.prepend(close);
    wide.addEventListener('change',()=>{if (!wide.matches) setSplit(false);});
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && paper.classList.contains('split')) setSplit(false);});
    function highlight() {
      const active = outline.findLast(({target})=>target && target.getBoundingClientRect().top <= 110);
      for (const item of outline) {
        if (item===active) item.link.setAttribute('aria-current','location');
        else item.link.removeAttribute('aria-current');
      }
    }
    let queued = false;
    addEventListener('scroll', ()=>{
      if (!queued) requestAnimationFrame(()=>{ highlight(); queued=false; });
      queued=true;
      clearTimeout(timer);
      timer=setTimeout(remember,200);
    },{passive:true});
    addEventListener('pagehide',()=>{remember();store();});
    highlight();
  }
  addEventListener('hashchange',showHash);
  showHash();
})();
