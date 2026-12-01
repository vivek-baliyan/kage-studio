// Kathputli booth: arch valance, posts, curtains, backdrop, ledge, diyas, drop curtain.
import { OL, OR, OT, FLOOR, RED, GOLD, INK, mirror, zig } from './draw.js';
// cusped (multifoil) Rajput arch valance
export function valance(){
  const L=[OL,OT],A=[960,165],R=[OR,OT],N=8,pts=[];
  const q=(p0,c,p1,t)=>[(1-t)**2*p0[0]+2*(1-t)*t*c[0]+t*t*p1[0],(1-t)**2*p0[1]+2*(1-t)*t*c[1]+t*t*p1[1]];
  for(let i=0;i<=N;i++)pts.push(q(L,[OL+20,190],A,i/N));
  for(let i=1;i<=N;i++)pts.push(q(A,[OR-20,190],R,i/N));
  let d=`M260,70 H1660 V${OT} H${OR}`;
  for(let i=pts.length-1;i>0;i--){const [ax,ay]=pts[i],[bx,by]=pts[i-1],mx=(ax+bx)/2,my=(ay+by)/2,
    nx=960-mx,ny=600-my,n=Math.hypot(nx,ny);d+=` L${ax},${ay} Q${mx+nx/n*26},${my+ny/n*26} ${bx},${by}`;}
  d+=` H260 Z`;
  let o=`<path d="${d}" fill="${GOLD}" filter="url(#wood)"/>`;
  o+=`<path d="${d}" fill="none" stroke="${RED}" stroke-width="14" clip-path="url(#valclip)"/>`;
  o+=`<rect x="260" y="70" width="1400" height="46" fill="${RED}"/>`+zig(260,1660,116,9,18,GOLD,3)+zig(260,1660,70,9,18,GOLD,3);
  for(let x=300;x<1640;x+=56)o+=mirror(x,93,8);
  // painted floral spandrels
  for(const [cx,cy] of [[470,200],[1450,200]]){for(let k=0;k<8;k++){const a=k*Math.PI/4;o+=`<ellipse cx="${cx+Math.cos(a)*26}" cy="${cy+Math.sin(a)*26}" rx="15" ry="7" transform="rotate(${k*45} ${cx+Math.cos(a)*26} ${cy+Math.sin(a)*26})" fill="${RED}"/>`}o+=mirror(cx,cy,11)}
  return `<defs><clipPath id="valclip"><path d="${d}"/></clipPath></defs>`+o;
}
export function post(x){let o=`<rect x="${x}" y="70" width="100" height="${FLOOR+80-70}" fill="${RED}" filter="url(#wood)"/>`;
  for(let y=150;y<FLOOR;y+=90)o+=`<rect x="${x}" y="${y}" width="100" height="26" fill="${GOLD}"/>`+zig(x,x+100,y+13,6,12,RED,2.5)+mirror(x+50,y+58,9);
  return o;}
// tied-back bandhani curtain
export function curtain(side){const s=side<0, x0=s?OL:OR, dir=s?1:-1;
  const d=`M${x0},${OT-40} L${x0+dir*230},${OT-40} Q${x0+dir*120},${OT+140} ${x0+dir*40},${OT+290} Q${x0+dir*70},${OT+400} ${x0+dir*90},${FLOOR} L${x0},${FLOOR} Z`;
  return `<path d="${d}" fill="url(#bandhani)" filter="url(#cloth)"/>`+
   `<path d="${d}" fill="none" stroke="${GOLD}" stroke-width="5"/>`+
   `<ellipse cx="${x0+dir*42}" cy="${OT+290}" rx="26" ry="12" fill="${GOLD}"/><path d="M${x0+dir*42},${OT+300} l-8,50 M${x0+dir*42},${OT+300} l8,50" stroke="${GOLD}" stroke-width="5"/>`;}

// ---------- puppets ----------
// painted backdrop: folk-painted night, Lanka on the right
export function backdrop(){let o=`<rect x="${OL}" y="150" width="${OR-OL}" height="${FLOOR-150}" fill="#1b2350"/>`;
  o+=`<circle cx="620" cy="420" r="62" fill="#f4d58a"/><circle cx="620" cy="420" r="80" fill="none" stroke="#f4d58a" stroke-width="3" stroke-dasharray="4 8"/>`;
  for(let i=0;i<40;i++){const x=OL+((i*397)%1200),y=200+((i*173)%330);o+=`<circle cx="${x}" cy="${y}" r="${2+(i%3)}" fill="#f4d58a" opacity=".8"/>`;}
  o+=`<path d="M${OL},700 Q520,600 700,660 T1000,640 T1300,650 T${OR},620 V${FLOOR} H${OL}Z" fill="#2a3a6e"/>`;
  for(const [x,h] of [[1330,150],[1390,200],[1450,130],[1500,170]])o+=`<path d="M${x-26},650 V${650-h*.6} Q${x-24},${650-h*.85} ${x},${650-h} Q${x+24},${650-h*.85} ${x+26},${650-h*.6} V650Z" fill="#c99a2e" opacity=".75"/>`;
  return o;}


export function ledgeAndFront() {
  return `<rect x="260" y="${FLOOR}" width="1400" height="56" fill="#2f6b4f" filter="url(#wood)"/>` +
    zig(260, 1660, FLOOR + 14, 10, 20, '#fff2c0', 3) + zig(260, 1660, FLOOR + 40, 10, 20, GOLD, 3) +
    `<rect x="260" y="${FLOOR + 56}" width="1400" height="400" fill="url(#frontcloth)"/>`;
}
export function diyas() {
  return [340, 1580].map(x => `<ellipse cx="${x}" cy="${FLOOR - 6}" rx="40" ry="40" fill="#ffb347" opacity=".5" filter="url(#glow)"/>` +
    `<path d="M${x - 26},${FLOOR} Q${x},${FLOOR + 18} ${x + 26},${FLOOR} Z" fill="#9c3e18"/><path d="M${x - 5},${FLOOR - 2} Q${x},${FLOOR - 28} ${x + 5},${FLOOR - 2}Z" fill="#ffd36b"/>`).join('');
}
// Bandhani drop curtain inside the opening. progress 0 = down, 1 = fully raised (720 px up).
export function dropCurtain(progress) {
  return `<g clip-path="url(#opening)"><g transform="translate(0,${-Math.round(progress * 720)})">` +
    `<rect x="${OL}" y="150" width="${OR - OL}" height="${FLOOR - 150}" fill="url(#bandhani)" filter="url(#cloth)"/>` +
    zig(OL, OR, FLOOR - 30, 10, 20, GOLD, 5) + `</g></g>`;
}
// The clip path every in-booth layer uses.
export const OPENING_CLIP = `<clipPath id="opening"><rect x="${OL}" y="70" width="${OR - OL}" height="${FLOOR - 70}"/></clipPath>`;
