// ===== flat Kathputli rigs with 2D string physics (appended after the shared drawing helpers) =====
const lerp=(a,b,u)=>a+(b-a)*u, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=u=>u*u*(3-2*u);
const win=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const BEAT=60/112, GRAV=2400, DT=1/240, STAND=590, BAR_Y=120, UA=72, FA=66;

// ---------- choreography: only bars, hand anchors and facing are scripted ----------
function hopPath(t,t0,n,x0,x1,h=90){ // n hops from x0 to x1 starting at t0, one per beat
  const k=clamp((t-t0)/BEAT,0,n), i=Math.min(Math.floor(k),n-1), u=k>=n?1:k-i;
  return {x:lerp(x0,x1,(i+ease(u))/n), lift:(k>0&&k<n)?h*Math.sin(Math.PI*u):0};
}
// lemo-opuscar performance rules: anticipation -> action (overshoot) -> follow-through; blend every pose; hand tremor; freeze on accents
const bump=(t,a,b)=>Math.sin(Math.PI*win(t,a,b));                      // 0 -> 1 -> 0 over [a,b]
const back=u=>{const c=1.7;return u>=1?1:1+(c+1)*(u-1)**3+c*(u-1)**2;};   // ease with overshoot
const hold=(t,a,b,c,d)=>ease(win(t,a,b))*(1-ease(win(t,c,d)));          // ramp in a..b, out c..d
const L2=(p,q,u)=>[lerp(p[0],q[0],u),lerp(p[1],q[1],u)];
const tremor=(t,s)=>[2.5*Math.sin(t*2.1+s)+1.5*Math.sin(t*3.7+2*s),2*Math.sin(t*2.9+s)];
const SCRIPT={
  p(t){ // Parshuram
    const hp=hopPath(t,2.8,5,180,700),tr=tremor(t,1);let x=hp.x+tr[0],y=BAR_Y-hp.lift+tr[1]+18*bump(t,2.55,2.8),face=0,sit=0;
    let nod=0.35*hold(t,6.2,6.6,7.2,7.7);                                     // bow on "कहानी", held as a breath
    y+=30*bump(t,8.25,8.6);                                                    // crouch before the axe
    let aL=[-95,330],aR=L2([95,330],[130,40],back(win(t,8.55,8.95)));          // axe up on "परशुराम", overshoots
    nod-=0.18*hold(t,8.6,8.9,9.3,9.5);                                         // head up: wrath
    const k=hold(t,9.45,9.75,10.9,11.25);aL=L2(aL,[-210,250],k);aR=L2(aR,[210,90],k);
    face=-0.5*ease(win(t,9.3,9.6))+(4*Math.PI+0.5)*ease(win(t,9.6,10.95));      // wind-up, then twirl on "क्रोध"
    y-=40*Math.abs(Math.sin(Math.PI*clamp(t-9.6,0,1.35)/0.34))*(t>9.6&&t<10.95?1:0);
    y-=70*bump(t,10.95,11.2);                                                  // stamp on "अपार", then freeze to 11.9
    const w=ease(win(t,14.05,14.35));face+=Math.PI*w;                          // turns his back (quick, flat)
    sit=ease(win(t,14.6,15.6));y+=150*sit;nod+=0.3*sit;                         // head down: withdrawal
    aR=L2(aR,[70,360],sit);aL=L2(aL,[-80,380],sit);
    return {x,y,face,nod,sit,aL,aR};
  },
  r(t){ // Ravan
    const hp=hopPath(t,4.6,4,1720,1240),tr=tremor(t,4);let x=hp.x+tr[0],y=BAR_Y-hp.lift+tr[1]+18*bump(t,4.35,4.6),face=0,sit=0,shake=0.25;
    let nod=0.3*hold(t,6.2,6.6,7.2,7.7);
    let aL=[-170,330],aR=[90,330];
    y+=26*bump(t,11.95,12.25);                                                 // gathers himself
    aL=L2(aL,[-230,40],back(win(t,12.2,12.6)));                                // sword up, overshoots
    shake=lerp(0.25,1,hold(t,12.0,12.3,13.8,14.0));
    if(t>12.4){const h2=hopPath(t,12.4,3,1240,1130,60);x=h2.x+tr[0];y-=h2.lift;}
    aL=L2(aL,[-230,200],ease(win(t,14,14.6)));
    if(t>14.4){shake=0.6+0.4*Math.sin(t*9);y-=28*Math.abs(Math.sin(Math.PI*(t-14.4)/0.27))*(1-win(t,16.6,17.2));} // laughing bounce
    nod-=0.12*hold(t,14.4,14.7,16.5,17);
    return {x,y,face,nod,sit,aL,aR,shake};
  },
};

