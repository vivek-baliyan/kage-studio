// ===== Kathputli scene, three motion tiers (appended after the shared drawing helpers) =====
// TIER 1 revered (Parshuram): always faces the viewer; only head, eyes, mudras and the axe move; light and camera carry emphasis.
// TIER 2 major (Ravan): weighty gestures and glides, no hops or spins.
// TIER 3 side cast (sutradhar, chamar attendant, drummer): full lively Kathputli motion, string physics.
const lerp=(a,b,u)=>a+(b-a)*u, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=u=>u*u*(3-2*u);
const win=(t,a,b)=>clamp((t-a)/(b-a),0,1), bump=(t,a,b)=>Math.sin(Math.PI*win(t,a,b));
const back=u=>{const c=1.7;return u>=1?1:1+(c+1)*(u-1)**3+c*(u-1)**2;};
const L2=(p,q,u)=>[lerp(p[0],q[0],u),lerp(p[1],q[1],u)];
const tremor=(t,s,a=1)=>[a*(2.5*Math.sin(t*2.1+s)+1.5*Math.sin(t*3.7+2*s)),a*2*Math.sin(t*2.9+s)];
const step8=t=>Math.floor(t*8)/8;                                            // performance beats (blinks, lids) on 8 fps
const BEAT=60/112, GRAV=2400, DT=1/240, STAND=590, UA=72, FA=66;
const T_RAUDRA=9.65, T_CALM=14.2;

// ---------- TIER 1: Parshuram ----------
function poseP(t){
  const land=ease(win(t,3.0,5.4)), tr=tremor(t,1,0.35);
  let y=STAND-680*(1-land)+(t>5.4?7*Math.exp(-(t-5.4)*5)*Math.sin((t-5.4)*14):0);  // lowered in on his strings, settles
  const x=740+tr[0]; y+=tr[1];
  const raudra=t>=T_RAUDRA&&t<T_CALM, dhy=ease(win(t,14.5,15.3));
  // hands (local to waist): right = mudras, left = holds the parashu
  let R=[70,-20],rk='open';
  const ab=ease(win(t,6.25,6.95));if(ab>0){R=L2(R,[100,-170],ab);rk=ab>.6?'abhaya':'open';}     // abhaya (protection) on "कहानी"
  if(t>=T_RAUDRA-0.25){const k=ease(win(t,T_RAUDRA-0.25,T_RAUDRA+0.2));R=L2(R,[150,-120],k);rk=k>.5?'tarjani':rk;} // tarjani: wrathful pointing
  if(t>=14.3){const k=ease(win(t,14.3,15.2));R=L2(R,[18,-8],k);rk=k>.6?'dhyana':'open';}         // dhyana (meditation) in the lap
  let Lh=[-85,-25],axe=-80;
  const up=back(win(t,8.6,9.5));Lh=L2(Lh,[-115,-215],up);axe=lerp(-80,-92,up);                   // axe raised slowly on "परशुराम"
  if(t>=14.3){const k=ease(win(t,14.3,15.2));Lh=L2(Lh,[-120,-60],k);axe=lerp(axe,-88,k);}        // set down upright beside him
  const tilt=-4*ease(win(t,T_RAUDRA,T_RAUDRA+0.5))*(t<T_CALM?1:0)+6*dhy+1.2*Math.sin(t*1.1);     // head up = resolve, down = withdrawal
  // eyes: blinks, then lids close in three 8 fps steps for dhyana
  let lid=0;for(const b of[4.4,7.3,12.9])if(t>=b&&t<b+0.125)lid=1;
  if(t>=14.6)lid=Math.min(1,Math.floor((step8(t)-14.6)/0.125+1)/3);
  return {x,y,R,rk,Lh,axe,tilt,lid,expr:raudra?'raudra':'calm',sway:0.6*Math.sin(t*1.3),
    halo:ease(win(t,8.6,9.6)),fire:raudra?ease(win(t,T_RAUDRA,T_RAUDRA+0.4)):0,calmGlow:dhy};
}
// ---------- TIER 2: Ravan ----------
function poseR(t){
  const tr=tremor(t,4,0.6);let x=lerp(1780,1250,ease(win(t,4.6,6.6)))+tr[0],y=STAND+tr[1];
  x=lerp(x,1170+tr[0],ease(win(t,12.4,13.6)));                                                  // slow, heavy advance
  let L=[-110,-20];const up=back(win(t,12.2,12.9));L=L2(L,[-190,-235],up);
  L=L2(L,[-175,-120],ease(win(t,14.1,14.7)));
  let shake=0.3;shake=lerp(shake,1,ease(win(t,12.0,12.4))*(1-ease(win(t,13.7,14))));
  const laugh=t>14.4?1-win(t,16.8,17.3):0;if(laugh>0){shake=0.7+0.3*Math.sin(t*9);y-=4*Math.abs(Math.sin(t*17))*laugh;}
  const tilt=-6*bump(t,6.2,7.4)-4*laugh*Math.abs(Math.sin(t*4.5));
  return {x,y,L,R:[95,-20],tilt,shake,sway:0.8*Math.sin(t*1.1)};
}

