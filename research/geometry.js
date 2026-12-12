(() => {
  const panel = document.querySelector('#interactive');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const inputs = [...panel.querySelectorAll('input')];
  const {sin, cos, PI} = Math;
  let yaw, pitch, drag, pending;
  // The figure is an orthographic projection. Translation uses left multiplication in H¹.
  function surface(u,v,r,a) {
    const t = 2*PI*u;
    const b = PI*(v-.5), y = r*cos(b)*sin(t);
    return [a+r*cos(b)*cos(t),y,r*r*(b+sin(b)*cos(b))/4+a*y/2];
  }
  function draw() {
    pending = 0;
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const pixel = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(width * pixel), h = Math.round(height * pixel);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    // setTransform takes the origin in backing pixels, even when drawing in CSS pixels.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(w / width, 0, 0, h / height, w / 2, h / 2);
    const [r,a] = inputs.map(input=>input.valueAsNumber);
    const dark = document.documentElement.dataset.theme==='dark';
    const scale = Math.min(width,height) * .285 / Math.max(1,(r+Math.abs(a))*.7);
    function project([x,y,z]) {
      const h=x*sin(yaw)+y*cos(yaw);
      return [(x*cos(yaw)-y*sin(yaw))*scale,(h*sin(pitch)-z*cos(pitch))*scale,h*cos(pitch)+z*sin(pitch)];
    }
    const dim = 1.45;
    const labels = ['x','y','t'];
    ctx.font='italic 14px Georgia';
    ctx.strokeStyle=dark?'#74847d':'#a4b5ac';
    ctx.fillStyle=dark?'#d5ebdf':'#375847';
    ctx.lineWidth=1;
    labels.forEach((s,i)=>{
      const axis=[0,0,0]; axis[i]=dim;
      const [x,y]=project(axis);
      ctx.beginPath();ctx.moveTo(-x,-y);ctx.lineTo(x,y);ctx.stroke();
      ctx.fillText(s,x+4,y-3);
    });
    const faces=[], n=56, m=30;
    const points=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>project(surface(i/n,j/m,r,a))));
    for(let i=0;i<n;i++) for(let j=0;j<m;j++){
      const vertices=[points[i][j],points[i+1][j],points[i+1][j+1],points[i][j+1]];
      faces.push({vertices, shade: j/m, depth:vertices.reduce((v,p)=>v+p[2],0)});
    }
    faces.sort((a,b)=>a.depth-b.depth);
    for(const {vertices,shade,depth} of faces) {
      ctx.beginPath();
      vertices.forEach(([x,y])=>ctx.lineTo(x,y));
      ctx.closePath();
      const light=(dark?29:64)+shade*17+depth*2;
      ctx.fillStyle=`hsla(${174-32*shade}, 28%, ${light}%, .91)`;
      ctx.fill();
      ctx.strokeStyle=dark?'#b2edd65c':'#21574c7a';
      ctx.lineWidth=.63;
      ctx.stroke();
    }
    inputs.forEach((el,i)=>el.nextElementSibling.value=el.valueAsNumber.toFixed(2));
  }
  function update(dx=0,dy=0) {
    yaw+=dx; pitch=Math.min(1.5,Math.max(-1.5,pitch+dy));
    if(!pending) pending=requestAnimationFrame(draw);
  }
  function reset() {
    yaw=.64; pitch=.43;
    inputs.forEach(el=>el.value=el.defaultValue);
    update();
  }
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY];
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    update((e.clientX-drag[0])/140,(e.clientY-drag[1])/140);
    drag=[e.clientX,e.clientY];
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  canvas.addEventListener('keydown',e=>{
    const delta={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];
    if (delta) { e.preventDefault(); update(...delta); }
  });
  panel.querySelector('button').addEventListener('click',reset);
  panel.addEventListener('input',()=>update());
  panel.hidden=false;
  window.addEventListener('resize',()=>update());
  new ResizeObserver(()=>update()).observe(canvas);
  new MutationObserver(()=>update()).observe(document.documentElement,{attributeFilter:['data-theme']});
  reset();
})();