// ---------- physics state ----------
let PUP,simT;
const P2=(x,y)=>({x,y,px:x,py:y});
function newPup(id){const c=SCRIPT[id](0),R=P2(c.x,STAND);
  const pup={id,R,rot:0,vrot:0,squash:0,vsq:0,lag:0,vlag:0,arms:[]};
  for(const s of[-1,1]){const sh=[R.x+s*52,R.y-96],e=P2(sh[0]+s*8,sh[1]+UA),h=P2(sh[0]+s*12,sh[1]+UA+FA);
    const a=s<0?c.aL:c.aR,anc=[c.x+a[0],c.y+a[1]];pup.arms.push({s,e,h,rope:Math.hypot(h.x-anc[0],h.y-anc[1])+30});}
  return pup;}
function reset(){simT=0;PUP={p:newPup('p'),r:newPup('r')};}
function stick(p,q,L,maxOnly){const dx=q[0]-p.x,dy=q[1]-p.y,d=Math.hypot(dx,dy)||1e-6;if(maxOnly&&d<=L)return;p.x+=dx*(d-L)/d;p.y+=dy*(d-L)/d;}
function integ(p,damp){const vx=(p.x-p.px)*damp,vy=(p.y-p.py)*damp;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+GRAV*DT*DT;}
function shoulder(pup,c,s){const sx=Math.cos(c.face),r=pup.rot,lx=s*52*(Math.abs(sx)>0.2?Math.sign(sx)*Math.max(Math.abs(sx),.35):0.35),ly=-96+pup.squash*40;
  return [pup.R.x+lx*Math.cos(r)-ly*Math.sin(r),pup.R.y+lx*Math.sin(r)+ly*Math.cos(r)];}
function stepPup(pup,t){
  const c=SCRIPT[pup.id](t),R=pup.R,vy0=(R.y-R.py)/DT;
  integ(R,0.99);
  const ropeL=STAND-BAR_Y, ground=STAND+150*c.sit;
  for(let it=0;it<4;it++){stick(R,[c.x,c.y],ropeL,true);}
  // pendulum: the puppet hangs, so it trails behind the bar horizontally
  R.x+=(c.x-R.x)*0.02;
  if(R.y>ground){const impact=vy0;R.y=ground;R.py=R.y;if(impact>300)pup.vsq+=impact*0.00035;}
  const vx=(R.x-R.px)/DT;
  // body sway, skirt squash and hem lag are small damped springs
  pup.vrot+=((clamp(-vx*0.0004,-0.3,0.3)+c.nod*0)-pup.rot)*60*DT-pup.vrot*8*DT;pup.rot+=pup.vrot*DT;
  pup.vsq+=(-pup.squash)*220*DT-pup.vsq*9*DT;pup.squash+=pup.vsq*DT;
  pup.vlag+=(clamp(-vx*0.05,-50,50)-pup.lag)*90*DT-pup.vlag*7*DT;pup.lag+=pup.vlag*DT;
  // arms: two-segment pendulums, each hand pulled by its string
  for(const a of pup.arms){integ(a.e,0.985);integ(a.h,0.985);
    const anc=a.s<0?c.aL:c.aR,A=[c.x+anc[0],c.y+anc[1]],sh=shoulder(pup,c,a.s);
    for(let it=0;it<8;it++){stick(a.e,sh,UA);stick(a.h,[a.e.x,a.e.y],FA);stick(a.h,A,a.rope,true);stick(a.h,sh,UA+FA-4,true);}}
}
function simulate(t){if(!PUP||t<simT-1e-9)reset();while(simT+DT<=t+1e-9){simT+=DT;stepPup(PUP.p,simT);stepPup(PUP.r,simT);}}

