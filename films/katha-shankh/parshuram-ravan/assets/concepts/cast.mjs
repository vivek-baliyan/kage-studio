// Concept art only: richer carved-and-cloth puppets with introduction cards. Run: node <this file>
import { writeFileSync } from 'node:fs';
const GOLD='url(#gold)', INK='#1a0b06';
const P=(d,f,e='')=>`<path d="${d}" fill="${f}" ${e}/>`;
const C=(x,y,r,f,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const line=(d,c,w,e='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
const jewel=(x,y,r,c='#c4122f')=>C(x,y,r+3,GOLD)+C(x,y,r,c)+C(x-r*.3,y-r*.3,r*.28,'#fff','opacity=".85"');
const beads=(x1,x2,y,sag,r,c)=>{let o='';for(let i=0;i<=18;i++){const u=i/18;o+=C(x1+(x2-x1)*u,y+Math.sin(u*Math.PI)*sag,r,c)}return o};
function face(x,y,s,{skin,mood='calm',beard=false,jata=false,crown=true,tilak=true}){
  let o=`<g transform="translate(${x},${y}) scale(${s})">`;
  o+=P('M-66,-30 C-92,10 -80,80 -52,70 L-40,20Z M66,-30 C92,10 80,80 52,70 L40,20Z',INK);
  o+=P('M-58,-48 C-62,-82 62,-82 58,-48 C66,10 44,62 0,78 C-44,62 -66,10 -58,-48Z',skin,'stroke="#2a1208" stroke-width="3"');
  o+=P('M-58,-48 C-62,-82 62,-82 58,-48 C66,10 44,62 0,78 C-44,62 -66,10 -58,-48Z','url(#shade)');
  const brow=mood==='fierce'?14:0;
  for(const d of [-1,1]){o+=`<g transform="scale(${d},1)">`+P('M8,-14 C18,-32 44,-32 58,-22 C46,-4 22,-2 8,-14Z','#fff8ea',`stroke="${INK}" stroke-width="3.5"`)+C(30,-16,9,INK)+C(27,-19,2.5,'#fff')+
    line(`M6,${-34+brow} Q30,${-48} 64,${-34-brow*.4}`,INK,mood==='fierce'?9:6)+line('M56,-22 Q66,-24 72,-32',INK,3)+C(40,18,11,'#c4452f','opacity=".35"')+C(62,12,9,GOLD)+C(62,30,12,GOLD)+C(62,30,5,'#c4122f')+`</g>`}
  o+=line('M-2,-12 C-4,8 -16,22 -8,28 Q0,32 8,28',INK,3.5,'opacity=".8"');
  if(beard)o+=P('M-54,16 C-60,90 -22,128 0,136 C22,128 60,90 54,16 C36,52 18,40 0,40 C-18,40 -36,52 -54,16Z',INK)+[...Array(7)].map((_,i)=>line(`M${-36+i*12},60 q4,30 ${(3-i)*2},56`,'#6b4a3a',2)).join('');
  o+=P('M-24,46 Q0,38 24,46 Q0,64 -24,46Z','#a8101f')+line('M-4,38 C-24,28 -46,40 -56,24',INK,7)+line('M4,38 C24,28 46,40 56,24',INK,7);
  if(tilak)o+=line('M-9,-66 Q-7,-38 0,-34 Q7,-38 9,-66','#f4ead8',5)+line('M0,-68 V-40','#c4122f',6);
  if(jata)o+=P('M-60,-48 C-60,-100 -30,-110 -20,-118 C-30,-170 30,-170 20,-118 C30,-110 60,-100 60,-48 C30,-76 -30,-76 -60,-48Z',INK)+beads(-34,34,-112,10,7,'#8a3b1c');
  if(crown){o+=P('M-66,-56 L-72,-104 L-46,-88 L-38,-136 L-14,-100 L0,-168 L14,-100 L38,-136 L46,-88 L72,-104 L66,-56 Q0,-80 -66,-56Z',GOLD,'stroke="#5a3a08" stroke-width="3"')+jewel(0,-102,10)+jewel(-38,-92,6,'#1d7a55')+jewel(38,-92,6,'#1d7a55')+beads(-60,60,-62,-14,4,'#fff3d0')}
  return o+'</g>';
}
function arm(sx,sy,ex,ey,hx,hy,cloth,skin,w=34){return line(`M${sx},${sy} L${ex},${ey}`,cloth,w)+line(`M${ex},${ey} L${hx},${hy}`,skin,w*.72)+C(ex,ey,w*.38,GOLD)+C(hx,hy,w*.52,skin,'stroke="#2a1208" stroke-width="2"')+line(`M${hx-(hx-ex)*.14-9},${hy-(hy-ey)*.14} l18,0`,GOLD,8)}
function body(cloth,cloth2,id){
  const sk='M-72,10 C-110,120 -170,250 -190,330 Q-95,372 0,346 Q95,372 190,330 C170,250 110,120 72,10Z';
  let o=`<clipPath id="${id}">${P(sk,'#000')}</clipPath>`+P(sk,cloth);
  o+=`<g clip-path="url(#${id})">`;for(let i=-7;i<=7;i++)o+=P(`M${i*9},0 L${i*30-13},380 L${i*30+13},380Z`,i%2?cloth2:'#000','opacity=".38"');
  for(let y=70;y<330;y+=52)for(let x=-180;x<181;x+=30)o+=C(x+(y%3)*7,y,3.5,'#f3d27a');
  for(const y of [150,285])o+=`<rect x="-220" y="${y}" width="440" height="30" fill="${GOLD}"/>`+[...Array(24)].map((_,i)=>P(`M${-220+i*19},${y+30} l9,-24 l9,24Z`,'#a8101f')).join('');
  o+=P(sk,'url(#shade)')+'</g>';
  o+=P('M-78,-130 Q0,-150 78,-130 L62,16 Q0,34 -62,16Z',cloth,'stroke="#2a1208" stroke-width="3"')+P('M-78,-130 Q0,-150 78,-130 L62,16 Q0,34 -62,16Z','url(#shade)');
  o+=beads(-58,58,-128,56,6,'#fff3d0')+beads(-66,66,-130,92,7,'#e8b23a')+jewel(0,-36,11)+`<rect x="-66" y="2" width="132" height="26" rx="8" fill="${GOLD}"/>`+jewel(0,15,9,'#1d7a55')+P('M-20,28 L-34,170 L0,150 L34,170 L20,28Z','#a8101f','stroke="#e8b23a" stroke-width="4"');
  return o;
}
const axe=(x,y)=>line(`M${x},${y+130} L${x},${y-150}`,'#5a3418',14)+P(`M${x-4},${y-140} C${x-100},${y-170} ${x-112},${y-70} ${x-96},${y-40} C${x-62},${y-92} ${x-30},${y-84} ${x-4},${y-80}Z`,'url(#steel)','stroke="#3c434d" stroke-width="3"')+jewel(x,y-110,7);
const sword=(x,y,a)=>`<g transform="translate(${x},${y}) rotate(${a})">`+P('M-8,0 C-2,-110 24,-190 78,-250 C40,-170 26,-100 14,0Z','url(#steel)','stroke="#3c434d" stroke-width="3"')+`<rect x="-26" y="-6" width="56" height="14" rx="6" fill="${GOLD}"/>`+line('M3,6 V44','#5a3418',13)+'</g>';
const strings=(pts)=>pts.map(([x,y])=>line(`M${x},${y} L${x},-900`,'#f4ead8',2,'opacity=".55"')).join('');
const parshuram=()=>strings([[0,-330],[-150,-200],[135,-5]])+body('#d9641c','#f6a23a','a')+arm(-70,-110,-150,-110,-150,-200,'#d9641c','#d99560')+axe(-150,-215)+arm(70,-110,150,-60,135,-5,'#d9641c','#d99560')+face(0,-212,1.05,{skin:'#d99560',beard:true,jata:true,crown:false});
const ravan=()=>{let o=strings([[0,-330],[-200,-190],[160,0]])+body('#3b1250','#8a1d4a','b');
  for(const k of [-4.5,4.5,-3.5,3.5,-2.5,2.5,-1.5,1.5,-.5,.5])o+=face(k*50,-215+Math.abs(k)*8,.74-Math.abs(k)*.025,{skin:'#3f7d6e',mood:'fierce',tilak:Math.abs(k)<1});
  return o+arm(-70,-105,-215,-90,-250,-185,'#3b1250','#3f7d6e')+sword(-250,-200,-38)+arm(70,-105,165,-60,160,0,'#3b1250','#3f7d6e')};
const arjun=()=>{let o='';
  for(const r of [[330,0],[255,1]])for(let i=0;i<=(r[1]?12:16);i++){const a=Math.PI*(1.0+i/(r[1]?12:16)*1.0),x=Math.cos(a)*r[0],y=-110+Math.sin(a)*r[0]*.92;
    o+=arm(Math.cos(a)*60,-90+Math.sin(a)*30,x*.62,y*.62-40,x,y,r[1]?'#1f5f8f':'#123a5c',r[1]?'#c98a55':'#9a6a45',r[1]?24:19);}
  return strings([[0,-380]])+o+body('#15508a','#2f9bc4','c')+arm(-70,-110,-140,-40,-95,20,'#15508a','#c98a55')+arm(70,-110,140,-40,95,20,'#15508a','#c98a55')+face(0,-212,1.05,{skin:'#c98a55',mood:'fierce'});};
const card=(x,name,l1)=>`<g transform="translate(${x},900)">`+P('M-270,-62 H270 L300,0 L270,62 H-270 L-300,0Z','#5c0f12','stroke="#e8b23a" stroke-width="5"')+`<text y="0" text-anchor="middle" font-family="Kohinoor Devanagari, Devanagari Sangam MN" font-weight="700" font-size="50" fill="#ffd978">${name}</text><text y="42" text-anchor="middle" font-family="Kohinoor Devanagari, Devanagari Sangam MN" font-size="27" fill="#f4ead8">${l1}</text></g>`;
const defs=`<defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".45" stop-color="#e0a82e"/><stop offset="1" stop-color="#8a5a0c"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#7d8794"/></linearGradient>
<linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2c0" stop-opacity=".28"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#14021e" stop-opacity=".6"/></linearGradient>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a24"/><stop offset=".6" stop-color="#4a1440"/><stop offset="1" stop-color="#c2552b"/></linearGradient>
<filter id="rim" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="-6" dy="-4" stdDeviation="3" flood-color="#ffb45a" flood-opacity=".9"/><feDropShadow dx="16" dy="16" stdDeviation="14" flood-color="#000" flood-opacity=".6"/></filter></defs>`;
const here=new URL('.',import.meta.url).pathname;
const svg=(inner)=>`<!doctype html><meta charset="utf-8"><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">${defs}<rect width="1920" height="1080" fill="url(#bg)"/>${inner}</svg>`;
const put=(f,x,y,s)=>`<g filter="url(#rim)"><g transform="translate(${x},${y}) scale(${s})">${f()}</g></g>`;
writeFileSync(here+'cast.html',svg(put(parshuram,320,520,.95)+put(arjun,960,540,.95)+put(ravan,1600,530,.92)+card(320,'परशुराम','ऋषि जमदग्नि के पुत्र')+card(960,'कार्तवीर्य अर्जुन','माहिष्मती का राजा, हज़ार भुजाओं वाला')+card(1600,'रावण','दस सिर वाला लंकापति')));
let hills='<circle cx="1330" cy="430" r="210" fill="#ffd58a" opacity=".9"/>'+P('M0,720 Q300,560 640,690 T1280,660 T1920,640 V1080 H0Z','#35163c')+P('M0,800 Q500,740 960,810 T1920,790 V1080 H0Z','#12304a')+[...Array(60)].map((_,i)=>`<rect x="${(i*337)%1900}" y="${830+(i*53)%240}" width="${40+(i*29)%90}" height="3" fill="#ffc470" opacity=".5"/>`).join('');
for(const [x,h] of [[1120,200],[1220,290],[1330,360],[1440,270],[1540,190]])hills+=P(`M${x-45},720 V${720-h*.65} Q${x-40},${720-h*.9} ${x},${720-h} Q${x+40},${720-h*.9} ${x+45},${720-h*.65} V720Z`,'#24102c');
writeFileSync(here+'intro-arjun.html',svg(hills+put(arjun,640,640,1.22)+`<g transform="translate(1000,-20)">${card(430,'कार्तवीर्य अर्जुन','माहिष्मती का राजा, हज़ार भुजाओं वाला')}</g>`+'<rect width="1920" height="70" fill="#000"/><rect y="1010" width="1920" height="70" fill="#000"/>'));