// ---------- TIER 3 physics (sutradhar): hanging puppet, two pendulum arms ----------
let PUP,simT,SPEAK=()=>false,WORDS=[];
const P2=(x,y)=>({x,y,px:x,py:y});
const S_STAND=790,S_BAR=320;
function scriptS(t){ // sutradhar: lively hops at each line, gestures on the words
  const tr=tremor(t,7);let x=150+tr[0],y=S_BAR+tr[1];
  for(const h of[2.45,7.55,11.8,13.95])y-=70*bump(t,h,h+BEAT*0.9);                           // a hop before each line
  let aL=[-110,320],aR=[110,320];
  for(const w of WORDS){if(t>=w.start&&t<w.end+0.15){const k=bump(t,w.start,w.end+0.15);aR=L2(aR,[230,60],k*0.8);}} // flicks with the words
  aL=L2(aL,[-60,200],bump(t,3.8,6.9)*0.7);                                                     // sweeps toward the stage
  const q=bump(t,14.4,16.2);aL=L2(aL,[-220,40],q);aR=L2(aR,[230,40],q);                       // both arms up: the question
  return {x,y,aL,aR};
}
function newS(){const c=scriptS(0),R=P2(c.x,S_STAND),pup={R,rot:0,vrot:0,squash:0,vsq:0,arms:[]};
  for(const s of[-1,1]){const sh=[R.x+s*52,R.y-96],e=P2(sh[0]+s*8,sh[1]+UA),h=P2(sh[0]+s*12,sh[1]+UA+FA);
    const a=s<0?c.aL:c.aR,anc=[c.x+a[0],c.y+a[1]];pup.arms.push({s,e,h,rope:Math.hypot(h.x-anc[0],h.y-anc[1])+30});}
  return pup;}
function stick(p,q,L,maxOnly){const dx=q[0]-p.x,dy=q[1]-p.y,d=Math.hypot(dx,dy)||1e-6;if(maxOnly&&d<=L)return;p.x+=dx*(d-L)/d;p.y+=dy*(d-L)/d;}
function integ(p,damp){const vx=(p.x-p.px)*damp,vy=(p.y-p.py)*damp;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+GRAV*DT*DT;}
const shS=(pup,s)=>{const r=pup.rot,lx=s*52,ly=-96+pup.squash*40;return [pup.R.x+lx*Math.cos(r)-ly*Math.sin(r),pup.R.y+lx*Math.sin(r)+ly*Math.cos(r)];};
function stepS(pup,t){const c=scriptS(t),R=pup.R,vy0=(R.y-R.py)/DT;integ(R,0.99);
  for(let i=0;i<4;i++)stick(R,[c.x,c.y],S_STAND-S_BAR,true);R.x+=(c.x-R.x)*0.02;
  if(R.y>S_STAND){R.y=S_STAND;R.py=R.y;if(vy0>300)pup.vsq+=vy0*0.00035;}
  const vx=(R.x-R.px)/DT;pup.vrot+=(clamp(-vx*0.0004,-0.3,0.3)-pup.rot)*60*DT-pup.vrot*8*DT;pup.rot+=pup.vrot*DT;
  pup.vsq+=(-pup.squash)*220*DT-pup.vsq*9*DT;pup.squash+=pup.vsq*DT;
  for(const a of pup.arms){integ(a.e,0.985);integ(a.h,0.985);const an=a.s<0?c.aL:c.aR,A=[c.x+an[0],c.y+an[1]],sh=shS(pup,a.s);
    for(let i=0;i<8;i++){stick(a.e,sh,UA);stick(a.h,[a.e.x,a.e.y],FA);stick(a.h,A,a.rope,true);stick(a.h,sh,UA+FA-4,true);}}}
