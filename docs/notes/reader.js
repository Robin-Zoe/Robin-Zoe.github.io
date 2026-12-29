const skin = document.getElementById('skin');
function updateLabel() {
  skin.textContent = document.documentElement.dataset.skin === 'dark' ? '浅色模式' : '深色模式';
}
skin.onclick = () => {
  const next = document.documentElement.dataset.skin === 'dark' ? 'paper' : 'dark';
  document.documentElement.dataset.skin = next;
  try { localStorage.setItem('zoe-skin', next); } catch {}
  updateLabel();
};
updateLabel();

const headings = [...document.querySelectorAll('article h2')];
const links = document.querySelectorAll('aside a');
function markHeading() {
  const index = headings.findLastIndex(h => h.getBoundingClientRect().top <= 90);
  const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
  links.forEach((a,i) => {
    if (i === (bottom ? links.length-1 : Math.max(0,index))) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',markHeading,{passive:true});
markHeading();

const score = document.getElementById('score');
if (score) {
  const show = () => {
    const h = Number(score.value);
    const p = 2 / (2+h);
    const chance = (100*p).toFixed(1);
    document.getElementById('scoreValue').textContent = h;
    document.querySelector('.bar span').style.width = chance+'%';
    document.getElementById('result').textContent =
      `A 胜出 ${chance}%　·　B 胜出 ${(100*(1-p)).toFixed(1)}%　·　选中 A 输出 ${2+h}，选中 B 输出 0。加权平均仍为 2。`;
  };
  score.oninput = show;
  show();
}
