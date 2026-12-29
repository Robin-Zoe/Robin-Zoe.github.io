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
const toc = document.getElementById('toc');
const tocSwitch = document.getElementById('tocSwitch');
function expandToc(open) {
  tocSwitch.setAttribute('aria-expanded', String(open));
  tocSwitch.querySelector('span').textContent = open ? '−' : '＋';
}
tocSwitch.onclick = () => expandToc(tocSwitch.getAttribute('aria-expanded') === 'false');
toc.onclick = e => {
  if (e.target.closest('a')) expandToc(false);
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && tocSwitch.getAttribute('aria-expanded') === 'true') {
    expandToc(false);
    tocSwitch.focus({preventScroll:true});
  }
});
let active = -1;
function markHeading() {
  const index = headings.findLastIndex(h => h.getBoundingClientRect().top <= 90);
  const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
  const current = bottom ? links.length-1 : Math.max(0,index);
  if (current === active) return;
  links[active]?.removeAttribute('aria-current');
  active = current;
  const link = links[current];
  if (!link) return;
  link.setAttribute('aria-current','location');
  if (tocSwitch.offsetHeight) return;
  if (link.offsetTop < toc.scrollTop || link.offsetTop + link.offsetHeight > toc.scrollTop + toc.clientHeight)
    toc.scrollTop = link.offsetTop - toc.clientHeight / 2;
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

// Use the same coordinates as the worked examples. The drawings illustrate the equations.
const ink='var(--ink)', accent='var(--accent)', muted='var(--secondary)', paper='var(--paper)';
const path = (d, color=ink, w=1.5, dash='') =>
  `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}" fill="none"/>`;
const point = (x,y,c=accent,r=4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const label = (x,y,s,anchor='middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;

function demo(key, title, min, max, step, start, draw) {
  const box = document.querySelector(`[data-lab="${key}"]`);
  if (!box) return;
  box.innerHTML = `<label for="range-${key}">${title}<b></b></label>
    <input id="range-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${start}">
    <svg viewBox="0 0 360 205" aria-hidden="true"></svg>
    <output for="range-${key}"></output>`;
  const slider = box.querySelector('input');
  slider.oninput = () => {
    const [value, drawing, explanation] = draw(Number(slider.value));
    box.querySelector('b').textContent = value;
    box.querySelector('svg').innerHTML = drawing;
    box.querySelector('output').textContent = explanation;
    slider.setAttribute('aria-valuetext',value);
  };
  slider.oninput();
}

demo('ray', '射线能走多远', 0, 5.5, 0.05, 4.5, t => {
  const d = Math.min(3, t / Math.SQRT2)*44;
  const hit = t >= 3*Math.SQRT2;
  return [`TMax = ${t.toFixed(2)}`,
    path('M20 164H340M128 164V40',muted,1,'4 4') + path('M40 76L128 164L260 32',muted,1.4,'4 4')
    + path('M260 10V74',ink,5) + path('M40 76L128 164',ink,2)
    + path(`M128 164l${d} ${-d}`,accent,3)
    + point(40,76,ink) + point(128,164,ink) + point(128+d,164-d)
    + label(40,61,'相机') + label(128,187,'P (2, 0)') + label(272,40,'窗 (5, 3)','start')
    + label(115,38,'N') + label(317,155,'地板'),
    hit ? '在 t ≈ 4.243 处命中窗户。再延长射线，最近的交点仍在这里。'
      : `射线停在 (${(2+d/44).toFixed(2)}, ${(d/44).toFixed(2)})，还没走到窗户。`];
});

demo('book','书页法线与窗户的夹角',0,180,1,60,degrees => {
  const a = degrees*Math.PI/180, cos = Math.cos(a), sin = Math.sin(a);
  const light = 2*Math.max(cos,0);
  const to = (x,y) => `${150+x*cos+y*sin} ${109-x*sin+y*cos}`;
  return [degrees+'°',
    path('M150 109H306',muted,1,'4 4')+path('M302 67h38v84h-38zM321 67v84M302 109h38',ink)
    +label(321,53,'窗')+path(`M${to(0,-77)}L${to(0,77)}`,ink,5)
    +path(`M150 109L${to(75,0)}M${to(68,-4)}L${to(75,0)}L${to(68,4)}`,accent,2.5)
    +point(150,109)+label(...to(92,0).split(' '),'n')
    +path(`M181 109A31 31 0 0 0 ${to(31,0)}`,accent),
    `窗户贡献的辐照度为 ${light.toFixed(3)}，加上底光，纸面出射辐亮度为 ${(.16+.8*light/Math.PI).toFixed(3)}。`];
});

demo('tiles','半分辨率的采样相位',0,3,1,0,f => {
  let svg = '', coords = [];
  for (let i=0;i<4;i++) {
    svg += label(120+40*i,17,20+i) + label(82,50+40*i,12+i);
    for (let j=0;j<4;j++) {
      svg += `<rect x="${101+40*i}" y="${26+40*j}" width="38" height="38" rx="3" fill="${paper}"/>`;
    }
  }
  svg+=path('M180 25v160M100 105h160',muted);
  for (let block=0;block<4;block++) {
    const k=(block+f)%4;
    const x=2*(block%2)+(k>>1), y=2*(block>>1)+1-(k&1);
    svg+=point(120+x*40,45+y*40,accent,9);
    coords.push(`(${20+x}, ${12+y})`);
  }
  return [`f = ${f}`,svg,`按左上、右上、左下、右下的顺序，四条射线取自 ${coords.join('、')}。`];
});

demo('mirror','相机沿镜面平移',0,.8,.04,.4,x => {
  const eye=151-115*x, hit=151-115*.75*x;
  return [x.toFixed(2)+' 米',
    path('M180 15V171',ink,3)+path('M30 151H330',muted,1,'4 4')
    +path(`M30 151L180 ${hit}L130 ${eye}`,accent,2.5)
    +path(`M180 ${hit}L330 151`,accent,1.8,'5 4')
    +point(30,151,ink)+point(330,151,muted)+point(180,hit)+point(130,eye)
    +label(30,176,'窗户')+label(330,176,'虚像')+label(180,191,'镜面')+label(119,eye-11,'眼睛')
    +label(192,hit-8,'P','start'),
    `镜面交点移动了 ${(.75*x).toFixed(2)} 米。实线是光路，虚线延长到虚像。`];
});

demo('leaf','微三角形细分级别',0,5,1,3,level => {
  const n = 2**level, r = 51, center = [169,125];
  const coord = (i,j) => [32+(296*i+148*j)/n,188-176*j/n];
  const sub = (a,b) => [a[0]-b[0], a[1]-b[1]];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
  const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
  const edgeDistance = (p,q) => {
    const d=sub(q,p);
    const t=Math.max(0,Math.min(1,-dot(p,d)/dot(d,d)));
    return Math.hypot(p[0]+t*d[0],p[1]+t*d[1]);
  };
  let svg='', solid=0, edge=0;
  function triangle(points) {
    const v=points.map(p=>sub(p,center));
    const sides=v.map((p,i)=>cross(p,v[(i+1)%3]));
    const inside=sides.every(d=>d>=0) || sides.every(d=>d<=0);
    let fill=paper;
    if(v.every(p=>dot(p,p)<=r*r)) {
      solid++;
      fill='#42786b';
    } else if(inside || v.some((p,i)=>edgeDistance(p,v[(i+1)%3])<=r)) {
      edge++;
      fill='#df8c48';
    }
    svg+=`<polygon points="${points.join(' ')}" fill="${fill}" stroke="${muted}" stroke-width=".45"/>`;
  }
  for(let j=0;j<n;j++) for(let i=0;i<n-j;i++) {
    triangle([coord(i,j),coord(i+1,j),coord(i,j+1)]);
    if(i+j+1<n) triangle([coord(i+1,j),coord(i+1,j+1),coord(i,j+1)]);
  }
  svg+=`<circle cx="${center[0]}" cy="${center[1]}" r="${r}" stroke="${ink}" stroke-width="1.8" stroke-dasharray="4 3" fill="none"/>`;
  return [`L = ${level}`,svg,`共 ${n*n} 块，实心 ${solid} 块，透明 ${n*n-edge-solid} 块，跨边 ${edge} 块。未知区域占 ${(100*edge/n/n).toFixed(1)}%。`];
});

demo('variance','每组抽几张票',0,5,1,1,index => {
  const M=2**index;
  const variance=m=>12-8/m;
  let win=0, probability=2**(-M);
  for (let k=0;k<=M;k++) {
    win+=probability*2*k/(2*k+6*(M-k));
    probability*=(M-k)/(k+1);
  }
  let svg=label(9,16,'方差','start')+label(348,191,'M');
  for (let v=0;v<=12;v+=4) svg+=label(19,169-11*v,v)+path(`M37 ${164-11*v}H340`,muted,.65,'4 4');
  const xy=i=>[51+54*i,164-11*variance(2**i)];
  svg+=path('M'+Array.from({length:6},(_,i)=>xy(i)).join('L'),ink,1.8);
  for(let i=0;i<6;i++) svg+=point(...xy(i),i===index?accent:ink,i===index?7:3)+label(xy(i)[0],191,2**i);
  return [`M = ${M}`,svg,`A 的总胜率 ${(100*win).toFixed(2)}%，平均输出 2，方差 ${variance(M)}。`];
});

demo('jacobian','B 沿墙平移',0,4,.05,2,x => {
  const r=Math.hypot(2,x), J=8/(r*r*r), bx=55+62*x;
  const normal=path('M18 28H342',ink,2)+path('M55 28V152',muted,1.5,'4 3');
  const ray=path(`M55 28L${bx} 152`,accent,2.5);
  const markers=point(55,28,ink)+point(55,152,ink)+point(bx,152)+label(55,17,'Q')+
    label(44,175,'A')+label(bx+9,175,'B')+label(259,51,'墙面')+label(29,97,'2 m');
  return [`x = ${x.toFixed(2)} 米`,normal+ray+markers,
    `B 到 Q 的距离 ${r.toFixed(3)} 米，墙面余弦 ${(2/r).toFixed(3)}，J = ${J.toFixed(3)}。替换概率 ${(100*6*J/(3+6*J)).toFixed(1)}%。`];
});

demo('merge','合并时的随机数',0,.99,.01,.4,u => {
  const win=u<.5, x=25+310*u;
  const svg=label(105,32,'留下邻居')+label(257,32,'留下原样本')+
    `<rect x="25" y="55" width="155" height="32" fill="#42786b"/><rect x="180" y="55" width="155" height="32" fill="#c06432"/>`+
    path(`M${x} 44v54`,ink,3)+label(25,117,0)+label(180,117,0.5)+label(335,117,1)
    +label(180,158,`S = 12　　　 M = 10　　　 h = ${win?3:2}`)
    +label(180,187,`W = 12 / (10 × ${win?3:2}) = ${win?'0.4':'0.6'}`);
  return [`u = ${u.toFixed(2)}`,svg,win?'邻居胜出，写回邻居的样本和更新后的 W。':'原样本胜出，仍须把邻居的 8 次尝试计入 M，并重新计算 W。'];
});