// ---------- flat drawing ----------
function skirt2(id,w0,w1,h,base,band,phase,lag){ // local coords: waist at (0,0); flat bell, pleats slide with the twirl
  const d=`M${-w0},0 Q${-w1-20+lag*.5},${h-60} ${-w1+lag},${h} Q${lag},${h+22} ${w1+lag},${h} Q${w1+20+lag*.5},${h-60} ${w0},0 Z`;
  let o=`<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${base}" filter="url(#cloth)"/><g clip-path="url(#${id})">`;
  const off=((phase/(2*Math.PI))*12%1+1)%1;
  for(let i=-8;i<=8;i++){const u=(i+off)/6;o+=`<path d="M${u*w0},0 L${u*w1*1.1+lag},${h+30}" stroke="rgba(0,0,0,.2)" stroke-width="3"/>`;}
  for(const y of[h-120*(h/216),h-26]){o+=`<rect x="${-w1-60}" y="${y}" width="${2*w1+120}" height="26" fill="${band}"/>`+zig(-w1-60,w1+60,y+4,9,16,'#fff2c0',2.5);}
  for(let k=-6;k<=6;k++){const x=(k+off)*46;if(Math.abs(x)<w1-10)o+=mirror(x+lag*.7,h-60*(h/216),6);}
  return o+`</g>`;}
function weapon(kind,e,h){ // held in the hand, pointing along the forearm blended toward vertical
  const ax=h.x-e.x,ay=h.y-e.y,ang=Math.atan2(ay,ax)*180/Math.PI,a=lerp(((ang+270)%360)-270,-90,0.8);
  const body=kind=='axe'?`<path d="M-60,0 L170,0" stroke="#6b3a1a" stroke-width="11" stroke-linecap="round"/><path d="M140,-6 L154,-30 Q202,-62 230,-34 Q240,24 208,52 Q178,54 156,18 L154,10 Z" fill="#cfd6de" stroke="#6a7480" stroke-width="4"/>`+mirror(190,0,7)
    :`<rect x="-18" y="-8" width="36" height="16" fill="${GOLD}"/><path d="M18,-6 Q150,-40 260,10 Q150,-14 18,6Z" fill="#cfd6de" stroke="#6a7480" stroke-width="3"/>`;
  return `<g transform="translate(${h.x},${h.y}) rotate(${a})">${body}</g>`;}
function armSvg(pup,c,a,cloth,skin){const sh=shoulder(pup,c,a.s);return arm(sh[0],sh[1],a.h.x,a.h.y,cloth,skin).replace(`Q${(sh[0]+a.h.x)/2+18},${(sh[1]+a.h.y)/2+20}`,`Q${a.e.x},${a.e.y}`);}
function strings(pup,c,headTop){let o=string(headTop[0],headTop[1],c.x,c.y-200);for(const a of pup.arms){const an=a.s<0?c.aL:c.aR;o+=string(a.h.x,a.h.y,c.x+an[0],c.y+an[1]-200);}return o;}
function backHead(cx,cy,skin,crown,s=1){return `<g transform="translate(${cx},${cy}) scale(${s}) translate(${-cx},${-cy})"><ellipse cx="${cx}" cy="${cy}" rx="46" ry="58" fill="${skin}"/><ellipse cx="${cx}" cy="${cy-6}" rx="44" ry="54" fill="${INK}"/>`+
  (crown?`<path d="M${cx-40},${cy-44} L${cx-44},${cy-92} L${cx-22},${cy-72} L${cx},${cy-110} L${cx+22},${cy-72} L${cx+44},${cy-92} L${cx+40},${cy-44} Z" fill="${GOLD}" stroke="#7a4a0a" stroke-width="3"/>`:'')+`</g>`;}

