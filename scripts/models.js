function demoTitle(slug) {
  return slug === 'first-heisenberg-isoperimetry' ? 'Pansu sphere' : '';
}
function interactive(slug) {
  const title = demoTitle(slug);
  if (!title) return '';
  const equation = 'In ℍ¹ use (x,y,t) · (u,v,w) = (x+u,y+v,t+w+(xv−yu)/2). The surface has horizontal radius R and height t = ±R²(arccos ρ + ρ√(1−ρ²))/4 with ρ = √(x²+y²)/R, before left translation by (a,0,0).';
  return `<section id="interactive" class="math-model" hidden>
        <h2>${title}</h2>
        <div class="model-plot">
          <canvas tabindex="0" role="img" aria-label="${title}. Drag or use arrow keys to rotate."></canvas>
          <span>Drag to rotate</span><button type="button">Reset</button>
        </div>
        <div class="model-controls">
          <label>Radius R <input type="range" min="0.4" max="1.4" value="1" step="0.02" /><output>1.00</output></label>
          <label>Translation a <input type="range" min="-1" max="1" value="0" step="0.02" /><output>0.00</output></label>
        </div>
        <p>${equation}</p>
      </section>`;
}
module.exports = {interactive, demoTitle};