function simulate(t){if(!PUP||t<simT-1e-9){simT=0;PUP=newS();}while(simT+DT<=t+1e-9){simT+=DT;stepS(PUP,simT);}}

// ---------- drawing helpers ----------
function skirt2(id,w0,w1,h,base,band,phase,lag){ // local coords: waist at (0,0); flat bell, pleats slide with the twirl
  const d=`M${-w0},0 Q${-w1-20+lag*.5},${h-60} ${-w1+lag},${h} Q${lag},${h+22} ${w1+lag},${h} Q${w1+20+lag*.5},${h-60} ${w0},0 Z`;
  let o=`<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${base}" filter="url(#cloth)"/><g clip-path="url(#${id})">`;
  const off=((phase/(2*Math.PI))*12%1+1)%1;
  for(let i=-8;i<=8;i++){const u=(i+off)/6;o+=`<path d="M${u*w0},0 L${u*w1*1.1+lag},${h+30}" stroke="rgba(0,0,0,.2)" stroke-width="3"/>`;}
  for(const y of[h-120*(h/216),h-26]){o+=`<rect x="${-w1-60}" y="${y}" width="${2*w1+120}" height="26" fill="${band}"/>`+zig(-w1-60,w1+60,y+4,9,16,'#fff2c0',2.5);}
  for(let k=-6;k<=6;k++){const x=(k+off)*46;if(Math.abs(x)<w1-10)o+=mirror(x+lag*.7,h-60*(h/216),6);}
  return o+`</g>`;}
function ik(sh,tg,s){let dx=tg[0]-sh[0],dy=tg[1]-sh[1],d=clamp(Math.hypot(dx,dy),12,UA+FA-1);const a=Math.atan2(dy,dx),A=Math.acos(clamp((UA*UA+d*d-FA*FA)/(2*UA*d),-1,1));
  const e1=[sh[0]+UA*Math.cos(a+A),sh[1]+UA*Math.sin(a+A)],e2=[sh[0]+UA*Math.cos(a-A),sh[1]+UA*Math.sin(a-A)];
  return {e:(s*(e1[0]-sh[0])>s*(e2[0]-sh[0]))?e1:e2,h:[sh[0]+Math.cos(a)*d,sh[1]+Math.sin(a)*d]};}
function hand(x,y,kind,skin,dir=1){ // mudras, drawn flat
  const sk=`fill="${skin}" stroke="#7a4a20" stroke-width="2.5"`;
  if(kind=='abhaya')return `<g transform="translate(${x},${y})"><rect x="-15" y="-26" width="30" height="32" rx="12" ${sk}/>`+[-10,-3.5,3.5,10].map((f,i)=>`<rect x="${f-3.5}" y="${-50+Math.abs(i-1.5)*4}" width="7" height="28" rx="3.5" ${sk}/>`).join('')+`<rect x="${-dir*24}" y="-18" width="16" height="8" rx="4" ${sk}/><circle cy="-8" r="4" fill="#c4161c"/></g>`;
  if(kind=='tarjani')return `<g transform="translate(${x},${y}) rotate(${dir>0?-20:200})"><circle r="15" ${sk}/><rect x="8" y="-5" width="36" height="9" rx="4.5" ${sk}/></g>`;
  if(kind=='dhyana')return `<g transform="translate(${x},${y})"><ellipse rx="34" ry="11" ${sk}/><ellipse cy="-6" rx="30" ry="9" ${sk}/></g>`;
  return `<circle cx="${x}" cy="${y}" r="14" ${sk}/>`;}