function drawPup(id,t){
  const pup=PUP[id],c=SCRIPT[id](t),R=pup.R,front=Math.cos(c.face)>=0,sx=Math.cos(c.face),sxc=(sx<0?-1:1)*Math.min(1,Math.max(0.15,Math.abs(sx)*1.8)); // flat flip: full width except a brief squash
  const spin=Math.min(1,Math.abs(SCRIPT[id](t+0.01).face-SCRIPT[id](t-0.01).face)/0.02/12);
  const isP=id=='p',skin=isP?'#e7a46a':'#3f6c63',cloth=isP?SAFF:'#261024';
  const flare=1+0.55*spin+0.45*c.sit,sh=216*(1-0.5*c.sit)*(1-pup.squash),headY=-160+(1-Math.cos(c.nod))*0+pup.squash*40;
  // local body (rotated with sway), upper body squashed horizontally when turning like a card
  let body=skirt2('sk'+id,isP?46:50,(isP?130:140)*flare,sh,isP?SAFF:'#4a1236',isP?RED:'#d4a017',c.face,pup.lag);
  let upper=torso(0,-100+pup.squash*40,isP?SAFF:'#261024',GOLD);
  const nodRot=c.nod*40;
  if(isP){upper+=`<g transform="rotate(${nodRot} 0 ${headY+50})">`+(front?head(0,headY,skin,{beard:true})+
      `<path d="M-38,${headY-42} Q-30,${headY-100} 0,${headY-104} Q30,${headY-100} 38,${headY-42} Q0,${headY-58} -38,${headY-42}Z" fill="${INK}"/><ellipse cx="0" cy="${headY-112}" rx="26" ry="22" fill="${INK}"/>`+
      [-3,-2,-1,0,1,2,3].map(k=>`<circle cx="${k*9}" cy="${headY-94}" r="4.5" fill="#8a3a1a"/>`).join('')
      :backHead(0,headY,skin,false)+`<ellipse cx="0" cy="${headY-70}" rx="30" ry="26" fill="${INK}"/><path d="M-20,${headY+30} Q0,${headY+130} 20,${headY+30}Z" fill="${INK}"/>`)+`</g>`;}
  else{const ks=[-4.5,-3.5,-2.5,-1.5,-0.5,0.5,1.5,2.5,3.5,4.5].sort((a,b)=>Math.abs(b)-Math.abs(a));upper+=`<g transform="rotate(${nodRot} 0 ${headY+50})">`;
    for(const k of ks){const x=k*52,y=headY+Math.abs(k)*7,s=(1-Math.abs(k)*0.06)*0.78,ang=Math.sin(t*9+k*1.7)*c.shake*10;
      upper+=`<g transform="rotate(${ang} ${x} ${y+40})">`+(front?head(x,y,skin,{fierce:true,beard:false,crown:true,s}):backHead(x,y,skin,true,s))+`</g>`;}
    upper+=`</g>`;}
  const g=`<g transform="translate(${R.x},${R.y}) rotate(${pup.rot*57.3})">${body}<g transform="scale(${sxc},1)">${upper}</g></g>`;
  // arms + weapon in world space (physics), behind the body when the back is turned
  const wa=isP?pup.arms[1]:pup.arms[0];
  const arms=pup.arms.map(a=>armSvg(pup,c,a,cloth,skin)).join('')+weapon(isP?'axe':'sword',wa.e,wa.h);
  const top=[R.x,R.y+headY-(isP?130:110)];
  return strings(pup,c,top)+(front?g+arms:arms+g);}

