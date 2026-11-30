// Flat Kathputli drawing primitives (ported from spike/kathputli.html + spike/motion2-part.js). All return SVG strings.
export const W=1920, H=1080;
export const OL=360, OR=1560, OT=330, FLOOR=820;
export const RED='#b3201b', GOLD='#e8b33a', SAFF='#e8791f', INK='#1a0f0a';

export const mirror=(x,y,r=7,thread='#f4d46a')=>`<circle cx="${x}" cy="${y}" r="${r+3}" fill="none" stroke="${thread}" stroke-width="2.5" stroke-dasharray="2 2"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#mir)"/>`;
export function zig(x0,x1,y,h=8,step=14,col=GOLD,w=3){let d=`M${x0},${y}`;for(let x=x0,i=0;x<x1;x+=step/2,i++)d+=` L${x+step/2},${y+(i%2?0:h)}`;return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`}
function eyes(cx,cy,sp,fierce){let o='';for(const s of[-1,1]){const x=cx+s*sp;
  o+=`<path d="M${x-17},${cy} Q${x},${cy-14} ${x+17},${cy} Q${x},${cy+10} ${x-17},${cy}Z" fill="#fff8ea" stroke="${INK}" stroke-width="4"/>`+
     `<circle cx="${x+s*1}" cy="${cy-1}" r="6.5" fill="${INK}"/>`+
     `<path d="M${x-s*(-18)},${cy} l${s*10},${-2}" stroke="${INK}" stroke-width="3"/>`+       // kohl wing
     `<path d="M${x-18},${cy-17-(fierce?0:4)} Q${x},${cy-(fierce?30:28)} ${x+18},${cy-17+(fierce?s*-6:0)}" fill="none" stroke="${INK}" stroke-width="${fierce?6:5}" stroke-linecap="round"/>`;}
  return o;}
export function head(cx,cy,skin,{fierce=false,beard=true,crown=false,moustache=true,hairCol=INK,s=1}={}){
  let o=`<g transform="translate(${cx},${cy}) scale(${s}) translate(${-cx},${-cy})">`;
  o+=`<ellipse cx="${cx}" cy="${cy}" rx="46" ry="58" fill="${skin}"/><ellipse cx="${cx}" cy="${cy}" rx="46" ry="58" fill="url(#woodshade)"/>`;
  o+=`<ellipse cx="${cx-50}" cy="${cy+4}" rx="7" ry="13" fill="${skin}"/><ellipse cx="${cx+50}" cy="${cy+4}" rx="7" ry="13" fill="${skin}"/>`+mirror(cx-52,cy+22,4)+mirror(cx+52,cy+22,4);
  o+=eyes(cx,cy-6,20,fierce);
  o+=`<path d="M${cx},${cy-2} Q${cx-7},${cy+18} ${cx+1},${cy+22}" fill="none" stroke="${INK}" stroke-width="3"/>`;
  if(moustache)o+=`<path d="M${cx},${cy+32} q-30,-2 -42,-18 q4,14 20,22 M${cx},${cy+32} q30,-2 42,-18 q-4,14 -20,22" fill="${hairCol}" stroke="${hairCol}" stroke-width="5" stroke-linecap="round"/>`; // curled moustache
  o+=`<path d="M${cx-12},${cy+40} Q${cx},${cy+46} ${cx+12},${cy+40}" fill="none" stroke="#7a1010" stroke-width="5"/>`;
  if(beard)o+=`<path d="M${cx-40},${cy+20} Q${cx-30},${cy+92} ${cx},${cy+98} Q${cx+30},${cy+92} ${cx+40},${cy+20} Q${cx+28},${cy+60} ${cx},${cy+50} Q${cx-28},${cy+60} ${cx-40},${cy+20}Z" fill="${hairCol}"/>`;
  o+=`<path d="M${cx},${cy-50} v26" stroke="#c4161c" stroke-width="7" stroke-linecap="round"/><circle cx="${cx}" cy="${cy-18}" r="4" fill="#fff"/>`; // tilak
  if(crown)o+=`<path d="M${cx-40},${cy-44} L${cx-44},${cy-92} L${cx-22},${cy-72} L${cx},${cy-110} L${cx+22},${cy-72} L${cx+44},${cy-92} L${cx+40},${cy-44} Z" fill="${GOLD}" stroke="#7a4a0a" stroke-width="3"/>`+mirror(cx,cy-64,7,'#c4161c');
  return o+`</g>`;}
export function torso(cx,top,base,trim){const d=`M${cx-58},${top} Q${cx},${top-12} ${cx+58},${top} L${cx+40},${top+108} L${cx-40},${top+108} Z`;
  return `<path d="${d}" fill="${base}" filter="url(#cloth)"/><path d="M${cx},${top-4} V${top+108}" stroke="${trim}" stroke-width="8"/>`+zig(cx-40,cx+40,top+100,7,12,trim,3)+mirror(cx-26,top+40,7)+mirror(cx+26,top+40,7)+mirror(cx-22,top+76,6)+mirror(cx+22,top+76,6);}
export function arm(x1,y1,x2,y2,cloth,skin){return `<path d="M${x1},${y1} Q${(x1+x2)/2+18},${(y1+y2)/2+20} ${x2},${y2}" fill="none" stroke="${cloth}" stroke-width="26" stroke-linecap="round" filter="url(#cloth)"/><circle cx="${x2}" cy="${y2}" r="15" fill="${skin}"/><circle cx="${x2}" cy="${y2}" r="15" fill="url(#woodshade)"/>`}
export const string=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fbeed0" stroke-width="1.6" opacity=".75"/>`;

export function skirt(id,w0,w1,h,base,band,phase,lag){ // local coords: waist at (0,0); flat bell, pleats slide with the twirl
  const d=`M${-w0},0 Q${-w1-20+lag*.5},${h-60} ${-w1+lag},${h} Q${lag},${h+22} ${w1+lag},${h} Q${w1+20+lag*.5},${h-60} ${w0},0 Z`;
  let o=`<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${base}" filter="url(#cloth)"/><g clip-path="url(#${id})">`;
  const off=((phase/(2*Math.PI))*12%1+1)%1;
  for(let i=-8;i<=8;i++){const u=(i+off)/6;o+=`<path d="M${u*w0},0 L${u*w1*1.1+lag},${h+30}" stroke="rgba(0,0,0,.2)" stroke-width="3"/>`;}
  for(const y of[h-120*(h/216),h-26]){o+=`<rect x="${-w1-60}" y="${y}" width="${2*w1+120}" height="26" fill="${band}"/>`+zig(-w1-60,w1+60,y+4,9,16,'#fff2c0',2.5);}
  for(let k=-6;k<=6;k++){const x=(k+off)*46;if(Math.abs(x)<w1-10)o+=mirror(x+lag*.7,h-60*(h/216),6);}
  return o+`</g>`;}
export const axeSvg=(x,y,ang)=>`<g transform="translate(${x},${y}) rotate(${ang})"><path d="M-70,0 L170,0" stroke="#6b3a1a" stroke-width="11" stroke-linecap="round"/><path d="M140,-6 L154,-30 Q202,-62 230,-34 Q240,24 208,52 Q178,54 156,18 L154,10 Z" fill="#cfd6de" stroke="#6a7480" stroke-width="4"/>${mirror(190,0,7)}</g>`;
export const swordSvg=(x,y,ang)=>`<g transform="translate(${x},${y}) rotate(${ang})"><rect x="-18" y="-8" width="36" height="16" fill="${GOLD}"/><path d="M18,-6 Q150,-40 260,10 Q150,-14 18,6Z" fill="#cfd6de" stroke="#6a7480" stroke-width="3"/></g>`;
export const limb=(sh,e,h,cloth)=>`<path d="M${sh[0]},${sh[1]} L${e[0]},${e[1]} L${h[0]},${h[1]}" fill="none" stroke="${cloth}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round" filter="url(#cloth)"/>`;

export const DEFS=`<defs>
 <radialGradient id="mir" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#c9d3dd"/><stop offset="1" stop-color="#5f6c7a"/></radialGradient>
 <radialGradient id="woodshade" cx=".4" cy=".35" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3a1a05" stop-opacity=".45"/></radialGradient>
 <radialGradient id="spot" cx="960" cy="380" r="900" gradientUnits="userSpaceOnUse"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
 <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
 <pattern id="bandhani" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="${RED}"/>
   <g fill="#fff2d6"><circle cx="6" cy="6" r="2.2"/><circle cx="10" cy="6" r="2.2"/><circle cx="8" cy="3.5" r="2.2"/><circle cx="8" cy="8.5" r="2.2"/><circle cx="19" cy="19" r="2.4"/></g>
   <circle cx="8" cy="6" r="1.2" fill="${GOLD}"/></pattern>
 <pattern id="frontcloth" width="90" height="90" patternUnits="userSpaceOnUse"><rect width="90" height="90" fill="#2b0c0a"/>
   <path d="M45,8 L82,45 L45,82 L8,45Z" fill="none" stroke="${GOLD}" stroke-width="3"/><circle cx="45" cy="45" r="14" fill="${RED}"/><circle cx="45" cy="45" r="7" fill="url(#mir)"/></pattern>
 <filter id="wood"><feTurbulence type="fractalNoise" baseFrequency=".02 .5" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .15 0 0 0 0 .05 0 0 0 .35 0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in2="SourceGraphic" mode="multiply"/></filter>
 <filter id="cloth" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .25 0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in2="SourceGraphic" mode="multiply" result="t"/><feDropShadow in="t" dx="4" dy="8" stdDeviation="6" flood-opacity=".5"/></filter>
 <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
${[2,3,4].map(b=>`<filter id="bl${b}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${b}"/></filter>`).join("")}</defs>`;

// Hands and mudras, drawn flat. dir = +1 right hand, -1 left hand.
export function hand(x, y, kind, skin, dir = 1) {
  const sk = `fill="${skin}" stroke="#7a4a20" stroke-width="2.5"`;
  const fingers = (y0, len, up) => [-10, -3.5, 3.5, 10].map((f, i) =>
    `<rect x="${f - 3.5}" y="${up ? y0 - len + Math.abs(i - 1.5) * 4 : y0 - Math.abs(i - 1.5) * 4}" width="7" height="${len}" rx="3.5" ${sk}/>`).join('');
  const g = (inner, rot = 0) => `<g transform="translate(${x},${y}) rotate(${rot})">${inner}</g>`;
  switch (kind) {
    case 'abhaya':   // raised palm facing out: protection
      return g(`<rect x="-15" y="-26" width="30" height="32" rx="12" ${sk}/>${fingers(-22, 28, true)}<rect x="${-dir * 24}" y="-18" width="16" height="8" rx="4" ${sk}/><circle cy="-8" r="4" fill="#c4161c"/>`);
    case 'ashirvad': // raised palm, tilted: blessing
      return g(`<rect x="-15" y="-26" width="30" height="32" rx="12" ${sk}/>${fingers(-22, 26, true)}<rect x="${-dir * 24}" y="-18" width="16" height="8" rx="4" ${sk}/>`, dir * 18);
    case 'varada':   // open palm facing down: granting a boon
      return g(`<rect x="-15" y="-6" width="30" height="32" rx="12" ${sk}/>${fingers(22, 28, false)}<circle cy="10" r="4" fill="#c4161c"/>`);
    case 'tarjani':  // fist with index finger pointing: wrath
      return g(`<circle r="15" ${sk}/><rect x="8" y="-5" width="36" height="9" rx="4.5" ${sk}/>`, dir > 0 ? -20 : 200);
    case 'namaskar': // two palms joined
      return g(`<path d="M-12,14 Q-14,-30 0,-46 Q14,-30 12,14 Z" ${sk}/><path d="M0,-44 V12" stroke="#7a4a20" stroke-width="2.5"/>`);
    case 'dhyana':   // hands resting in the lap: meditation
      return g(`<ellipse rx="34" ry="11" ${sk}/><ellipse cy="-6" rx="30" ry="9" ${sk}/>`);
    case 'fist':
      return g(`<circle r="14" ${sk}/><path d="M-8,-4 Q0,-9 8,-4" fill="none" stroke="#7a4a20" stroke-width="2.5"/>`);
    default:
      return `<circle cx="${x}" cy="${y}" r="14" ${sk}/>`;
  }
}

// Eyelids over the eyes drawn by head(): 0 open, 1 closed (lash line). idPrefix keeps clip ids unique.
export function lids(cx, cy, lid, skin, idPrefix) {
  if (lid <= 0) return '';
  let o = '';
  for (const s of [-1, 1]) {
    const x = cx + s * 20, y = cy - 6, id = `${idPrefix}-lid${s}`;
    o += `<clipPath id="${id}"><path d="M${x - 17},${y} Q${x},${y - 14} ${x + 17},${y} Q${x},${y + 10} ${x - 17},${y}Z"/></clipPath>` +
         `<rect clip-path="url(#${id})" x="${x - 18}" y="${y - 15}" width="36" height="${26 * lid}" fill="${skin}"/>`;
    if (lid >= 1) o += `<path d="M${x - 17},${y} Q${x},${y + 7} ${x + 17},${y}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  }
  return o;
}

// A bow held at the left hand; its string is pulled to the right hand (draw-bow) or rests straight.
export function bowSvg(L, R, drawn) {
  const top = [L[0] + 10, L[1] - 120], bot = [L[0] + 10, L[1] + 120], mid = drawn ? R : [L[0] + 34, L[1]];
  return `<g data-part="bow"><path d="M${top[0]},${top[1]} Q${L[0] - 60},${L[1]} ${bot[0]},${bot[1]}" fill="none" stroke="#7a4a22" stroke-width="10" stroke-linecap="round"/>` +
    `<path d="M${top[0]},${top[1]} L${mid[0]},${mid[1]} L${bot[0]},${bot[1]}" fill="none" stroke="#f6eedb" stroke-width="2.5"/></g>`;
}