const axeSvg=(x,y,ang)=>`<g transform="translate(${x},${y}) rotate(${ang})"><path d="M-70,0 L170,0" stroke="#6b3a1a" stroke-width="11" stroke-linecap="round"/><path d="M140,-6 L154,-30 Q202,-62 230,-34 Q240,24 208,52 Q178,54 156,18 L154,10 Z" fill="#cfd6de" stroke="#6a7480" stroke-width="4"/>${mirror(190,0,7)}</g>`;
const swordSvg=(x,y,ang)=>`<g transform="translate(${x},${y}) rotate(${ang})"><rect x="-18" y="-8" width="36" height="16" fill="${GOLD}"/><path d="M18,-6 Q150,-40 260,10 Q150,-14 18,6Z" fill="#cfd6de" stroke="#6a7480" stroke-width="3"/></g>`;
const limb=(sh,e,h,cloth)=>`<path d="M${sh[0]},${sh[1]} L${e[0]},${e[1]} L${h[0]},${h[1]}" fill="none" stroke="${cloth}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round" filter="url(#cloth)"/>`;
function lids(cx,cy,lid,skin){if(lid<=0)return '';let o='';for(const s of[-1,1]){const x=cx+s*20,y=cy-6,id='lid'+s+Math.round(cx);
  o+=`<clipPath id="${id}"><path d="M${x-17},${y} Q${x},${y-14} ${x+17},${y} Q${x},${y+10} ${x-17},${y}Z"/></clipPath><rect clip-path="url(#${id})" x="${x-18}" y="${y-15}" width="36" height="${26*lid}" fill="${skin}"/>`;
  if(lid>=1)o+=`<path d="M${x-17},${y} Q${x},${y+7} ${x+17},${y}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;}return o;}
// prabhavali: gold leaf laid dark, then lit square by square (Gilded Illumination); fire tongues in wrath
function halo(cx,cy,t,p){if(p.halo<=0&&t<8.6)return `<circle cx="${cx}" cy="${cy}" r="112" fill="none" stroke="#5a3d10" stroke-width="16" opacity=".55"/>`;
  let o=p.calmGlow>0?`<circle cx="${cx}" cy="${cy}" r="${150}" fill="#fff1c4" opacity="${0.35*p.calmGlow}" filter="url(#glow)"/>`:'';
  if(p.fire>0)for(let i=0;i<18;i++){const a=i/18*2*Math.PI,f=0.75+0.25*Math.sin(t*11+i*2.3),r0=120,r1=r0+(26+18*f)*p.fire;
    o+=`<path d="M${cx+Math.cos(a-0.1)*r0},${cy+Math.sin(a-0.1)*r0} Q${cx+Math.cos(a+0.05)*(r1-8)},${cy+Math.sin(a+0.05)*(r1-8)} ${cx+Math.cos(a)*r1},${cy+Math.sin(a)*r1} Q${cx+Math.cos(a-0.05)*(r1-10)},${cy+Math.sin(a-0.05)*(r1-10)} ${cx+Math.cos(a+0.1)*r0},${cy+Math.sin(a+0.1)*r0}Z" fill="${i%2?'#e8541c':'#f6a21c'}" opacity=".9"/>`;}
  o+=`<circle cx="${cx}" cy="${cy}" r="112" fill="none" stroke="#5a3d10" stroke-width="18"/>`;
  for(let i=0;i<28;i++){const a=i/28*2*Math.PI,ti=8.6+i*0.035,fl=t>=ti?Math.exp(-(t-ti)*5):0,lit=t>=ti?1:0;
    const c=lit?(fl>0.3?'#fff6c8':'#e8b33a'):'#7a5518';
    o+=`<rect x="${cx+Math.cos(a)*112-7}" y="${cy+Math.sin(a)*112-7}" width="14" height="14" fill="${c}" stroke="#4a2e08" stroke-width="1" transform="rotate(${a*57.3+(i%3-1)*6} ${cx+Math.cos(a)*112} ${cy+Math.sin(a)*112})"/>`;}
  return o;}
// marigold petals: they fall when he arrives and when he withdraws
function petals(t){let o='';for(const [t0,t1,n,cx] of [[3.3,6.2,40,740],[14.6,17.5,55,740]]){for(let i=0;i<n;i++){const ts=t0+(t1-t0)*0.7*i/n;if(t<ts)continue;
  const age=t-ts,x=cx+((i*137)%440)-220+18*Math.sin(age*3+i),y=Math.min(150+age*170,FLOOR-6-(i%4)),r=(age*120+i*40)%360,col=['#f39c12','#f7c21a','#e85d1c','#c8161d'][i%4];
  o+=`<ellipse cx="${x}" cy="${y}" rx="7" ry="4.5" fill="${col}" transform="rotate(${y<FLOOR-12?r:0} ${x} ${y})"/>`;}}return o;}
function strings(pts,top){return pts.map(p=>string(p[0],p[1],p[0]+(p[0]-top)*0.02,-200)).join('');}

function drawP(t){const p=poseP(t),skin='#e7a46a';if(p.y<-300)return '';
  const rot=p.sway*Math.PI/180,W=([lx,ly])=>[p.x+lx*Math.cos(rot)-ly*Math.sin(rot),p.y+lx*Math.sin(rot)+ly*Math.cos(rot)];
  const headY=-160,hc=W([0,headY]),shL=W([-52,-96]),shR=W([52,-96]);
  const aR=ik(shR,W(p.R),1),aL=ik(shL,W(p.Lh),-1);
  let o=strings([W([0,headY-130]),aL.h,aR.h],p.x);
  o+=halo(hc[0],hc[1]-10,t,p);
  o+=`<g transform="translate(${p.x},${p.y}) rotate(${p.sway})">`+skirt2('skP',46,130,216,SAFF,RED,0,0)+
     `<g transform="translate(0,-100) scale(1,${1+0.008*Math.sin(t*1.6)}) translate(0,100)">${torso(0,-100,SAFF,GOLD)}</g></g>`;
  o+=axeSvg(aL.h[0],aL.h[1],p.axe)+limb(shL,aL.e,aL.h,SAFF)+hand(aL.h[0],aL.h[1],'open',skin,-1);
  // head: front only, expressions are swapped faces (calm / raudra) plus lids
  o+=`<g transform="translate(${p.x},${p.y}) rotate(${p.sway}) rotate(${p.tilt} 0 ${headY+50})">`+head(0,headY,skin,{beard:true,fierce:p.expr=='raudra'})+lids(0,headY,p.lid,skin)+
     `<path d="M-38,${headY-42} Q-30,${headY-100} 0,${headY-104} Q30,${headY-100} 38,${headY-42} Q0,${headY-58} -38,${headY-42}Z" fill="${INK}"/><ellipse cx="0" cy="${headY-112}" rx="26" ry="22" fill="${INK}"/>`+
     [-3,-2,-1,0,1,2,3].map(k=>`<circle cx="${k*9}" cy="${headY-94}" r="4.5" fill="#8a3a1a"/>`).join('')+`</g>`;
  o+=limb(shR,aR.e,aR.h,SAFF)+hand(aR.h[0],aR.h[1],p.rk,skin,1);
  return o;}
function drawR(t){const p=poseR(t),skin='#3f6c63',cloth='#261024';
  const rot=p.sway*Math.PI/180,W=([lx,ly])=>[p.x+lx*Math.cos(rot)-ly*Math.sin(rot),p.y+lx*Math.sin(rot)+ly*Math.cos(rot)];
  const headY=-160,shL=W([-54,-96]),shR=W([54,-96]),aL=ik(shL,W(p.L),-1),aR=ik(shR,W(p.R),1);
  let o=strings([W([0,headY-110]),aL.h,aR.h],p.x);
  o+=`<g transform="translate(${p.x},${p.y}) rotate(${p.sway})">`+skirt2('skR',50,140,216,'#4a1236','#d4a017',0,0)+torso(0,-100,cloth,GOLD)+`</g>`;
  o+=limb(shR,aR.e,aR.h,cloth)+hand(aR.h[0],aR.h[1],'open',skin,1);
  const ks=[-4.5,-3.5,-2.5,-1.5,-0.5,0.5,1.5,2.5,3.5,4.5].sort((a,b)=>Math.abs(b)-Math.abs(a));
  o+=`<g transform="translate(${p.x},${p.y}) rotate(${p.sway}) rotate(${p.tilt} 0 ${headY+50})">`;
  for(const k of ks){const x=k*52,y=headY+Math.abs(k)*7,s=(1-Math.abs(k)*0.06)*0.78,ang=Math.sin(t*9+k*1.7)*p.shake*9;
    o+=`<g transform="rotate(${ang} ${x} ${y+40})">`+head(x,y,skin,{fierce:true,beard:false,crown:true,s})+`</g>`;}
  o+=`</g>`;
  const fa=Math.atan2(aL.h[1]-aL.e[1],aL.h[0]-aL.e[0])*57.3;
  o+=swordSvg(aL.h[0],aL.h[1],lerp(((fa+270)%360)-270,-100,0.6))+limb(shL,aL.e,aL.h,cloth)+hand(aL.h[0],aL.h[1],'open',skin,-1);
  return o;}

// TIER 3: chamar attendant beside Parshuram (kinematic, on the beat; flinches at the wrath)
function attendant(t){if(t<5.2)return '';const b=t/BEAT,fl=ease(win(t,T_RAUDRA,T_RAUDRA+0.25))*(1-ease(win(t,11.2,11.8))),namas=ease(win(t,14.6,15.2));
  const x=575-28*fl,y=806-10*Math.abs(Math.sin(Math.PI*b))*(1-namas)+8*fl,sw=(28+20*fl)*Math.sin(Math.PI*b*(fl?2:1))*(1-namas);
  let o=`<g transform="translate(${x},${y}) scale(.6) rotate(${-6*fl})">`;
  o+=`<path d="M-70,0 Q0,-260 70,0Z" fill="#2f8a4c" filter="url(#cloth)"/>`+zig(-60,60,-30,8,14,GOLD,3);
  o+=`<path d="M-40,-190 L-34,-300 L34,-300 L40,-190Z" fill="#f3ead6" filter="url(#cloth)"/>`;
  o+=`<g transform="rotate(${4*Math.sin(Math.PI*b)+12*namas} 0 -300)">`+head(0,-360,'#d99a5e',{beard:false})+`<path d="M-50,-400 Q-40,-452 0,-458 Q40,-452 50,-400 Q0,-420 -50,-400Z" fill="#e8b33a"/></g>`;
  if(namas>0.6)o+=`<g transform="translate(0,-240)">${hand(-8,0,'abhaya','#d99a5e',-1)}${hand(8,0,'abhaya','#d99a5e',1)}</g>`;
  else o+=`<g transform="translate(40,-270) rotate(${sw})"><path d="M0,0 L60,-150" stroke="#8a5a22" stroke-width="8"/><path d="M60,-150 q-30,-60 10,-110 q40,50 10,110" fill="#f6f1e4" stroke="#d8cdb4" stroke-width="2"/></g>`+arm(30,-280,40,-270,'#f3ead6','#d99a5e');
  return o+`</g>`;}
// TIER 3: drummer — a roll during the wrath, a big hit on "अपार"
function drummer(t){const x=1420,y=806,roll=t>T_RAUDRA&&t<10.94,big=bump(t,10.94,11.5),b=t/BEAT*(roll?4:1),
  hit=k=>Math.max(0,Math.cos(Math.PI*((b+k)%1)))**6,nod=Math.sin(Math.PI*b)*(roll?7:4)-10*big;
  let o=`<g transform="translate(${x},${y-30*big}) scale(.72)">`;
  o+=`<path d="M-90,0 Q0,-60 90,0 Z" fill="#f3ead6" filter="url(#cloth)"/><path d="M-50,-40 L-44,-150 L44,-150 L50,-40Z" fill="#f3ead6" filter="url(#cloth)"/><path d="M0,-150 V-40" stroke="${GOLD}" stroke-width="6"/>`;
  o+=`<g transform="rotate(${nod} 0 -150)">`+head(0,-210,'#d99a5e',{beard:false})+`<path d="M-50,-250 Q-40,-300 0,-306 Q40,-300 50,-250 Q0,-270 -50,-250Z" fill="#c8161d"/><path d="M40,-262 q40,10 30,60" stroke="#c8161d" stroke-width="12" fill="none"/></g>`;
  o+=`<rect x="-80" y="-58" width="160" height="56" rx="26" fill="#8a4a22"/><path d="M-60,-58 L-40,-2 M-30,-58 L-10,-2 M0,-58 L20,-2 M30,-58 L50,-2" stroke="#f0d9a8" stroke-width="3"/><ellipse cx="-80" cy="-30" rx="12" ry="28" fill="#e9d3a4"/><ellipse cx="80" cy="-30" rx="10" ry="24" fill="#e9d3a4"/>`;
  for(const [s,k] of [[-1,0],[1,0.5]]){const hy=-70-30*(1-hit(k))-120*big,hx=s*(84+20*big);o+=arm(s*44,-140,hx,hy,'#f3ead6','#d99a5e');}
  return o+`</g>`;}
// TIER 3: the sutradhar beside the booth, speaking the couplets
function sutradhar(t){const pup=PUP,R=pup.R,skin='#d99a5e',speak=SPEAK(t),open=speak&&Math.floor(t*8)%2==0?1:0;
  const c=scriptS(t);let o=pup.arms.map(a=>string(a.h.x,a.h.y,c.x+(a.s<0?c.aL:c.aR)[0],-200)).join('')+string(R.x,R.y-300,c.x,-200);
  o+=`<g transform="translate(${R.x},${R.y}) rotate(${pup.rot*57.3}) scale(.92)">`+skirt2('skS',46,120,190*(1-pup.squash),'#f3ead6',RED,0,0)+torso(0,-100+pup.squash*40,'#f3ead6',RED)+
     `<g transform="rotate(${6*Math.sin(t*3.1)} 0 -110)">`+head(0,-160+pup.squash*40,skin,{beard:false})+
     (open?`<ellipse cx="0" cy="${-118+pup.squash*40}" rx="11" ry="8" fill="#3a0a0a"/>`:'')+
     `<path d="M-52,-200 Q-44,-262 0,-268 Q44,-262 52,-200 Q0,-222 -52,-200Z" fill="#c8161d"/><path d="M-44,-214 Q0,-236 44,-214" stroke="${GOLD}" stroke-width="5" fill="none"/></g></g>`;
  for(const a of pup.arms){const sh=shS(pup,a.s);o+=limb(sh,[a.e.x,a.e.y],[a.h.x,a.h.y],'#f3ead6')+hand(a.h.x,a.h.y,'open',skin,a.s);}
  return o;}

// ---------- captions (words light up as spoken; rhyme words gold) ----------
const TEXT=["सुनो सुनो, कथा पुरानी, आज सुनाएँ एक कहानी।","फरसे वाले परशुराम, क्रोध था जिनका अपार,","फिर क्यों उनके हाथों से, न हुआ रावण-संहार?"];
const GROUP_OF=[0,1,1],RHYME=["पुरानी","कहानी","अपार","संहार"];let GROUPS=[];
window.setTimings=function(words){let i=0;GROUPS=[];WORDS=words;SPEAK=t=>words.some(w=>t>=w.start&&t<w.end);
  TEXT.forEach((line,li)=>{const ws=line.split(' ').map(text=>({text,...words[i++]}));const gi=GROUP_OF[li];(GROUPS[gi]||(GROUPS[gi]={lines:[],show:ws[0].start-0.3})).lines.push(ws);});PUP=null;};
(()=>{const n=TEXT.join(' ').split(' ').length;window.setTimings(Array.from({length:n},(_,k)=>({start:2.6+k*0.55,end:2.6+k*0.55+0.5})));})();
function captions(t){const g=GROUPS.findIndex((G,i)=>t>=G.show&&(i==GROUPS.length-1||t<GROUPS[i+1].show));if(g<0)return '';
  const G=GROUPS[g],two=G.lines.length>1,cy=two?940:960,hh=two?112:72;
  let o=`<path d="M420,${cy} H1500 L1540,${cy+hh/2} L1500,${cy+hh} H420 L380,${cy+hh/2}Z" fill="#7a1410"/>`+zig(420,1500,cy+4,7,14,GOLD,2.5)+zig(420,1500,cy+hh-12,7,14,GOLD,2.5);
  G.lines.forEach((ws,li)=>{o+=`<text x="960" y="${cy+48+li*44-(two?0:2)}" text-anchor="middle" font-family="'Kohinoor Devanagari','Devanagari Sangam MN',sans-serif" font-weight="600" font-size="36">`+
    ws.map(w=>`<tspan fill="${RHYME.some(r=>w.text.includes(r))?'#ffcf4a':'#fbeed0'}" opacity="${t>=w.start?1:.35}">${w.text}</tspan>`).join(' ')+`</text>`;});return o;}

// ---------- camera: slow and reverent on Parshuram; cloth wipes between shots ----------
const CUTS=[7.7,11.9,14.0];
function camera(t){let c;
  if(t<7.7)c={s:lerp(1,1.1,win(t,2.6,7.7)),fx:lerp(960,900,win(t,2.6,7.7)),fy:540,blur:0};                         // audience seat, sutradhar in view
  else if(t<11.9){const p=poseP(t);c={s:lerp(1.7,2.05,ease(win(t,7.7,11.9))),fx:p.x+20,fy:p.y-170,blur:3};}          // slow push-in, halo in frame
  else if(t<14){const r=poseR(t);c={s:lerp(1.75,1.9,win(t,11.9,14)),fx:r.x-60,fy:r.y-110,blur:3};c.s*=1+0.06*(t>12.9?Math.exp(-(t-12.9)*6):0);}
  else c={s:lerp(1.1,1.35,ease(win(t,14,17.5))),fx:lerp(900,820,win(t,14,17.5)),fy:lerp(560,600,win(t,14,17.5)),blur:0}; // slow push toward the meditating sage
  if(c.s>1.4){const hw=960/c.s,hh=540/c.s;c.fx=clamp(c.fx,260+hw,1660-hw);c.fy=clamp(c.fy,60+hh,1076-hh);}
  return c;}
function clothWipe(t){for(const T of CUTS){const u=win(t,T-0.2,T+0.2);if(u>0&&u<1){const x=lerp(-2400,2000,u);
  return `<g transform="translate(${x},0) skewX(-8)"><rect x="0" y="-60" width="2300" height="1200" fill="url(#bandhani)" filter="url(#cloth)"/><rect x="2260" y="-60" width="40" height="1200" fill="${GOLD}"/><rect x="0" y="-60" width="40" height="1200" fill="${GOLD}"/></g>`;}}return '';}

window.render=function(t){
  simulate(t);const cam=camera(t),cp=ease(win(t,0.6,2.4));
  let w=`<rect x="-500" y="-500" width="2920" height="2080" fill="#1e0a08"/>`;
  w+=`<g filter="${cam.blur?`url(#bl${cam.blur})`:''}">${backdrop()}</g>`;
  w+=`<path d="M760,150 L540,${FLOOR} H1380 L1160,150Z" fill="url(#beam)"/>`;
  w+=`<defs><clipPath id="opening"><rect x="${OL}" y="70" width="${OR-OL}" height="${FLOOR-70}"/></clipPath></defs>`;
  w+=`<g clip-path="url(#opening)">${drawR(t)+drawP(t)+attendant(t)+petals(t)}</g>`;
  w+=`<g clip-path="url(#opening)"><g transform="translate(0,${-cp*720})"><rect x="${OL}" y="150" width="${OR-OL}" height="${FLOOR-150}" fill="url(#bandhani)" filter="url(#cloth)"/>`+zig(OL,OR,FLOOR-30,10,20,GOLD,5)+`</g></g>`;
  w+=curtain(-1)+curtain(1)+drummer(t)+valance()+post(260)+post(1560);
  w+=`<rect x="260" y="${FLOOR}" width="1400" height="56" fill="#2f6b4f" filter="url(#wood)"/>`+zig(260,1660,FLOOR+14,10,20,'#fff2c0',3)+zig(260,1660,FLOOR+40,10,20,GOLD,3);
  w+=`<rect x="260" y="${FLOOR+56}" width="1400" height="400" fill="url(#frontcloth)"/>`;
  for(const x of[340,1580])w+=`<ellipse cx="${x}" cy="${FLOOR-6}" rx="40" ry="40" fill="#ffb347" opacity=".5" filter="url(#glow)"/><path d="M${x-26},${FLOOR} Q${x},${FLOOR+18} ${x+26},${FLOOR} Z" fill="#9c3e18"/><path d="M${x-5},${FLOOR-2} Q${x},${FLOOR-28} ${x+5},${FLOOR-2}Z" fill="#ffd36b"/>`;
  w+=sutradhar(t);
  svg.innerHTML=DEFS+`<g transform="translate(960,540) scale(${cam.s}) translate(${-cam.fx},${-cam.fy})">${w}</g><rect width="${W}" height="${H}" fill="url(#spot)"/>`+clothWipe(t)+captions(t);
};
window.render(+(new URLSearchParams(location.search).get('t')||8));