// seated dholak player keeping the beat (kinematic)
function drummer(t){const x=1420,y=806,b=t/BEAT,hit=k=>Math.max(0,Math.cos(Math.PI*((b+k)%1)))**6,nod=Math.sin(Math.PI*b)*4;
  let o=`<g transform="translate(${x},${y}) scale(.72)">`;
  o+=`<path d="M-90,0 Q0,-60 90,0 Z" fill="#f3ead6" filter="url(#cloth)"/><path d="M-50,-40 L-44,-150 L44,-150 L50,-40Z" fill="#f3ead6" filter="url(#cloth)"/><path d="M0,-150 V-40" stroke="${GOLD}" stroke-width="6"/>`;
  o+=`<g transform="rotate(${nod} 0 -150)">`+head(0,-210,'#d99a5e',{beard:false})+`<path d="M-50,-250 Q-40,-300 0,-306 Q40,-300 50,-250 Q0,-270 -50,-250Z" fill="#c8161d"/><path d="M40,-262 q40,10 30,60" stroke="#c8161d" stroke-width="12" fill="none"/></g>`;
  o+=`<g><rect x="-80" y="-58" width="160" height="56" rx="26" fill="#8a4a22"/><path d="M-60,-58 L-40,-2 M-30,-58 L-10,-2 M0,-58 L20,-2 M30,-58 L50,-2" stroke="#f0d9a8" stroke-width="3"/><ellipse cx="-80" cy="-30" rx="12" ry="28" fill="#e9d3a4"/><ellipse cx="80" cy="-30" rx="10" ry="24" fill="#e9d3a4"/></g>`;
  for(const [s,k] of [[-1,0],[1,0.5]]){const hy=-70-30*(1-hit(k)),hx=s*84;o+=arm(s*44,-140,hx,hy,'#f3ead6','#d99a5e');}
  return o+`</g>`;}

// ---------- captions (words light up as spoken; rhyme words gold) ----------
const TEXT=["सुनो सुनो, कथा पुरानी, आज सुनाएँ एक कहानी।","फरसे वाले परशुराम, क्रोध था जिनका अपार,","फिर क्यों उनके हाथों से, न हुआ रावण-संहार?"];
const GROUP_OF=[0,1,1],RHYME=["पुरानी","कहानी","अपार","संहार"];let GROUPS=[];
window.setTimings=function(words){let i=0;GROUPS=[];TEXT.forEach((line,li)=>{const ws=line.split(' ').map(text=>({text,...words[i++]}));const gi=GROUP_OF[li];(GROUPS[gi]||(GROUPS[gi]={lines:[],show:ws[0].start-0.3})).lines.push(ws);});};
(()=>{const n=TEXT.join(' ').split(' ').length;window.setTimings(Array.from({length:n},(_,k)=>({start:2.6+k*0.55,end:2.6+k*0.55+0.5})));})();
function captions(t){const g=GROUPS.findIndex((G,i)=>t>=G.show&&(i==GROUPS.length-1||t<GROUPS[i+1].show));if(g<0)return '';
  const G=GROUPS[g],two=G.lines.length>1,cy=two?940:960,hh=two?112:72;
  let o=`<path d="M420,${cy} H1500 L1540,${cy+hh/2} L1500,${cy+hh} H420 L380,${cy+hh/2}Z" fill="#7a1410"/>`+zig(420,1500,cy+4,7,14,GOLD,2.5)+zig(420,1500,cy+hh-12,7,14,GOLD,2.5);
  G.lines.forEach((ws,li)=>{o+=`<text x="960" y="${cy+48+li*44-(two?0:2)}" text-anchor="middle" font-family="'Kohinoor Devanagari','Devanagari Sangam MN',sans-serif" font-weight="600" font-size="36">`+
    ws.map(w=>`<tspan fill="${RHYME.some(r=>w.text.includes(r))?'#ffcf4a':'#fbeed0'}" opacity="${t>=w.start?1:.35}">${w.text}</tspan>`).join(' ')+`</text>`;});return o;}

