function setupAlbum({modal, modalSlider, slideStage, changeSlide, sourcesFor}) {
  const grid = document.getElementById('albumThumbs');
  const gridButton = document.getElementById('albumGrid');
  const expand = document.getElementById('albumExpand');
  const others = [slideStage, ...modalSlider.querySelectorAll('.arrow, .indicators, .original-slide-link')];
  let index = 0;
  let photos = [], videos = [];
  let timer;
  let resumeVideo;
  const expanded = () => modal.classList.contains('immersive');
  function setGrid(open) {
    if (open && !grid.childElementCount) {
      photos.forEach((file, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', `${videos[i]?'影片':'照片'} ${i+1}`);
        const label = document.createElement('span');
        label.textContent = (videos[i] ? '▶ ' : '') + (i + 1);
        if (videos[i]) {
          button.className = 'video-tile';
        } else {
          const image = new Image();
          image.alt = '';
          image.loading = 'lazy';
          image.src = sourcesFor(file,false)[0].src;
          button.append(image);
        }
        button.append(label);
        button.addEventListener('click', () => { setGrid(false); changeSlide(i); });
        grid.append(button);
      });
    }
    grid.hidden = !open;
    gridButton.setAttribute('aria-expanded', String(open));
    others.forEach(el=>{el.inert = open;});
    if (open) {
      const video = slideStage.querySelector('video:not([hidden])');
      resumeVideo = video && !video.paused ? video : null;
      video?.pause();
      grid.children[index].setAttribute('aria-current','true');
      grid.children[index].focus();
    } else {
      if (resumeVideo && resumeVideo.isConnected && !resumeVideo.hidden) resumeVideo.play().catch(()=>{});
      resumeVideo = null;
      if (grid.contains(document.activeElement)) gridButton.focus();
    }
  }
  function setExpanded(open) {
    setGrid(false);
    modal.classList.toggle('immersive',open);
    expand.setAttribute('aria-pressed',String(open));
    expand.setAttribute('aria-label',open?'離開全螢幕':'全螢幕檢視');
    if (!open) {
      if (document.fullscreenElement === modal) document.exitFullscreen().catch(()=>{});
      modal.classList.remove('hide-controls');
      clearTimeout(timer);
    } else {
      document.getElementById('modalContentBox').scrollTop = 0;
      modal.requestFullscreen?.().catch(()=>{}); // The viewport layout also works on iOS.
      expand.focus({preventScroll:true});
      reveal();
    }
  }
  function reveal() {
    if (!expanded()) return;
    clearTimeout(timer);
    modal.classList.remove('hide-controls');
    timer = setTimeout(()=>{
      if (expanded() && grid.hidden && !modal.matches(':has(:focus-visible)')) modal.classList.add('hide-controls');
    },2400);
  }
  modal.addEventListener('pointermove',reveal);
  modal.addEventListener('pointerdown',reveal);
  modal.addEventListener('focusin',reveal);
  document.addEventListener('fullscreenchange',()=>{
    if (!document.fullscreenElement && expanded()) setExpanded(false);
  });
  gridButton.addEventListener('click',()=>setGrid(grid.hidden));
  expand.addEventListener('click',()=>setExpanded(!expanded()));
  slideStage.addEventListener('click', e=>{
    if (e.target.tagName === 'IMG') setExpanded(!expanded());
  });
  function reset() {
    setExpanded(false);
    grid.replaceChildren();
  }
  return {
    setup(files, videoFlags) {
      reset();
      photos = files;
      videos = videoFlags;
      gridButton.hidden = files.length < 2;
    },
    select(i) {
      grid.querySelector('[aria-current]')?.removeAttribute('aria-current');
      index = i;
      grid.children[i]?.setAttribute('aria-current','true');
    },
    back() {
      if (!grid.hidden) setGrid(false);
      else if (expanded()) setExpanded(false);
      else return false;
      return true;
    },
    expanded, gridOpen: () => !grid.hidden, reset
  };
}
