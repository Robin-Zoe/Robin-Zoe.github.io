// Original line drawings for the four parts of the notebook.
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const dot = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--accent)" stroke="none"/>`;
const accent = 'stroke="var(--accent)" stroke-width="1.9"';
const paper = 'fill="var(--paper)"';
const tint = 'fill="var(--accent)" fill-opacity=".13"';
const drawings = [
  `<path d="M35 143 148 90 277 133 156 186Z" fill="var(--wash)"/>
   <path d="M76 129 112 108 148 123 111 145Z M76 129V69L112 48 148 63V123 M76 69 111 85 148 63M111 85V145 M112 48V108" stroke-dasharray="4 4"/>
   <path d="M80 126 112 55 139 122Z" ${tint}/><path d="M80 126 112 110 139 122M112 110V55"/>
   <circle cx="204" cy="100" r="40" ${paper}/>
   <ellipse cx="204" cy="100" rx="40" ry="14"/><ellipse cx="204" cy="100" rx="18" ry="40"/>
   <path d="M34 46 108 93 166 88 267 33" ${accent}/><path d="m257 33 10 0-5 9" ${accent}/>
   ${dot(34,46)}${dot(108,93)}${dot(166,88)}`,
  `<path d="M39 127 151 87 261 127 151 173Z" fill="var(--wash)"/>
   <path d="M39 127V52L151 14 261 52V127 M151 14V87M39 52 151 96 261 52M151 96V173" stroke-dasharray="4 4"/>
   ${each(3,k=>each(3,j=>each(3,i=>`<circle cx="${151+(i-j)*43}" cy="${64+16*(i+j)+k*30}" r="4" ${paper}/>`)))}
   <circle cx="151" cy="126" r="16" ${tint}/>
   ${each(15,i=>`<path d="M151 126l${(44*Math.cos(i*.42)).toFixed(1)} ${(44*Math.sin(i*.42)).toFixed(1)}" ${accent} stroke-opacity=".62"/>`)}
   ${dot(151,126,6)}`,
  `<path d="M35 145Q151 115 265 145L173 181Z" fill="var(--wash)"/>
   ${each(9,i=>`<path d="M151 151L${39+i*28} ${39+(i%3)*12}" stroke-dasharray="3 4" opacity=".54"/>`)}
   ${each(9,i=>`<circle cx="${39+i*28}" cy="${39+(i%3)*12}" r="${4+(i*5)%7}" ${paper}/>`)}
   <path d="M43 119 80 85 132 108 79 135Z" ${paper}/><path d="M43 119V140L79 156 132 130V108 M79 135V156" fill="var(--wash)"/>
   <path d="M207 113 228 74 256 105 237 147Z" ${tint}/><path d="M207 113 256 105M228 74 237 147"/>
   <path d="M222 168 151 151 179 63" ${accent}/><circle cx="179" cy="63" r="20" ${accent} stroke-dasharray="2 5"/>
   ${dot(151,151,5)}${dot(179,63,9)}`,
  `<path d="M32 68H100L139 96H225 M35 168H137L170 143H265" stroke-width="1.7"/>
   <path d="M39 35 68 68 98 168 174 96 220 143 247 47" stroke-dasharray="4 4"/>
   <path d="M39 35 87 68 120 168 174 96 220 143 247 47" ${accent}/>
   <path d="M68 57H87M98 181H120M82 53l5 4-5 4M115 177l5 4-5 4"/>
   <circle cx="247" cy="47" r="15" ${tint}/><circle cx="174" cy="96" r="11" ${accent}/>
   ${[[39,35],[87,68],[120,168],[174,96],[220,143],[247,47]].map(p=>dot(...p)).join('')}`
];
export function plate(i) {
  return `<svg viewBox="0 0 300 200" aria-hidden="true" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linejoin="round">
    <pattern id="dots-${i}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r=".7" stroke="none" fill="currentColor" opacity=".22"/></pattern>
    <rect width="300" height="200" rx="9" fill="url(#dots-${i})"/>
    <path d="M1 12V1H12M288 1H299V12M1 188V199H12M288 199H299V188" opacity=".38"/>
    ${drawings[i]}</svg>`;
}