// ---------- camera: hard cuts between shots, slow push-ins inside a shot ----------
const CUTS=[7.7,11.9,14.0];
function camera(t){let c;
  if(t<7.7)c={s:lerp(1,1.12,win(t,2.6,7.7)),fx:960,fy:lerp(540,560,win(t,2.6,7.7)),blur:0};                     // audience seat, slow push
  else if(t<11.9){const p=PUP.p.R;c={s:lerp(1.75,1.95,win(t,7.7,11.9)),fx:p.x+40,fy:p.y-150,blur:3};               // follow Parshuram
    c.s*=1+0.2*(t>10.95?Math.exp(-(t-10.95)*7):0);}                                                                 // crash zoom on the "अपार" stamp
  else if(t<14){const r=PUP.r.R;c={s:lerp(1.75,1.9,win(t,11.9,14)),fx:r.x-60,fy:r.y-110,blur:3};c.s*=1+0.12*(t>12.6?Math.exp(-(t-12.6)*8):0);}
  else c={s:lerp(1.08,1.18,win(t,14,17.5)),fx:960,fy:560,blur:0};                                                  // locked wide for the ending
  if(c.s>1.4){const hw=960/c.s,hh=540/c.s;c.fx=clamp(c.fx,260+hw,1660-hw);c.fy=clamp(c.fy,60+hh,1076-hh);}     // no black bars in close-ups
  return c;}
// transition inside the medium: a bandhani cloth swishes across, the cut happens behind it
function clothWipe(t){for(const T of CUTS){const u=win(t,T-0.2,T+0.2);if(u>0&&u<1){const x=lerp(-2400,2000,u);
  return `<g transform="translate(${x},0) skewX(-8)"><rect x="0" y="-60" width="2300" height="1200" fill="url(#bandhani)" filter="url(#cloth)"/><rect x="2260" y="-60" width="40" height="1200" fill="${GOLD}"/><rect x="0" y="-60" width="40" height="1200" fill="${GOLD}"/></g>`;}}return '';}

window.render=function(t){
  simulate(t);const cam=camera(t),cp=ease(win(t,0.6,2.4));
  let w=`<rect x="-500" y="-500" width="2920" height="2080" fill="#1e0a08"/>`;
  w+=`<g filter="${cam.blur?`url(#bl${cam.blur})`:''}">${backdrop()}</g>`;
  w+=`<path d="M760,150 L540,${FLOOR} H1380 L1160,150Z" fill="url(#beam)"/>`;
  w+=`<defs><clipPath id="opening"><rect x="${OL}" y="70" width="${OR-OL}" height="${FLOOR-70}"/></clipPath></defs><g clip-path="url(#opening)">${drawPup('r',t)+drawPup('p',t)}</g><g clip-path="url(#opening)"><g transform="translate(0,${-cp*720})"><rect x="${OL}" y="150" width="${OR-OL}" height="${FLOOR-150}" fill="url(#bandhani)" filter="url(#cloth)"/>`+zig(OL,OR,FLOOR-30,10,20,GOLD,5)+`</g></g>`;
  w+=curtain(-1)+curtain(1)+drummer(t)+valance()+post(260)+post(1560);
  w+=`<rect x="260" y="${FLOOR}" width="1400" height="56" fill="#2f6b4f" filter="url(#wood)"/>`+zig(260,1660,FLOOR+14,10,20,'#fff2c0',3)+zig(260,1660,FLOOR+40,10,20,GOLD,3);
  w+=`<rect x="260" y="${FLOOR+56}" width="1400" height="400" fill="url(#frontcloth)"/>`;
  for(const x of[340,1580])w+=`<ellipse cx="${x}" cy="${FLOOR-6}" rx="40" ry="40" fill="#ffb347" opacity=".5" filter="url(#glow)"/><path d="M${x-26},${FLOOR} Q${x},${FLOOR+18} ${x+26},${FLOOR} Z" fill="#9c3e18"/><path d="M${x-5},${FLOOR-2} Q${x},${FLOOR-28} ${x+5},${FLOOR-2}Z" fill="#ffd36b"/>`;
  svg.innerHTML=DEFS+`<g transform="translate(960,540) scale(${cam.s}) translate(${-cam.fx},${-cam.fy})">${w}</g><rect width="${W}" height="${H}" fill="url(#spot)"/>`+clothWipe(t)+captions(t);
};
window.render(+(new URLSearchParams(location.search).get('t')||8));
