/* Tracks made in the track editor, from version 154 of the game on. A code of the first kind (track.js beside this file) is still built by that file, exactly as before, and older versions of the game only read that one.
   The second kind has a ground, surroundings and a width for every stretch, many more features, and features that can be as long as their stretch.
   t = {v:2, name, lift, ground (1: rides start in full snow), sky (0: up to the rider, or the number of a weather),
     c: corners [x, z, radius, kind (0 berm, 1 wooden wall), slope of the stretch behind it in percent, ground, surroundings, width],
     f: features [kind, stretch, metres from its beginning, length in metres (jumps: size times ten), level 1 to 5]}
   A stretch reaches from the end of one bend to the end of the next. The first corner is the bend in front of the gate, the last one the bend behind the finish. The side from the last to the first is the lift. */
import {polygon,trail,ss,cl,TILE,stoneY} from '../kit.js';
import old from './track.js';
const O=old.tools,I=(s,...v)=>{if(s<=1)return v[0];const i=Math.min(v.length-2,Math.floor(s-1));return v[i]+(v[i+1]-v[i])*(s-1-i)};
// what a stretch can be made of. Only ever add at the end: the number is part of every code
export const GROUNDS=[['dirt','Dirt','Packed and quick'],['stony','Stony dirt','Patches of small stones'],['gravel','Loose gravel','It gives way and shows your ruts'],['sand','Sand','Slow, the front wheel digs in'],['mud','Deep mud','Very slow, with ruts and puddles'],['wet','Wet dirt','Slippery, water stands in the dips'],['grass','Meadow','A thin worn line through the grass'],['snow','Snow','Real snow, it melts when it rains']].map(([id,name,text])=>({id,name,text}));
export const LANDS=[['hill','Open hill','Trees here and there, well away'],['meadow','Meadow','Grass and a wide view'],['light','Light woods','Single trees beside the trail'],['woods','Deep woods','Trees close to the trail, old ones with roots'],['rocks','Rocky ground','Boulders and broken stone'],['rockwood','Rocky woods','Boulders between the trees'],['canyon','Canyon','Walls of earth and rock on both sides']].map(([id,name,text])=>({id,name,text}));
export const WIDTHS=[['Narrow',1.15],['Medium',2],['Wide',3.1]].map(([name,w])=>({name,w}));
/* form. air: a jump or drop, its size is a number from 1. long: from a shortest length to the whole stretch. patch: other ground, may lie under the rest. side: beside the trail.
   min: shortest length, len: length at first, max: the longest that makes sense (none: the stretch decides), lv: what the level changes, need: metres of trail between a bend and its beginning */
export const KINDS=[
 {id:'table',name:'Table',g:'Jumps',form:'air',text:'A jump with a filled middle, rolls as well as it flies'},
 {id:'gap',name:'Gap jump',g:'Jumps',form:'air',text:'Wooden ramp, then nothing until the landing'},
 {id:'jump',name:'Dirt jump',g:'Jumps',form:'air',text:'Flies higher than a table'},
 {id:'drop',name:'Drop',g:'Drops',form:'air',text:'A plain wooden edge, landing on a slope'},
 {id:'plank',name:'Skinny',g:'Wood',form:'long',min:6,len:18,lv:'Height',need:9,text:'A narrow bridge of planks'},
 {id:'bridge',name:'Rainbow bridge',g:'Wood',form:'long',min:12,len:20,max:90,lv:'Height',need:9,text:'Planks up and over in one bow'},
 {id:'roll',name:'Rollers',g:'Shape',form:'long',min:14,len:28,lv:'Height',need:3,text:'Waves to pump'},
 {id:'ribs',name:'Bumps',g:'Shape',form:'long',min:7,len:27,lv:'Height',need:3,text:'Short ribs across the trail'},
 {id:'mud',name:'Mud',g:'Ground',form:'patch',min:3,len:12,lv:'Depth',text:'A muddy place, slow and slippery'},
 {id:'sand',name:'Sand',g:'Ground',form:'patch',min:3,len:12,lv:'Depth',text:'A sandy place, the front wheel digs in'},
 {id:'stone',name:'Gravel',g:'Ground',form:'patch',min:3,len:12,lv:'Depth',text:'Loose stones, less grip'},
 {id:'puddle',name:'Puddles',g:'Ground',form:'patch',min:4,len:12,lv:'Size',text:'Water that stands on the trail'},
 {id:'snowp',name:'Snow patch',g:'Ground',form:'patch',min:6,len:20,lv:'Depth',text:'Real snow across the trail'},
 {id:'stepup',name:'Step-up',g:'Jumps',form:'air',text:'You land higher than you take off'},
 {id:'tdrop',name:'Timber drop',g:'Drops',form:'air',text:'Round logs and rough boards, dug into the hill'},
 {id:'decks',name:'Three drops',g:'Drops',form:'air',text:'Three heights side by side, the smallest in the middle'},
 {id:'flight',name:'Wooden stairs',g:'Drops',form:'long',min:16,len:23,max:60,lv:'Height',need:8,text:'Decks one below the other, each a little drop'},
 {id:'rdrop',name:'Rock drop',g:'Drops',form:'air',text:'Off the edge of a rock'},
 {id:'walk',name:'Boardwalk',g:'Wood',form:'long',min:8,len:28,lv:'Height',need:6,text:'A wide wooden way over wet ground'},
 {id:'wave',name:'Roller bridge',g:'Wood',form:'long',min:12,len:24,lv:'Height',need:8,text:'Planks that go up and down'},
 {id:'garden',name:'Rock garden',g:'Rock',form:'long',min:5,len:16,lv:'Size of the stones',need:3,text:'Stones close together, look for the smooth line'},
 {id:'slab',name:'Rock slab',g:'Rock',form:'long',min:8,len:14,lv:'Height',need:4,text:'Bare rock to roll down, several in a row when it is long'},
 {id:'whale',name:'Rock ridge',g:'Rock',form:'long',min:12,len:18,lv:'Height',need:6,text:'Like the back of a whale, it falls off to both sides'},
 {id:'ledges',name:'Ledges',g:'Rock',form:'long',min:4,len:12,lv:'Height',need:4,text:'Small edges one after the other'},
 {id:'stairs',name:'Stone stairs',g:'Rock',form:'long',min:4,len:10,lv:'Height',need:4,text:'Steps of stone, loose arms and legs'},
 {id:'slot',name:'Boulder alley',g:'Rock',form:'long',min:5,len:15,lv:'Tightness',need:4,text:'A narrow way between big boulders'},
 {id:'roots',name:'Roots',g:'Roots and logs',form:'long',min:4,len:14,lv:'Thickness',need:2,text:'Roots of old trees across the trail'},
 {id:'rsteps',name:'Root steps',g:'Roots and logs',form:'long',min:4,len:13,lv:'Height',need:3,text:'Thick roots hold the earth, with a step behind each'},
 {id:'logs',name:'Logs to hop',g:'Roots and logs',form:'long',min:3,len:3,lv:'Thickness',need:10,text:'Fallen logs across the trail, more of them when it is long'},
 {id:'edge',name:'Log edge',g:'Roots and logs',form:'side',min:6,len:20,lv:'Drop behind it',text:'Logs hold the lower side of the trail'},
 {id:'wash',name:'Braking bumps',g:'Shape',form:'long',min:6,len:16,lv:'Height',need:2,text:'Small quick waves, let the bike work'},
 {id:'gully',name:'Gully',g:'Shape',form:'long',min:14,len:30,lv:'Depth',need:3,text:'A ditch, swing up its sides'},
 {id:'pipe',name:'Half-pipe',g:'Shape',form:'long',min:20,len:40,lv:'Height',need:6,text:'Tall round walls to both sides'},
 {id:'camber',name:'Side slope',g:'Shape',form:'long',min:10,len:20,lv:'Tilt',need:3,text:'The trail leans to one side'}];
export const NK=Object.fromEntries(KINDS.map((k,i)=>[k.id,i])),MAXC=28,MAXF=60,LIM={x:[8,504],r:[10,39],g:[0,30],size:[10,65]},LV={'Tightness':['Very wide','Wide','Medium','Tight','Very tight']},levelName=(k,v)=>(LV[KINDS[k].lv]||['Very low','Low','Medium','High','Very high'])[v-1];
const AB='abcdefghijklmnopqrstuvwxyz234567',sum=b=>{let h=17;for(const v of b)h=(h*31+v)&1023;return h},hash=c=>{let h=7;for(const q of c)h=(Math.imul(h,31)+q.charCodeAt(0))|0;return h>>>1};
export function encode(t){if(t.v!==2)return O.encode(t);const b=[],w=(v,n)=>{v=Math.max(0,Math.min(2**n-1,Math.round(v)));while(n--)b.push(v>>n&1)},nm=[...new TextEncoder().encode(t.name)].slice(0,40);
  w(2,4);w(t.lift?1:0,1);w(t.ground===1?1:0,1);w(t.sky,4);w(t.c.length,5);w(t.f.length,6);w(nm.length,6);for(const v of nm)w(v,8);
  for(const[x,z,r,k,g,s,l,d]of t.c){w(x*2,10);w(z*2,10);w(r*2-16,6);w(k,2);w(g,5);w(s,4);w(l,4);w(d,2)}for(const[k,l,m,n,v]of t.f){w(k,6);w(l,5);w(m,9);w(n,9);w(v,3)}
  while(b.length%5)b.push(0);const o=[];for(let i=0;i<b.length;i+=5)o.push(b[i]*16+b[i+1]*8+b[i+2]*4+b[i+3]*2+b[i+4]);const h=sum(o);return'm-'+[h>>5,h&31,...o].map(v=>AB[v]).join('')}
export function decode(code){const m=/^m-?([a-z2-7]{12,900})$/.exec(String(code??'').trim().toLowerCase());if(!m)return null;const o=[...m[1]].map(c=>AB.indexOf(c));if(o[2]>>1!==2)return O.decode(code);const h=o.shift()*32+o.shift();if(sum(o)!==h)return null;
  let p=0,bad=false;const w=n=>{let v=0;while(n--){const k=o[p/5|0];if(k===undefined){bad=true;return 0}v=v*2+(k>>(4-p%5)&1);p++}return v};
  w(4);const t={v:2,lift:w(1),ground:w(1),sky:w(4),c:[],f:[]},nc=w(5),nf=w(6),nn=w(6),nm=[];for(let i=0;i<nn;i++)nm.push(w(8));t.name=new TextDecoder().decode(new Uint8Array(nm));
  for(let i=0;i<nc;i++)t.c.push([w(10)/2,w(10)/2,w(6)/2+8,w(2),w(5),w(4),w(4),w(2)]);for(let i=0;i<nf;i++)t.f.push([w(6),w(5),w(9),w(9),w(3)]);return bad?null:tidy(t)}
// makes sure that whatever comes in is a course that can be built, or null
export function tidy(t){if(t?.v!==2)return O.tidy(t);try{const n=(v,a,b,d)=>Number.isFinite(+v)?cl(+v,a,b):d,c=t.c.slice(0,MAXC).map(([x,z,r,k,g,s,l,w])=>[Math.round(n(x,...LIM.x,100)*2)/2,Math.round(n(z,...LIM.x,100)*2)/2,Math.round(n(r,...LIM.r,18)*2)/2,n(k,0,1,0)|0,Math.round(n(g,...LIM.g,9)),GROUNDS[s]?s:0,LANDS[l]?l:0,WIDTHS[w]?w:1]);if(c.length<4)return null;
  const f=t.f.slice(0,MAXF).filter(f=>KINDS[f[0]]&&f[1]>=0&&f[1]<c.length-1).map(([k,l,m,q,v])=>{const K=KINDS[k];return[k|0,l|0,Math.round(n(m,0,511,20)),Math.round(K.form==='air'?n(q,...LIM.size,30):n(q,K.min,K.max||500,K.len)),n(v,1,5,3)|0]});
  return{v:2,name:String(t.name??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,24)||'My track',lift:t.lift?1:0,ground:t.ground===1?1:0,sky:t.sky>0&&t.sky<9?t.sky|0:0,c,f}}catch{return null}}
// a track of the first kind as one of the second: same line, same features, same sizes
export function upgrade(t){if(!t||t.v===2)return t;const L=[0,0,0,0,s=>I(s,10,14,18,22,26),s=>I(s,14,17,20,23,26),s=>7*(s+1),s=>Math.round(3.4*I(s,5,8,11,14,17)),...Array(3).fill(s=>I(s,5,9,14,20,28))];
  return tidy({v:2,name:t.name,lift:t.lift,ground:t.ground,sky:t.sky||0,c:t.c.map(([x,z,r,k,g])=>[x,z,r,k,g,0,0,2]),f:t.f.map(([k,l,m,s])=>[k,l,m,k<4?s*10:L[k](s),s])})}
/* metres a feature takes before and behind its place (the lip of a jump, the beginning of everything else) */
export const span=(k,q)=>{const K=KINDS[k],s=q/10;if(K.form!=='air')return[0,q];switch(K.id){
  case'table':return[I(s,3,3.6,4.3,5.4,7),I(s,8,10.3,12.4,16.4,22)];case'gap':return[9,I(s,13,14,16,18,21)];case'jump':return[9,I(s,12,14,16,19,22)];case'drop':return[I(s,10,11,13,15,17),I(s,11,14,18,24,30)];
  case'stepup':return[I(s,3.4,3.8,4.2,5,6.2),I(s,8,10.5,13.4,17,21)];case'tdrop':return[I(s,8,9,10,12,14)+2,I(s,9,11,13,16,19)];case'decks':return[I(s,12,13,14,16,18)+2,I(s,12,14,17,20,24)];case'rdrop':return[6,I(s,9,11,13,16,19)]}return[5,15]};
export const speed=(k,q,v=3)=>{const s=q/10;switch(KINDS[k].id){case'table':return I(s,6,7,8,9,11);case'gap':return I(s,8,9,10,11,12);case'jump':return I(s,7,8,9,10,11);case'drop':return I(s,6,6.5,7,8,9);case'stepup':return I(s,6.4,7.2,8,9.2,10.6);case'tdrop':return I(s,6,6.6,7.2,8,8.8);case'decks':return I(s,6.4,6.8,7.2,8,8.8);case'rdrop':return I(s,5.6,6,6.6,7.2,7.8);
  case'plank':return 5;case'bridge':return 6.5;case'roll':return 5.5;case'ribs':return 6.5;case'flight':return 6;case'walk':return 6.5;case'wave':return 5.5;case'garden':return I(v,6,5.8,5.5,5.2,5);case'slab':return 5;case'whale':return 5;case'ledges':return 4.8;case'stairs':return 4.8;case'slot':return 4.8;case'roots':return I(v,6,5.6,5.2,5,4.8);case'rsteps':return 4.8;case'logs':return 5.2;case'wash':return 6.5;case'gully':return 6.5;case'pipe':return 7;case'camber':return 5.5}return 6};
const LAY={air:0,long:0,patch:1,side:2};
/* Is there room for a feature between a and b, behind something that ends at p (null: the stretch begins there, with a bend of radius R)? Returns what is wrong, or ''.
   He comes out of the bend or off the feature before with some speed, and the slope and his legs make him faster from there. */
export function room(k,n,at,{a,b,R,g,p=null,first=false,last=false}){const K=KINDS[k],[h,v]=span(k,n),s0=at-h,s1=at+v,air=K.form==='air',q=p==null?a:p.s1,need=LAY[K.form]?0:p!=null?air?6:3:first?12:air?8:K.need;
  if(s0<q+need-.01)return p!=null?'behind '+p.name:first?'behind the gate':'behind the bend';if(s1>b+(last||LAY[K.form]?.01:-2.99))return'end';if(!air)return'';
  // measured with all three bikes: legs push well up to about 8 m/s, above 10 only the slope helps
  let e=(first&&p==null?3:p!=null?p.id==='flight'||p.id==='stairs'||p.id==='ledges'?4:p.v:Math.min(9.5,Math.sqrt(3.6*R)))**2;const w=speed(k,n)-.5;for(let x=s0-q;x>0;x--){const u=Math.sqrt(e),r=9.81*(g/100-.02)+Math.min(1.15,8.5/u-.85);e=Math.max(4,e+2*r*Math.min(1,x));if(u>13)break}return e<w*w?'run-in':''}
// how steep the trail has to be under some features: [from, to, percent]
const slopes=(f,g)=>{const a=f.lip,L=f.n,out=[];switch(f.id){
  case'slab':out.push([a-2,a+L-1,Math.max(g,I(f.lv,11,13,15,17,19))]);break;case'whale':out.push([a-1,a+L,Math.max(g,10)]);break;case'ledges':out.push([a-1,a+L,Math.max(g,I(f.lv,10,13,16,19,22))]);break;
  case'flight':{const e=L>36?L-5:L*.45;out.push([a-1,a+e,Math.max(g,L>36?I(f.lv,7,8,9.5,11,12):I(f.lv,9,10,11,12,13))],[a+e,a+L+6,2]);break}case'tdrop':case'decks':{const s=f.n/10;out.push([f.s0,a,Math.max(6,Math.min(g,10))],[a,f.s1,I(s,3,3,4,4,5)]);break}case'rdrop':out.push([f.s0-1,f.s1+2,Math.max(g,I(f.n/10,6,8,10,14,17))])}return out};
/* Everything about the line that does not need a world: corners with the radius that fits, bends, stretches [from, to], where every feature lies, and what is wrong with it. */
export function plan(t){if(t.v!==2)return O.plan(t);const n=t.c.length,bad=[],say=(text,o={})=>bad.push({text,...o}),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),V=t.c.map((p,i)=>{const a=t.c[(i+n-1)%n],b=t.c[(i+1)%n],l1=Math.max(.5,d(a,p)),l2=Math.max(.5,d(p,b)),an=Math.acos(cl(((p[0]-a[0])*(b[0]-p[0])+(p[1]-a[1])*(b[1]-p[1]))/(l1*l2),-1,1)),
    // the first stretch needs room for the gate, the last one for the finish
    r1=(l1-(i===1?34:i===n-1?64:i===0?16:4))*(i===1||i===n-1?.62:.5),r2=(l2-(i===0?34:i===n-2?64:i===n-1?16:4))*(i===0||i===n-2?.38:.5),fit=Math.max(1,Math.min(r1,r2))/Math.max(.02,Math.tan(an/2)),R=Math.min(p[2],fit);
    if(R<9.5&&an>.35&&(t.lift||i&&i<n-1))say(i===0||i===n-1?'No room for this bend at the lift':'Too sharp, there is no room for this bend',{c:i});return[p[0],p[1],an>2.7?fit:Math.max(3,R)]});
  const L=polygon(V),{bends,len,N,ds,X,Z}=L,E=k=>bends[k][1],B0=k=>bends[k][0],fin=Math.max(E(n-3)+12,B0(n-2)-50),liftA=E(n-2)+7,liftB=B0(n-1)-7,legs=t.c.slice(0,n-1).map((_,k)=>[k?E(k-1):0,k===n-2?fin-6:B0(k)]),area=legs.map(([a],k)=>[a,k===n-2?fin:E(k)]);
  const g=t.c.map(c=>c[4]),at=s=>{const i=((Math.round(s/ds)%N)+N)%N;return[X[i],Z[i]]};
  const F=t.f.map(([k,l,m,q,lv],i)=>{const[a,b]=legs[l],K=KINDS[k],v=speed(k,q,lv),[ahead,back]=span(k,q);return{i,k,id:K.id,lay:LAY[K.form],l,n:q,lv,v,lip:a+m,s0:a+m-ahead,s1:a+m+back,a,b}});
  F.sort((a,b)=>a.lip-b.lip||a.i-b.i);const q={};for(const f of F){const m=KINDS[f.k].name;q[f.k]=(q[f.k]||0)+1;f.name=t.f.filter(x=>x[0]===f.k).length>1?`${m} ${q[f.k]}`:m}
  let drop=area.reduce((q,[a,b],k)=>q+(b-a)*g[k]/100,0);for(const f of F)for(const[a,b,h]of slopes(f,g[f.l]))drop+=(b-a)*(h-g[f.l])/100;
  const side=(f,p)=>({a:f.a,b:f.b,R:V[f.l][2],g:g[f.l],p:p&&p.s1>f.a-1?p:null,first:!f.l,last:f.l===n-2}),solid=F.filter(f=>!f.lay);
  solid.forEach((f,j)=>{const w=room(f.k,f.n,f.lip,side(f,solid[j-1]));if(w)say(w==='end'?`${f.name}: ends too close to ${f.l===n-2?'the finish':'the bend'}`:w==='run-in'?`${f.name}: not enough run-up for this size`:`${f.name}: too close ${w}`,{f:f.i})});
  for(const f of F){if(!f.lay)continue;if(f.s0<f.a-.5||f.s1>f.b+.5)say(`${f.name}: reaches into ${f.l===n-2?'the finish':'the bend'}`,{f:f.i});if(f.id==='mud'||f.id==='sand'){const o=solid.find(q=>KINDS[q.k].form==='air'&&f.s1>q.s0-12&&f.s0<q.s1);if(o)say(`${f.name}: too close to ${o.name}`,{f:f.i})}}
  // a jump out of deep mud or sand does not work
  for(const f of solid)if(KINDS[f.k].form==='air'&&[3,4].includes(t.c[f.l][5]))say(`${f.name}: no speed for it in ${t.c[f.l][5]===3?'sand':'mud'}`,{f:f.i});
  const dead=!(len<9000&&fin>60&&fin<liftA-5&&liftB-liftA>30&&liftB<len);if(dead)say(fin>=liftA-5?'No room for the finish on the last stretch':'The track is too short',{c:n-1});return{v:2,dead,side,V,L,E,legs,area,fin,liftA,liftB,g,drop,F,bad,at,n,len,N,ds,bends,X,Z}}
/* The free part of a stretch around one feature: [from, to] in metres of the line, between the ones beside it. i: the feature, or -1 and a place m for a new one of kind k */
export function free(P,k,l,m,i=-1){const[a,b]=P.legs[l],K=KINDS[k],lay=LAY[K.form],at=a+m;if(lay)return[a,b];const S=P.F.filter(f=>!f.lay&&f.i!==i&&f.l===l),p=S.filter(f=>f.lip<=at).at(-1),n=S.find(f=>f.lip>at),air=K.form==='air',lo=p?p.s1+(air?6:3):a+(l===0?12:air?8:K.need);let hi=n?n.s0-(KINDS[n.k].form==='air'?6:3):b-(l===P.n-2?0:3);
  // a jump behind it keeps its run-up
  if(n&&KINDS[n.k].form==='air'){const no=p=>room(n.k,n.n,n.lip,P.side(n,p))==='run-in';if(!no(p))while(hi>lo&&no({s1:hi,v:speed(k,air?30:K.len),id:K.id,name:''}))hi-=2}
  return[lo,hi,p||null,n||null]}
/* The metre on the stretch where a feature of kind k and length or size q fits, as close to m as it can be, or -1 */
export function where(P,k,q,l,m,i=-1){const[lo,hi,p,n]=free(P,k,l,m,i),[h,v]=span(k,q),a=P.legs[l][0];let x=Math.max(Math.ceil(lo-a+h-.01),Math.min(Math.floor(hi-a-v+.01),Math.round(m)));if(x+a-h<lo-.02||x+a+v>hi+.02)return-1;if(KINDS[k].form!=='air')return x;
  const o={l,a,b:P.legs[l][1]};for(;x+a+v<=hi+.02;x++)if(!room(k,q,a+x,P.side(o,p)))return x;return-1}
// the longest or biggest that fits there
export function most(P,k,l,m,i=-1){const K=KINDS[k];if(K.form!=='air'){const[lo,hi]=free(P,k,l,m,i);return Math.min(K.max||500,Math.floor(hi-Math.ceil(lo-P.legs[l][0]-.01)-P.legs[l][0]+.01))}for(let q=LIM.size[1];q>=LIM.size[0];q--)if(where(P,k,q,l,m,i)>=0)return q;return 0}
/* ------------------------------------------------------------------ */
export function make(t,code='m-draft'){if(t.v!==2)return O.make(t,code);const P=plan(t);if(P.dead)return null;const B=trail(P.L),{bends,fin,liftA,liftB,n,F}=P,{ds,N,W,K,X,Z,TX,TZ,A,F:put,mound,deck,lips,smooth}=B,parts=[],turn=(a,b)=>{let q=0;for(let i=Math.round(a/ds);i<b/ds;i++)q+=Math.abs(K[W(i)])*ds;return q};
  const area=P.area,secAt=s=>{let k=0;while(k<n-2&&s>area[k][1])k++;return k},SEC=new Uint8Array(N),WD=A();for(let i=0;i<N;i++){const s=i*ds,k=s>liftB?0:secAt(s);SEC[i]=k;WD[i]=s>fin+8&&s<liftB?3.1:t.c[k][5]===6?Math.min(WIDTHS[t.c[k][7]].w,1.6):WIDTHS[t.c[k][7]].w;if(s<10||s>N*ds-20)WD[i]=Math.max(WD[i],2.4);if(s>fin-8&&s<fin+20)WD[i]=3.1}smooth(WD,10,2);
  const wAt=s=>WD[W(Math.round(s/ds))];
  area.forEach(([a,b],k)=>parts.push([a,b,P.g[k]]));parts.push([0,20,Math.min(7,P.g[0])]);
  // the plain drops of the first kind bring the slope they land on with them
  for(const f of F){const g0=P.g[f.l]/100;if(f.id==='drop'){const s=f.n/10,L=I(s,10,11,13,15,17);if(s<2.5)B.drop(f.name,f.lip-L,{L,r:I(s,.6,1,1.5),H:I(s,.6,1,1.5),v:f.v});else B.drop(f.name,f.lip-L,{L,r:I(s,0,0,1.5,2,2.2),H:I(s,0,0,1.5,2.4,3.4),k:I(s,0,.30,.35,.42,.46),g:Math.max(g0,.13),out:I(s,0,8,10,14,18),v:f.v,land:'sloped landing'})}for(const p of slopes(f,P.g[f.l]))parts.push(p)}
  for(const[a,b,g]of B.drops)parts.push([a,Math.min(b,fin),g]);
  const EL=B.slope({fin,liftA,liftB,grade:9,parts}),{launch}=B.flights(EL);if(EL.some(v=>!Number.isFinite(v)))return null;
  /* what lies and grows here: stones, roots, logs. Random numbers of its own for every feature, so that a change of one leaves the others as they are */
  let sd=1;const rnd=()=>{sd=(sd+0x6D2B79F5)|0;let q=Math.imul(sd^sd>>>15,1|sd);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296},rr=(a,b)=>a+(b-a)*rnd(),stones=[],roots=[],hair=[],olds=[],edges=[],cuts=[],logs=[],litter=[],banks=[],cams=[],zones=[],puds=[],white=[],SG=new Map();
  const at=(s,d)=>{const i=Math.round(s/ds),q=W(i),u=s-i*ds;return[X[q]+TX[q]*u+TZ[q]*d,Z[q]+TZ[q]*u-TX[q]*d]},wrap=v=>v-TILE*Math.floor(v/TILE);
  // no stone in another stone, and none of the big ones on a part of the trail they do not belong to
  const near=(x,z,s,r)=>{for(let i=0;i<N;i+=3){const a=i*ds;if(!t.lift&&a>liftA)break;let e=Math.abs(a-s);e=Math.min(e,N*ds-e);if(e<r*2.5+8)continue;let dx=Math.abs(X[i]-x),dz=Math.abs(Z[i]-z);if(dx>TILE/2)dx=TILE-dx;if(dz>TILE/2)dz=TILE-dz;if(dx*dx+dz*dz<(r+WD[i])**2)return true}return false};
  const stoneAt=(x,z,a,b,h,q)=>{x=wrap(x);z=wrap(z);if(stones.length>5200)return;const cx=x>>1,cz=z>>1,R=a>.8?2:1;for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(const o of SG.get((cx+i)*300+cz+j)||[])if(Math.hypot(o.x-x,o.z-z)<(o.a+o.b+a+b)*.36)return;const o={x,z,a,b,h,q:q??rnd()*3.14,k:rnd()*6|0,f:[0,1,2,3,4,5].map(i=>{const w=(i+rnd()*.8)*1.047,g=i<2?rr(.1,.35):rr(.5,1.25);return[Math.cos(w)*g,Math.sin(w)*g,i<2?rr(.72,.9):rr(.86,1.12)]})};stones.push(o);const k=cx*300+cz;SG.has(k)?SG.get(k).push(o):SG.set(k,[o])};
  const stone=(s,d,a,b,h)=>{const[x,z]=at(s,d);stoneAt(x,z,a,b,h)},crowd=(s0,l,w,m)=>{for(let k=0;k<m;k++){const a=rr(.3,.7);stone(s0+rnd()*l,(rnd()<.5?1:-1)*rr(w+.25,w+1.3),a,a*rr(.6,.9),a*rr(.35,.75))}};
  // which side of the line lies lower, from the parts of the trail around it
  const hillAt=(x,z)=>{let a=0,b=0;for(let i=0;i<N;i+=14){if(!t.lift&&i*ds>liftA)break;let dx=Math.abs(X[i]-x),dz=Math.abs(Z[i]-z);if(dx>TILE/2)dx=TILE-dx;if(dz>TILE/2)dz=TILE-dz;const w=1/(dx*dx+dz*dz+90)**2;a+=w;b+=w*EL[i]}return b/a},lower=s=>{const l=at(s,14),r=at(s,-14);return hillAt(...l)<=hillAt(...r)?1:-1};
  const smo=(H,rad)=>{const s=H.slice(),m=H.length;for(let i=0;i<m;i++){let v=0;for(let k=-rad;k<=rad;k++)v+=s[cl(i+k,0,m-1)];H[i]=v/(2*rad+1)}return H};
  // --- wood and rock
  const ends=(x,l,k=.6)=>ss(0,k,x)*ss(l,l-k,x),rough=(a=.02)=>{const p=rr(0,6),q=rr(0,6),u=rr(0,6);return(x,d)=>a*(Math.sin(x*1.9+p)*Math.cos(d*1.7+q)+.6*Math.sin(x*3.7+d*2.9+u))},rock=(form,s0,l,w,h)=>{const m=rough();deck({kind:'rock',form,s0,s1:s0+l,w,h:(x,d=0)=>.03+Math.max(0,h(x,d)+m(x,d)*ends(x,l,1.5))})};
  const hump=(x,a,b,H)=>x<a?H*ss(0,1,x/a):x<a+b?H*(.5+.5*Math.cos((x-a)/b*Math.PI)):0,fall=(H,v)=>v*Math.sqrt(2*H/11.8),lipUp=(L,r)=>{const u=Math.min(.3,r*.26);return x=>.04+(r-u-.04)*ss(0,L-3.5,x)+u*Math.pow(cl((x-L+3.5)/3.5,0,1),1.5)},soft0=y=>y>.25?y:y<-.25?0:(y+.25)**2,landing=(q,xl,k)=>{const kn=Math.max(1.2,xl*.85);return x=>x<0?0:ss(.1,.9,x)*soft0(q+k*(kn-(x<kn?kn-(kn-x)*.25:x)))};
  const steps=(name,l,D,{v,age=0,land,back=20})=>{const LM=Math.max(...D.map(q=>q.L)),J=D.map(q=>fall(q.H,v)),far=Math.max(...D.map((q,i)=>J[i]+Math.max(0,q.r-q.H)/q.k))+3,wd=Math.max(...D.map(q=>Math.abs(q.c||0)+q.w))+.35;for(const q of D)deck({kind:'ramp',tim:1,age,front:1,s0:l-q.L,s1:l,c:q.c||0,w:q.w,h:lipUp(q.L,q.r)});
    const Y=D.map((q,i)=>[q.c||0,q.w,landing(q.r-q.H,J[i],q.k)]);B.snow.push({s0:l-LM-8,s1:l+far+7,w:wd,h:()=>0,f:(x,d)=>{x-=LM+8;if(x<=0)return 0;let h=0;for(const[c,w,y]of Y)h=Math.max(h,y(x)*(1-ss(w+.1,w+.75,Math.abs(d-c))));return h}});lips.push(Math.round(l/ds));put(name,'drop',l-D[0].L,D[0].L+J[0]+5,back,v,{lip:l,land:l+J[0],H:D[0].H,text:land})};
  /* A rock comes out of the hill: beside every deck of kind 'rock' the ground climbs to its edge, with rubble around it, and no grass grows close to it */
  const bedrock=o=>{const L=o.s1-o.s0,ph=o.s0*1.7,wv=(x,q)=>.5+.3*Math.sin(x*.9+ph+q*2.1)+.2*Math.sin(x*2.3+ph*1.3+q),E2=[-1,1].map(sd=>{const h=new Float32Array(Math.ceil(L/.25)+1);for(let i=0;i<h.length;i++)h[i]=Math.max(0,o.h(cl(i*.25,.01,L-.01),sd*(o.w-.08))-.05);return smo(h,3)}),tall=Math.max(...[...E2[0]],...[...E2[1]]),up=-lower((o.s0+o.s1)/2),cross=.7;
    banks.push({s0:o.s0-3,s1:o.s1+2.5,w:o.w,h(s,d){const sd=d<0?-1:1,a=Math.abs(d)-o.w,x=s-o.s0;if(a<-.5||a>6)return 0;const h=E2[sd<0?0:1],u=cl(x/.25,0,h.length-1.001),i=u|0,y=h[i]+(h[i+1]-h[i])*(u-i),hill=sd===up?cross:0,n=wv(x,sd),k=.42+.3*n+hill*(.55-.25*n),out=1.5+1.6*n+hill*2+y*.9,al=x<0?ss(-2.4,0,x):x>L?ss(1.9,0,x-L)*ss(.35,1,a):1;return y*k*al*ss(out,.05,a)*ss(-.5,.12,a)},
     e(s,d){const x=s-o.s0,sd=d<0?-1:1,n=wv(x*1.3,sd+3),al=ss(-3,0,x)*ss(L+2.5,L,x);return al*(o.w+.5+1.5*n+(sd===up?.8*cross:.3)+Math.min(1,tall)*.5)}});
    const bed=(s,sd,a,bb,h,far)=>{const i=W(Math.round(s/ds)),d=sd*(o.w+bb*.8+far);stoneAt(X[i]+TZ[i]*d,Z[i]-TX[i]*d,a,bb,h,Math.atan2(TZ[i],TX[i])+rr(-.35,.35))},cut=L>40?40/L:1;
    for(const sd of[-1,1]){const m=Math.round(L*(sd===up?.55:.45)*Math.sqrt(cut)+2);for(let k=0;k<m;k++){const s=o.s0-1.5+(L+2.5)*(k+rnd())/m,a=rr(.6,1.5),bb=a*rr(.45,.75);bed(s,sd,a,bb,rr(.16,.42)+(.25+.35*Math.min(1.2,tall))*rnd(),(s>o.s1-.5?.9:.12)+rr(0,1.9)*rnd())}
      for(let k=0;k<L*4*cut+6;k++){const s=o.s0-2+(L+4)*rnd(),a=rr(.10,.36)*(rnd()<.2?1.5:1);bed(s,sd,a,a*rr(.6,.95),a*rr(.4,.8),(s>o.s1-.5?.8:.05)+2.6*rnd()*rnd())}}};
  /* Wooden decks stand in the hill: at its beginning a deck comes out of trodden earth, and the ground around the feet is bare, with stones in it. D: the decks that end at the same edge */
  const stand=D=>{const s0=Math.min(...D.map(o=>o.s0)),s1=D[0].s1,up=-lower((s0+s1)/2),cross=.7,ph=s0*1.3,E2=[-1,1].map(sd=>D.reduce((a,o)=>(o.c||0)*sd+o.w>(a.c||0)*sd+a.w?o:a)),W2=E2.map((o,i)=>(o.c||0)*(i?1:-1)+o.w),w=Math.max(...W2),wv=(x,q)=>.5+.3*Math.sin(x*.8+ph+q*2.1)+.2*Math.sin(x*2.1+ph*1.3+q);
    banks.push({s0:s0-3,s1:s1+2,w,h(s,d){const q=d<0?0:1,o=E2[q],sg=q?1:-1,a=Math.abs(d)-W2[q],x=s-o.s0,L=o.s1-o.s0;if(a<-.35||a>5||x>L+1||x<-2.5)return 0;const y=o.h(cl(x,.01,L-.01),0),n=wv(x,q),hill=sg===up?cross:0,k=cl(.85*(1-ss(.12,.45,x/L))+hill*(.5+.35*n),0,.92),out=.9+1.3*n+hill*2.2+y*.9;return Math.max(0,y-.06)*k*(x<0?ss(-2.2,0,x):x>L-1?ss(L+.6,L-1,x):1)*ss(out,.1,a)*ss(-.35,.1,a)},
      e(s,d){const x=s-s0,n=wv(x*1.4,d<0?4:5);return ss(-3,0,x)*ss(s1-s0+2,s1-s0-.5,x)*(W2[d<0?0:1]+.35+1.5*n)}});
    for(const q of[0,1])for(let k=0;k<Math.min(90,(s1-s0)*2.2);k++){const s=s0-1+(s1-s0+1)*rnd(),a=rr(.09,.30)*(rnd()<.12?1.7:1),d=(q?1:-1)*(W2[q]+.18+a+2.3*rnd()*rnd());stone(s,d,a,a*rr(.6,.95),a*rr(.4,.8))}};
  // --- roots
  let w1=2;const nearD=(x,z,i0)=>{let b=1e9,k=i0;for(let i=i0-26;i<i0+27;i++){const q=W(i),e=(X[q]-x)**2+(Z[q]-z)**2;if(e<b){b=e;k=i}}const q=W(k);return[k,(x-X[q])*TZ[q]-(z-Z[q])*TX[q]]},shift=p=>{for(const j of[0,1])if(p.some(a=>a[j]<0))for(const a of p)a[j]+=TILE;return p},over=(s,sg)=>{const q=W(Math.round(s/ds));return Math.atan2(sg*TX[q],-sg*TZ[q])};
  const thin=(x,z,th,L,q)=>{const m=Math.max(3,Math.round(L/.11)),p=[[x,z]];let w=0;for(let k=0;k<m;k++){w+=rr(-.35,.35)-w*.2;th+=w;x+=Math.cos(th)*L/m;z+=Math.sin(th)*L/m;p.push([x,z])}return{p:shift(p),t:q}};
  const grow=(i0,x,z,th,L,R0,{top=.070,rise=0,lv=0}={})=>{const st=.24,m=Math.max(4,Math.round(L/st)),p=[[x,z]],rs=[R0*(rise?1.5:1)],hs=[rise||-.01],ph=rr(0,6.28),fr=rr(1.5,2.9),kids=[];let w=0,i=i0,c=0;
    for(let k=1;k<=m;k++){const u=k/m;w+=rr(-.15,.15)-w*.32;th+=w;if(rnd()<.08)th+=rr(-.5,.5);x+=Math.cos(th)*st;z+=Math.sin(th)*st;const[j,d]=nearD(x,z,i);i=j;c+=st;const a=R0*(.14+.86*(1-u)**.7)*(1+(rise?.5*Math.exp(-c/.35):0)),e=Math.abs(d);
     let h=a*(1.18+.74*Math.sin(c*fr+ph)+rr(-.15,.15))-a*2.2*ss(.84,1,u);if(rise)h=Math.max(h,rise*Math.exp(-c*c/.20)+a*.8*(1-ss(.5,1.3,c)));h=Math.min(h,top+ss(w1*.7,w1+.7,e)*(rise?.5:a*.9));
     p.push([x,z]);rs.push(a);hs.push(h);if(k>1&&k<m-2&&h>-.01){if(lv<2&&a>.018&&rnd()<(lv?.10:.17))kids.push([i,x,z,th+(rnd()<.5?-1:1)*rr(.35,.95),(L-c)*rr(.45,.95)+.4,a*rr(.45,.72)]);if(rnd()<.16&&hair.length<1400)hair.push(thin(x,z,th+(rnd()<.5?-1:1)*rr(.4,1.4),rr(.35,1.3),rr(.005,.011)))}}
    if(roots.length<1500)roots.push({p:shift(p),t:R0,r:rs,h:hs});for(const[i,x,z,q,l,a]of kids)grow(i,x,z,q,l,a,{top,lv:lv+1})};
  const tree=(s,sg,m,{R0=[.045,.085],L=[3,5.6],top=.070,D=w1+rr(1.45,1.8),back=3}={})=>{const[x,z]=at(s,sg*D),i=Math.round(s/ds),a0=over(s,sg);if(near(x,z,s,3)||olds.length>=60||olds.some(o=>Math.hypot(o.x-wrap(x),o.z-wrap(z))<2.6))return;olds.push({x:wrap(x),z:wrap(z),s:rr(15,20),r:rr(0,6.28)});
    for(let k=0;k<m;k++){const a=a0+((k+rr(.15,.85))/m-.5)*2.7;grow(i,x+Math.cos(a)*.26,z+Math.sin(a)*.26,a,rr(...L)*(1-.25*Math.abs(a-a0)),rr(...R0),{top,rise:rr(.20,.32)})}
    for(let k=0;k<back;k++){const a=a0+Math.PI+(k-1)*1.0+rr(-.3,.3);grow(i,x+Math.cos(a)*.26,z+Math.sin(a)*.26,a,rr(1.2,2.4),rr(.05,.08),{rise:rr(.18,.30)})}};
  const stray=(s,sg,sl,R0,o)=>{const[x,z]=at(s,sg*(w1+rr(.6,1.7)));grow(Math.round(s/ds),x,z,over(s,sg)+sl,rr(3,5.8),R0,o)};
  const late=[];
  for(const f of F){const s=f.n/10,a=f.lip,m=f.name,L=f.n,v=f.lv,tip=KINDS[f.k].text;sd=Math.imul(f.k+3,7919)+Math.round(a*2)*31|0;w1=wAt(a+Math.min(L,20)/2);const mw=Math.max(2.5,w1+.4);switch(f.id){
    case'table':B.table(m,f.s0,I(s,.6,.85,1.1,1.5,2.1),I(s,3,3.6,4.3,5.4,7),I(s,2,2.8,3.4,4.4,6),I(s,6,7.5,9,12,16),f.v);break;
    // the landing is laid for somebody who is a little slower than he should be: falling short into the hole is what hurts
    case'gap':launch(m,a,I(s,4.5,6,7.5,9.5,11.5),f.v*.85,{v:f.v,wood:true,high:I(s,.2,.3,.4,.55,.7),pit:I(s,0,.3,.6,.9,1.1)});break;
    case'jump':launch(m,a,I(s,3.5,5,6.5,8.5,11),f.v*(s>1?.92:1),{v:f.v,high:I(s,.4,.55,.7,.9,1.1),pit:0,kind:'jump'});break;
    case'stepup':{const h=I(s,.5,.7,.9,1.15,1.45),A1=I(s,3.4,3.8,4.2,5,6.2),B1=I(s,2.6,3.5,4.4,5.4,6.6),C1=I(s,5.4,7,9,11.6,14.4),up=I(s,.2,.28,.35,.45,.55);mound(a-A1,A1+B1+C1,x=>x<A1?h*Math.pow(cl(x/A1,0,1),1.9):x<A1+B1?h+up*ss(0,B1*.7,x-A1):(h+up)*(1-ss(0,1,(x-A1-B1)/C1)),mw);lips.push(Math.round(a/ds));put(m,'jump',a-A1,A1+B1+C1,20,f.v,{lip:a,land:a+B1,tip:'Step-up, you land higher than you take off'});break}
    case'tdrop':steps(m,a,[{w:I(s,.95,1,1.05,1.15,1.25),L:I(s,8,9,10,12,14),r:I(s,.6,.9,1.25,1.9,2.6),H:I(s,.42,.58,.8,1.25,1.8),k:I(s,.12,.15,.18,.24,.3)}],{v:f.v,age:rnd(),land:'timber, with a sloped landing'});break;
    case'decks':{const q=I(s,.75,.9,1,1.3,1.6);steps(m,a,[{w:.95,L:9,r:.6*q,H:.42*q,k:.12*q},{c:2.6,w:1.0,L:11,r:1.05*q,H:.75*q,k:.18*q},{c:-2.7,w:1.05,L:I(s,12,13,14,16,18),r:1.6*q,H:1.1*q,k:.22*q}],{v:f.v,age:rnd(),land:'three heights side by side, the middle one is the smallest'});break}
    case'flight':{const c=Math.max(2,Math.round((L-3.5)/6.5)),q=(L-3.5)/(c*6.5),h=I(v,.38,.46,.55,.62,.7)*(c>7?.68:c>4?.74:c>2?.8:1),ag=rnd(),l1=[],R=i=>h*Math.min(c-i,c>4?2.2:4)+.08; // a long staircase climbs a little on every deck, so it never needs a tower
      let x=a;for(let i=0;i<c;i++){const l=(i?6.5:6.5+3.5)*q,r=R(i),r0=i?R(i-1)-h:0,u=lipUp(l,r);deck({kind:'ramp',tim:1,age:ag,front:1,s0:x+(i?.02:0),s1:x+l,w:1.05,h:i?y=>r0+(r-.14-r0)*ss(l*.2,l*.85,y)+.14*Math.pow(cl((y-l+3)/3,0,1),1.5):u});x+=l;l1.push(x);lips.push(Math.round(x/ds))}
      B.snow.push({s0:a,s1:x+8,w:1.85,h:()=>0});const xl=fall(h,f.v);put(m,'drop',a,x-a+xl+4,20,f.v,{lip:l1[0],land:x+xl,H:h,more:l1.slice(1),text:`${c} times, one step after the other`});break}
    case'rdrop':{const H=I(s,.45,.6,.8,1.05,1.35),r=I(s,.32,.35,.4,.45,.5),k=I(s,0,0,.08,.15,.2),g=slopes(f,P.g[f.l])[0][2]/100,xl=f.v*.74*Math.sqrt(2*H/11.8),kn=Math.max(1,xl*.5),end=xl+Math.max(3,xl*.45),abs=x=>-H-k*(x-xl),rel=x=>r+abs(Math.max(x,kn))+g*x*.6;deck({kind:'rock',s0:a-6,s1:a,w:1.6,h:x=>.03+(r-.03)*ss(0,4.5,x),blocks:[[0,2.5],[2.5,6]]});mound(a+.3,end+6,x=>x<end?rel(x):rel(end)*(1-ss(end,end+6,x)),2.8);lips.push(Math.round(a/ds));put(m,'drop',a-6,6+xl+5,18,f.v,{lip:a,land:a+xl,H,text:'off the edge of a rock',sf:'rock',rock:1});break}
    case'plank':{const h=I(v,.4,.5,.55,.6,.65),w=I(v,1.2,1,.8,.7,.6),r=Math.min(4.5,L*.4);deck({kind:'plank',s0:a,s1:a+L,w:w/2,h:x=>h*ss(0,r,x)*ss(L,L-r,x)+.05});put(m,'balance',a,L,14,f.v,{w});break}
    case'bridge':B.plank(m,a,L,I(v,.7,.9,1.1,1.4,1.7)*Math.min(1,L/14),I(v,2.2,2.1,2,1.8,1.6),f.v,0,1);break;
    case'walk':{const h=I(v,.12,.25,.4,.6,.9),r=Math.min(4,L*.4);deck({kind:'plank',s0:a,s1:a+L,w:.8,h:x=>(h+.08*Math.sin(x*.5))*ss(0,r,x)*ss(L,L-r,x)+.05});put(m,'balance',a,L,12,f.v,{w:1.6});break}
    case'wave':{const h=I(v,.10,.14,.18,.23,.28),c=Math.max(1,Math.round(L/6)),l=L/c;deck({kind:'plank',s0:a,s1:a+L,w:.75,h:x=>(.18+h*(1-Math.cos(x/l*6.2832)))*ss(0,3.5,x)*ss(L,L-3.5,x)+.05});put(m,'balance',a,L,12,f.v,{w:1.5});break}
    case'roll':{const c=Math.max(1,Math.round(L/7)),l=L/c;mound(a,L,x=>I(v,.22,.26,.3,.33,.36)*(1-Math.cos(x/l*6.2832))*ss(0,6,x)*ss(L,L-6,x),mw+.5);put(m,'rollers',a,L,16,f.v);break}
    case'ribs':{const h=I(v,.07,.09,.11,.13,.15);for(let j=0;j*3.4+2.9<L;j++)mound(a+j*3.4,3,x=>h*(.6+.4*Math.cos(j*2.7))*Math.sin(x*Math.PI/3)**2,Math.min(1.85,mw));put(m,'rocks',a,L,18,f.v,{tip:'Bumps, stay loose'});break}
    case'wash':{const h=I(v,.03,.04,.05,.06,.07);mound(a,L,x=>h*(1-Math.cos(x/2*6.2832))*ss(0,2,x)*ss(L,L-2,x),mw);put(m,'rollers',a,L,12,f.v,{tip:'Braking bumps, let the bike work under you'});break}
    case'gully':{const q=I(v,.4,.7,1,1.25,1.5);B.snow.push({s0:a,s1:a+L,w:3.4,h:()=>0,g:(x,d)=>(Math.min(1.5*q,.13*q*d*d)-.25*q)*ss(0,6,x)*ss(L,L-6,x)});put(m,'berm',a,L,10,f.v,{tip:'Gully, swing up its sides'});break}
    case'pipe':{const H=I(v,1.1,1.5,1.9,2.3,2.7),R=I(v,2.6,2.9,3.1,3.3,3.5);B.snow.push({s0:a,s1:a+L,w:5.4,pipe:1,h:()=>0,g:(x,d)=>{const e=Math.max(0,d-1.3),y=e<R?R-Math.sqrt(R*R-Math.min(e,R*.97)**2):R;return Math.min(H,y)*ss(0,8,x)*ss(L,L-8,x)}});put(m,'berm',a,L,12,f.v,{tip:'Half-pipe, ride up its walls'});break}
    case'camber':cams.push([a,a+L,I(v,.05,.09,.13,.17,.21)*lower(a+L/2)]);put(m,'berm',a,L,10,f.v,{tip:'The trail leans to the side, keep your weight on the upper foot'});break;
    case'garden':{const q=I(v,.4,.7,1,1.25,1.5),w=Math.min(w1,1.6);for(let k=0;k<Math.min(L*7,900);k++){const s1=a+rnd()*L,d=(rnd()+rnd()-1)*(w+1.4),e=Math.abs(d),c=ss(.35,1.1,e),b=rr(.22,.42)+c*rnd()*.35;stone(s1,d,b,b*rr(.6,.95),cl((rr(.04,.075)+c*rr(.02,.22))*(.5+.5*q)*1,0,b*.6))}for(let k=0;k<L*.5;k++){const b=rr(.5,1.0)*(.8+.2*q);stone(a+rnd()*L,(rnd()<.5?1:-1)*(w+b+rr(.4,1.8)),b,b*rr(.6,.9),b*rr(.45,.8))}litter.push([a,a+L,.6]);zones.push(['stone',a,a+L,.45]);put(m,'rocks',a,L,14,f.v);break}
    case'slab':{const c=Math.max(1,Math.round(L/13)),l=L/c;for(let i=0;i<c;i++){const H=I(v,.5,.85,1.2,1.6,2)*Math.min(1.15,l/11)*rr(.9,1.05),a1=l*.45,b1=l*.55,w=rr(1.8,2.1),p=rr(0,6);rock('slab',a+i*l+.02,l-.04,w,(x,d)=>hump(x,a1,b1,H)*(1-(.28+.14*Math.sin(x*.9+p+(d<0?2:0)))*Math.pow(Math.abs(d)/w,2.6)))}crowd(a,L,1.9,Math.min(60,L));put(m,'rocks',a,L,14,f.v,{sf:'rock',tip:'Slowly over the edge, weight back, let it roll out'});break}
    case'whale':{const H=I(v,.4,.65,.9,1.15,1.4),q=Math.min(6.5,L*.36),b=q,w=1.8,md=L-q-b;rock('spine',a,L,w,(x,d)=>{const p=x<q?ss(0,q,x):x<q+md?1+.10*Math.sin((x-q)*.55):1.0*(.5+.5*Math.cos((x-q-md)/b*Math.PI));return H*p*(1-.62*Math.pow(Math.abs(d)/w,2.2))});crowd(a,L,w,Math.min(50,L*.8));put(m,'rocks',a,L,14,f.v,{sf:'rock',tip:'Stay on top of the ridge, it falls off to both sides'});break}
    case'ledges':{const c=[0];while(c.at(-1)<L-1.7)c.push(c.at(-1)+rr(1.15,1.7));c.push(L);const k=I(v,.07,.11,.15,.18,.21),p=rr(0,6);rock('ledges',a,L,1.7,(x,d)=>{x=cl(x+.12*Math.sin(d*1.3+p),0,L-.001);let i=Math.min(c.length-2,Math.floor(x/1.7));while(c[i+1]<=x)i++;const u=x-c[i],l=c[i+1]-c[i];return k*u*ss(l,l-.16,u)*(.75+.25*ss(0,1,i))});crowd(a,L,1.7,Math.min(60,L*1.2));put(m,'rocks',a,L,14,f.v,{sf:'rock',tip:'Ledges one after the other, loose arms and legs'});break}
    case'stairs':{const c=Math.max(2,Math.round(L/1.5)),l=L/c,h=I(v,.08,.115,.15,.175,.20);deck({kind:'rock',s0:a,s1:a+L,w:1.5,h:x=>.04+h*((x/l)%1)*Math.min(1,x/l+.3),blocks:Array.from({length:c},(_,i)=>[i*l,(i+1)*l]),steps:1});crowd(a,L,1.5,Math.min(60,L*1.4));put(m,'rocks',a,L,12,f.v,{sf:'rock',tip:`Stone stairs, ${c} steps, loose arms and legs`});break}
    case'slot':{const g=I(v,1.7,1.4,1.18,1.05,.95);for(const q of[-1,1])for(let s1=a+rr(0,.6);s1<a+L;){const b=rr(.8,1.35),c=b*rr(.6,.8);stone(s1+b*.5,q*(g+c+rr(0,.2)),b,c,rr(.75,1.25));s1+=b*rr(1.15,1.45)}for(let k=0;k<Math.min(L*4,300);k++){const b=rr(.22,.42);stone(a+rnd()*L,(rnd()-.5)*2,b,b*rr(.6,.95),rr(.03,.07))}litter.push([a,a+L,.8]);put(m,'rocks',a,L,14,f.v,{sf:'rock',tip:'Between the boulders, look at the way out'});break}
    case'roots':{const top=I(v,.032,.045,.058,.070,.078),q=I(v,.55,.75,.9,1.05,1.2),c=Math.max(1,Math.round(L/6.5));let sg=rnd()<.5?1:-1;for(let i=0;i<c;i++){tree(a+(i+rr(.3,.7))*L/c,sg,I(v,3,4,5,5,6)|0,{R0:[.045*q,.08*q],top});sg=-sg}for(let i=0;i<Math.min(90,L*I(v,.25,.35,.45,.6,.8));i++)stray(a+rnd()*L,rnd()<.5?1:-1,rr(-.9,.9),rr(.034,.066)*q,{top});litter.push([a-1,a+L+1,1.5]);put(m,'roots',a,L,12,f.v);break}
    case'rsteps':{const c=Math.max(1,Math.round(L/2.7)),H=I(v,.045,.06,.078,.095,.115),S=[],w=w1+.45,bend=(o,d)=>o.s+o.a*d+.10*Math.sin(d*2.1+o.f);for(let k=0;k<c;k++)S.push({s:(k+1)*L/c-.5+rr(-.25,.25),a:rr(-.22,.22),f:rr(0,6),H:H*rr(.95,1.3)});
      B.snow.push({s0:a,s1:a+L+1,w,h:()=>0,g:(x,_,d)=>{d=cl(d,-w,w);const k0=Math.max(0,Math.floor(x/(L/c))-2);let b0=k0?bend(S[k0-1],d)+.34:0;for(let k=k0;k<S.length;k++){const o=S[k],b=bend(o,d);if(x<b)return x<b0?0:o.H*Math.pow(cl((x-b0)/(b-b0),0,1),1.4);if(x<b+.34)return o.H*(1-ss(b+.04,b+.34,x));b0=b+.34}return 0}});
      for(const o of S){const sg=rnd()<.5?1:-1,p=[],rs=[],hs=[],e0=w+rr(.8,1.5),e1=w+rr(.3,1.1),R0=rr(.058,.076),q=Math.ceil((e0+e1)/.24);for(let k=0;k<=q;k++){const u=k/q,d=sg*(e0-(e0+e1)*u);p.push(at(a+bend(o,cl(d,-w-.4,w+.4)),d));rs.push(R0*(1-.4*u)*rr(.93,1.07));hs.push(u<.06||u>.93?-.03:.030+.012*Math.sin(d*2.6+o.f))}for(let k=0;k<2;k++){const b=p[2+(rnd()*(q-4)|0)];grow(Math.round((a+o.s)/ds),b[0],b[1],over(a,sg)+rr(-1.4,1.4),rr(1,2.2),R0*.5,{lv:1})}roots.push({p:shift(p),t:R0,r:rs,h:hs})}
      for(let i=0,sg=1;i<c;i+=2,sg=-sg)if(i*L/c<90)tree(a+(i+.5)*L/c,sg,3,{R0:[.04,.06],top:.055});litter.push([a-1,a+L+1,1.5]);put(m,'roots',a,L,12,f.v);break}
    case'logs':{const H=I(v,.08,.11,.145,.175,.205),c=Math.max(1,1+Math.floor((L-3)/11)),g=c>1?(L-3)/(c-1):0,l1=[];for(let i=0;i<c;i++){const s1=a+1.5+i*g,w=w1+1.9,sk=rr(-.12,.12),p=[at(s1-sk*w,w),at(s1+sk*w,-w*rr(.8,1))];shift(p);logs.push({a:p[0],b:p[1],H,r:H*.55+rr(.05,.07)});l1.push(s1)}put(m,'log',a,L,14,f.v,{lip:l1[0],lips:l1,H,sf:'wood',tip:c>1?`${c} fallen logs, ${Math.round(H*100)} cm high, hop over them`:`Fallen log, ${Math.round(H*100)} cm high, hop over it`});break}
    case'edge':{const low=lower(a+L/2),drop=I(v,.10,.17,.24,.30,.36);let s1=a+.2;w1=Math.min(...[0,.25,.5,.75,1].map(u=>wAt(a+L*u)));const dl=w1+.55;while(s1<a+L-1.6){let l=Math.min(rr(2.5,4.3),a+L-s1);if(a+L-s1-l<1.6)l=Math.min(a+L-s1,4.9);const q=rr(.085,.125),o=rr(-.03,.03),p=shift([at(s1,low*(dl+o)),at(s1+l,low*(dl+o+rr(-.05,.05)))]),[b,c]=p;edges.push({a:b,b:c,r:q,H:q*rr(1.2,1.5),out:[(c[1]-b[1])/l*low,-(c[0]-b[0])/l*low],low:drop>.25,id:rnd()});s1+=l+rr(.03,.14)}cuts.push({s0:a,s1:a+L,sd:low,d:dl,drop});break}
    case'mud':zones.push(['mud',a,a+L,I(v,.45,.65,.85,.92,1)]);for(let x=a+L/2-Math.floor(L/14)*5;L>=8&&x<a+L-3;x+=10)puds.push([x,rnd()<.5?1.0:-1.0,1.7,1.25,I(v,.04,.055,.07,.08,.09)]);break;
    case'sand':zones.push(['sand',a,a+L,I(v,.09,.10,.12,.13,.15)]);break;case'stone':zones.push(['stone',a,a+L,I(v,.5,.7,.85,.92,1)]);break;
    case'puddle':{const q=I(v,.8,1.05,1.3,1.6,1.9),st=q*3+1.2;for(let x=a+Math.min(L/2,q*1.4),i=0;x<a+L-q*.6;x+=st*rr(.85,1.2),i++)puds.push([x,(i%2?1:-1)*rr(.2,.9),q*1.25,q*.8,I(v,.045,.055,.065,.075,.085)]);zones.push(['mud',a,a+L,.4]);break}
    case'snowp':white.push([a,a+L,I(v,.035,.06,.09,.13,.18),7]);break}}
  sd=77;for(const o of B.wood)if(o.kind==='rock')bedrock(o);{const M=new Map();for(const o of B.wood)if(o.tim){const q=o.s1.toFixed(1);M.has(q)?M.get(q).push(o):M.set(q,[o])}for(const D of M.values())stand(D)}
  // bends: a wall ride where one was chosen, and a name for every real berm
  let nb=0,nw=0;for(let k=1;k<n-1;k++){const[a,b]=bends[k-1],q=turn(a,b);if(b>fin||q<.3)continue;if(t.c[k][3]===1&&b-a>9)B.wall(`Wall ride ${++nw}`,[k-1],9);else if(q>1.1)B.berm(`Berm ${++nb}`,[k-1],7.5)}
  const solid=B.feats.splice(0).sort((a,b)=>a.s0-b.s0);B.feats.push(...solid);lips.sort((a,b)=>a-b);
  /* --- the ground of every stretch */
  const jumps=B.feats.filter(f=>f.lip!=null&&f.kind!=='log'),hasDeck=(a,b)=>B.wood.some(o=>o.s1>a&&o.s0<b);
  area.forEach(([a,b],k)=>{const G=GROUNDS[t.c[k][5]].id;sd=k*997+5;a=k?a:a+3;if(G==='stony')for(let s=a+rr(0,5);s<b-3;){const l=Math.min(rr(4,13),b-s);zones.push(['stone',s,s+l,rr(.35,.6)]);s+=l+rr(3,9)}else if(G==='gravel')zones.push(['stone',a,b,.92]);else if(G==='sand')zones.push(['sand',a,b,.12]);
    else if(G==='mud'||G==='wet'){const w=G==='wet';if(w){for(let s=a+rr(0,4);s<b-3;){const l=Math.min(rr(6,16),b-s);zones.push(['mud',s,s+l,rr(.3,.5)]);s+=l+rr(2,7)}}else zones.push(['mud',a,b,.88]);for(let s=a+rr(4,9);s<b-4;s+=rr(9,17))if(!jumps.some(f=>s>f.s0-16&&s<(f.land??f.s1)+6)&&!hasDeck(s-3,s+3))puds.push([s,rr(-1,1)*Math.min(1,wAt(s)*.6),rr(1,1.9),rr(.7,1.25),w?.05:.07])}
    else if(G==='snow')white.push([a-2,b,.07,16])});
  const soilPlan=(G,z,pud)=>{for(const[k,a,b,v]of zones)z(k,a,b,v);for(const p of puds)pud(...p)};
  /* --- the surroundings of every stretch */
  const LD=t.c.map(c=>LANDS[c[6]].id),wild=new Float32Array(N);
  area.forEach(([a,b],k)=>{const G=LD[k],L=b-a;sd=k*1777+9;const rocky=G==='rocks'?1.75:G==='rockwood'?1.2:G==='canyon'?1:0;
    if(G==='canyon')for(let i=Math.round(a/ds);i<b/ds;i++)wild[W(i)]=1;
    if(rocky){const big=(s,d,a1,h)=>{const[x,z]=at(s,d);if(!near(x,z,s,a1+1.5))stoneAt(x,z,a1,a1*rr(.55,.85),h)};
      // boulders lie in groups, with broken stone around them
      for(let s=a+rr(2,6);s<b;s+=rr(3.5,8)/rocky){const sg=rnd()<.5?1:-1,big1=rnd()<.22,d0=wAt(s)+(big1?rr(3.4,11):rr(1.5,8)),m=1+(rnd()*4|0),r0=big1?rr(1.9,3):rr(.7,1.8);if(jumps.some(f=>s>(f.lip??f.s0)-2&&s<f.s1+4)&&d0<6)continue;
        for(let q=0;q<m;q++){const r=r0*(q?rr(.35,.75):1),ds1=q?rr(-2.2,2.2):0,dd=q?rr(-1,2.2):0;if(d0+dd-r<wAt(s)+.8)continue;big(s+ds1,sg*(d0+dd),r,r*rr(.55,1.0))}for(let q=0;q<9;q++){const r=rr(.10,.42);const d=sg*(d0+rr(-2.4,2.8));if(Math.abs(d)<wAt(s)+r+.25)continue;big(s+rr(-3,3),d,r,r*rr(.4,.8))}}
      for(let i=0;i<L*1.4*rocky;i++){const r=rr(.08,.3),s=a+rnd()*L;big(s,(rnd()<.5?1:-1)*(wAt(s)+r+.2+5*rnd()*rnd()),r,r*rr(.4,.8))}}
    if(G==='woods')for(let s=a+rr(6,14),sg=rnd()<.5?1:-1;s<b-3;s+=rr(13,24),sg=-sg){w1=wAt(s);if(Math.abs(K[W(Math.round(s/ds))])>.03||jumps.some(f=>s>f.s0-2&&s<f.s1+5)||hasDeck(s-2,s+2)||cuts.some(c=>s>c.s0-2&&s<c.s1+2))continue;tree(s,sg,2+(rnd()*2|0),{R0:[.04,.065],L:[1.4,3],top:.045,D:w1+rr(1.7,2.4),back:4})}
    if(G==='woods'||G==='rockwood')litter.push([a,b,.5]);
    // now and then a trunk that has fallen beside the trail
    if(G==='woods'||G==='light'||G==='rockwood')for(let s=a+rr(10,26);s<b-6;s+=rr(24,52)){const sg=rnd()<.5?1:-1,d=wAt(s)+rr(2.6,5.5),l=rr(4,8),e=rr(-.6,1.8),r=rr(.13,.22),p=[at(s,sg*d),at(s+l,sg*(d+e))];if(Math.min(d,d+e)<wAt(s+l)+1.6||p.some(q=>near(q[0],q[1],s,3))||jumps.some(f=>s+l>f.s0&&s<f.s1+5))continue;shift(p);logs.push({a:p[0],b:p[1],H:r*1.55,r})}});
  smooth(wild,14,2);for(let i=0;i<N;i++)if(i*ds>fin-4&&i*ds<liftB)wild[i]*=1-ss(fin-4,fin+6,i*ds);
  // which stretch is near a place: cells of 4 metres, up to 44 metres from the trail
  const FG=128,FD=new Float32Array(FG*FG).fill(1e9),FI=new Int16Array(FG*FG);for(let i=0;i<N;i+=6){if(!t.lift&&i*ds>liftA)break;const ci=Math.round(X[i]/4),cj=Math.round(Z[i]/4);for(let b=-11;b<=11;b++)for(let a=-11;a<=11;a++){const dx=(ci+a)*4-X[i],dz=(cj+b)*4-Z[i],q=dx*dx+dz*dz,k=((cj+b)&127)*FG+((ci+a)&127);if(q<FD[k]){FD[k]=q;FI[k]=i}}}
  const field=(x,z)=>(Math.round(z/4)&127)*FG+(Math.round(x/4)&127);
  const wood=(x,z,d,q)=>{const k=field(x,z),e=Math.min(d,Math.sqrt(FD[k]));if(e>60)return .10;const i=d<1e3?q:FI[k],s=i*ds;if(s>liftA&&s<liftB)return e<9?0:.09;let G=LD[secAt(cl(s+7*Math.sin(x*.31+z*.17),0,fin))];const w=WD[i],bh=T.BH[i]>.4?2.6:0,m=w+bh+(jumps.some(f=>s>f.s0-3&&s<f.s1+8)?1.6:0),far=.09;
    if(s<14||s>fin-10)return e<9?0:.08;
    switch(G){case'meadow':return e<30?0:.04;case'light':return e<m+3.2?0:e<24?.13:far;case'woods':return e<m+1.9?0:e<30?.42:.16;case'rocks':return e<m+5?0:e<26?.025:far;case'rockwood':return e<m+2.2?0:e<28?.24:.12;case'canyon':return e<9?0:e<26?.12:far}return e<13.4?0:.11};
  const half=s=>WD[W(Math.round(s/ds))],T=B.finish({EL,fin,liftA,liftB,name:t.name,code,fall:EL[0]-Math.min(...EL),half,plan:soilPlan,guns:[],...(t.lift?{}:{lift:false}),pace:B.pacer(EL,{top:9.5})}),{BH,BK,BS}=T,snow=B.snow,wd=B.wood;T.own=P;
  for(const[a,b,k]of cams)for(let i=Math.round(a/ds);i<b/ds;i++)BK[W(i)]+=k*ss(a,a+5,i*ds)*ss(b,b-5,i*ds);
  for(let i=0;i<N;i++)if(t.c[SEC[i]][5]===6&&BH[i]>0)BH[i]*=.6; // no built berm on a meadow
  const lerpA=(Q,s)=>{const u=s/ds,k=Math.floor(u),v=u-k;return Q[W(k)]*(1-v)+Q[W(k+1)]*v},NONE=[],bins=(L,p)=>{const M=[];for(const m of L)for(let k=Math.floor((m.s0-p)/8);k<=Math.floor((m.s1+p)/8);k++)if(k>=0)(M[k]??=[]).push(m);return s=>M[Math.floor(s/8)]||NONE},hills=bins(snow,4),bankAt=bins(banks,0),decks=bins(wd,0),cutsAt=bins(cuts,1),litAt=bins(litter.map(([s0,s1,w])=>({s0:s0-1,s1:s1+1,w})),0);
  T.snowH=(s,d)=>{let v=0;for(const m of hills(s))if(s>=m.s0&&s<m.s1){const o=1-ss(m.w,m.w+(m.pipe?3.4:m.w<2.4?1.3:1.9),Math.abs(d));if(o>0)v+=(m.f?m.f(s-m.s0,d):m.g?m.g(s-m.s0,Math.min(Math.abs(d),m.w),d):m.h(s-m.s0)+(m.t?m.t(s-m.s0)*d:0))*o}return v};
  const cutAt=(s,d)=>{let v=0;for(const c of cutsAt(s))if(s>c.s0-1&&s<c.s1+1&&d*c.sd>c.d){const e=d*c.sd-c.d;v=Math.max(v,c.drop*ss(.05,.36,e)*(1-ss(1.3,3.4,e))*ss(c.s0-1,c.s0+.8,s)*ss(c.s1+1,c.s1-.8,s))}return v};
  // metres inside the trodden trail. Over a meadow only a thin line is worn
  T.soil=(s,d)=>{const i=W(Math.round(s/ds)),thin=t.c[SEC[i]][5]===6&&s>14&&s<fin-14;let w=thin?.30+.12*Math.sin(s*.7):WD[i];if(!thin){for(const m of hills(s))if(s>m.s0-4&&s<m.s1+4)w=Math.max(w,Math.min(m.w,m.pipe?3.4:9)+.6);if(d*BS[i]<0)w+=(3.1+1.5*ss(1.5,3,WD[i]))*Math.min(1,BH[i]/1.6);for(const l of litAt(s))w+=l.w*ss(l.s0,l.s0+2,s)*ss(l.s1,l.s1-2,s)}else for(const m of hills(s))if(s>m.s0&&s<m.s1)w=Math.max(w,1.1);
    if(s>fin-14)w=Math.max(w,3.6);for(const b of bankAt(s))w=Math.max(w,b.e(s,d));for(const c of cutsAt(s))if(s>c.s0&&s<c.s1&&d*c.sd>0)w=Math.max(w,c.d+.75);return cl(w-Math.abs(d),-9,9)};
  T.surf=(s,d)=>{const i=W(Math.round(s/ds));let h=lerpA(EL,s)-d*lerpA(BK,s)+T.snowH(s,d);const b=lerpA(BH,s);if(b>.01&&d*BS[i]<0)h+=b*T.bermP(Math.abs(d));return cuts.length?h-cutAt(s,d):h};
  T.hold=(s,d)=>{const i=W(Math.round(s/ds)),a=Math.abs(d);let w=WD[i]+.6;for(const m of hills(s))if(s>m.s0-2&&s<m.s1+2)w=Math.max(w,m.w+(m.pipe?2.6:1.4));if(s>fin-4)w=Math.max(w,3.4);if(d*BS[i]<0)w+=Math.min(5.2-w,3.4*Math.min(1,BH[i]/1.2))*(BH[i]>.05&&w<5.2?1:0);return 1-ss(w,w+4+w*.25,a)};
  // the nearest part of the line for every half metre of ground, and a second one where two run close
  T.stamp=(TR,TS,R)=>{const m=TR-1,c=TR*TR,nr=new Float32Array(c).fill(1e9),idx=new Int16Array(c),n2=new Float32Array(c).fill(1e9),i2=new Int16Array(c),Q=R/TS|0,far=(a,b)=>{const e=Math.abs(a-b);return Math.min(e,N-e)>50};
    for(let i=0;i<N;i++){const s=i*ds;if(!t.lift&&s>liftA&&s<liftB)continue;const ci=Math.round(X[i]/TS),cj=Math.round(Z[i]/TS);for(let b=-Q;b<=Q;b++){const dz=(cj+b)*TS-Z[i],row=((cj+b)&m)*TR;for(let a=-Q;a<=Q;a++){const dx=(ci+a)*TS-X[i],q=dx*dx+dz*dz,k=row+((ci+a)&m);if(q<nr[k]){if(nr[k]<1e8&&far(i,idx[k])){n2[k]=nr[k];i2[k]=idx[k]}nr[k]=q;idx[k]=i}else if(q<n2[k]&&far(i,idx[k])){n2[k]=q;i2[k]=i}}}}return{near:nr,idx,near2:n2,idx2:i2}};
  // the walls of a canyon: up behind a narrow shoulder, broken by ledges, and down again to the hill
  const wallH=(s,d)=>{const q=lerpA(wild,s);if(q<.01)return 0;const a=Math.abs(d),w=wAt(s)+(d*BS[W(Math.round(s/ds))]<0?2.2*Math.min(1,lerpA(BH,s)/1.2):0),u=.5+.5*Math.sin(s*.19+(d<0?2:0)),v=.5+.5*Math.sin(s*.43+1.3+(d<0?4:0)),f=w+1.5+1.2*v,H=2.1+1.5*u,x=ss(f,f+2.4+.8*u,a+.25*Math.sin(s*1.1+d));return q*(H*(.86*x+.14*ss(f+2.2,f+4.5,a)))*(1-ss(9.6,12.9,a))};
  {const o={},o2={};T.ground=(x,z,k,M,h0,out)=>{T.at(x,z,M.idx[k],o);const s=o.s,d=o.d,n2=M.near2[k];out.s=s;out.d=d;out.tx=o.tx;out.tz=o.tz;let w=T.hold(s,d),h=w>0||n2<169?T.surf(s,d):0,e=T.soil(s,d);if(n2<169){T.at(x,z,M.idx2[k],o2);const w2=T.hold(o2.s,o2.d);e=Math.max(e,T.soil(o2.s,o2.d));if(w2>0){const q=.5+.5*ss(0,3,Math.sqrt(n2)-Math.sqrt(M.near[k])),a=w*q,b=w2*(1-q);if(a+b>1e-4)h=(h*a+T.surf(o2.s,o2.d)*b)/(a+b);w=Math.max(w,w2)}}out.h=h0+(h-h0)*w+(n2<169?wallH(s,d)*ss(8.5,13,Math.sqrt(n2)):wallH(s,d));
    for(const b of bankAt(s)){const y=b.h(s,d);if(y>0){const g=lerpA(EL,s)-d*lerpA(BK,s)+y-out.h;if(g>0)out.h+=g*ss(0,.15,y)}}out.e=e;return out}}
  /* Stones, roots and logs as the wheels feel them: how high they stand above the ground at x, z. k says what it is: 1 stone, 2 wood */
  {const C=new Map(),into=(x,z,o)=>{const k=(x&511)*512+(z&511);C.has(k)?C.get(k).push(o):C.set(k,[o])};for(const o of stones){o.c=Math.cos(o.q);o.s=Math.sin(o.q);const R=o.a+.05;for(let i=Math.floor(o.x-R);i<=o.x+R;i++)for(let j=Math.floor(o.z-R);j<=o.z+R;j++)into(i,j,o)}
   const bar=(a,b,r0,r1,h0,h1)=>{if(Math.max(h0,h1)<.004)return;const R=Math.max(.028,r0,r1)+.05,o={g:3,a:a[0],b:a[1],c:b[0]-a[0],d:b[1]-a[1],l:1/((b[0]-a[0])**2+(b[1]-a[1])**2||1),h:h0,dh:h1-h0,w:Math.max(.028,r0)+.05,dw:Math.max(.028,r1)-Math.max(.028,r0)};for(let x=Math.floor(Math.min(a[0],b[0])-R);x<=Math.max(a[0],b[0])+R;x++)for(let z=Math.floor(Math.min(a[1],b[1])-R);z<=Math.max(a[1],b[1])+R;z++)into(x,z,o)};
   for(const r of roots)for(let i=1;i<r.p.length;i++)bar(r.p[i-1],r.p[i],r.r[i-1],r.r[i],r.h[i-1],r.h[i]);for(const e of edges)bar(e.a,e.b,e.r,e.r,e.H,e.H);
   for(const g of logs){const[a,b]=g.a,[c,d]=g.b,R=g.r,o={g:2,a,b,c:c-a,d:d-b,l:1/((c-a)**2+(d-b)**2),t:R,w:Math.sqrt(Math.max(1e-4,R*R-(R-g.H)*(R-g.H))),y:g.H-R};for(let x=Math.floor(Math.min(a,c)-R);x<=Math.max(a,c)+R;x++)for(let z=Math.floor(Math.min(b,d)-R);z<=Math.max(b,d)+R;z++)into(x,z,o)}
   const wr=v=>v-TILE*Math.round(v/TILE);T.hard=(x,z,o)=>{x=wrap(x);z=wrap(z);const l=C.get((x|0)*512+(z|0));let h=0;o.k=0;if(l)for(const q of l){if(q.g){const px=wr(x-q.a),pz=wr(z-q.b),u=cl((px*q.c+pz*q.d)*q.l,0,1),w=q.g===3?q.w+q.dw*u:q.w,e=((px-q.c*u)**2+(pz-q.d*u)**2)/(w*w);if(e<1){const v=q.g===3?(q.h+q.dh*u)*(1-e):q.y+Math.sqrt(q.t*q.t-e*q.w*q.w);if(v>h){h=v;o.k=2}}}else{const dx=wr(x-q.x),dz=wr(z-q.z),e=((dx*q.c+dz*q.s)/q.a)**2+((dz*q.c-dx*q.s)/q.b)**2;if(e<1){const v=q.h*stoneY(q,(dx*q.c+dz*q.s)/q.a,(dz*q.c-dx*q.s)/q.b);if(v>h){h=v;o.k=1}}}}return h}}
  T.isRock=(s,d)=>decks(s).some(o=>o.kind==='rock'&&s>=o.s0&&s<=o.s1&&Math.abs(d)<=o.w);
  T.deck=(s,d)=>{for(const o of decks(s)){if(s<o.s0||s>o.s1)continue;if(o.kind==='wall'){const e=d*o.side-.6;if(e>=-.5&&e<=T.wallTop)return T.wallAt(o,s,e)}else if(Math.abs(d-(o.c||0))<=o.w)return o.h(s-o.s0,d)}return-1};
  // real snow at the start of a ride, on a grid of 2 metres: G metres above the ground, n cells across
  const snowy=!white.length?null:(G,m)=>{for(const[a,b,dp,R]of white)for(let i=Math.round(a/ds);i<b/ds;i+=3){const q=W(i),ci=Math.round(X[q]/2),cj=Math.round(Z[q]/2),Q=Math.ceil(R/2)+1,e0=Math.min(ss(a-1,a+4,i*ds),ss(b+1,b-4,i*ds));for(let v=-Q;v<=Q;v++)for(let u=-Q;u<=Q;u++){const e=Math.hypot((ci+u)*2-X[q],(cj+v)*2-Z[q]);if(e>R)continue;const k=((cj+v)&(m-1))*m+((ci+u)&(m-1)),y=dp*e0*(1+.9*ss(2,5,e))*(1-ss(R*.55,R,e+1.5*Math.sin((ci+u)*.9)*Math.cos((cj+v)*.7)));if(y>G[k])G[k]=y}}};
  T.nat={stones,roots,hair,olds,edges,cuts,logs,banks,wood,half,snow:snowy,tight:f=>f.kind==='rocks'||f.kind==='roots'||f.kind==='log'};return T}
/* What only shows once the course is made: parts of the trail that run into each other, and how steep the ground gets. Returns more of the same as plan().bad */
export const check=O.check;
export const start=(o,g=[])=>upgrade(O.tidy(o));
const base={...old,build({spec}){const t=decode(spec.code);return t&&make(t,spec.code)},specOf(c){const t=decode(c);if(!t||plan(t).dead)return null;const code=encode(t);return{type:'own',seed:hash(code),code}}},seen=new Map();
/* The course that belongs to one code, with its own name and ground */
base.of=s=>{let c=seen.get(s.code);if(!c){const t=decode(s.code);if(!t)return base;seen.set(s.code,c={...base,of:null,own:true,code:s.code,name:t.name,ground:t.ground,sky:t.sky,store:'powder-ground-own-'+s.seed,hello:t.name+'. Ride through the gate. R starts again.',about:'A track made in the editor.'})}return c};
/* --- a random trail. Not thrown dice: a theme gives grounds, woods, slopes and a set of features that belong together. The line swings down the hill like a rider would lay it,
   every section gets a character (flow, one long feature, a jump, something technical), the hardest things come in the last third, and a jump ends it.
   Everything is placed with the same rules as by hand (where, most, plan, check). What does not pass is thrown away. The same seed gives the same trail. */
const G_=id=>GROUNDS.findIndex(g=>g.id===id),L_=id=>LANDS.findIndex(g=>g.id===id);
const THEMES=[
 {n:'Flow',g:['dirt','dirt','dirt','stony'],l:['light','meadow','woods','light'],s:[7,10],w:[1,2],long:['roll','wave','walk','camber','gully'],tech:['wash','ribs','edge','bridge'],air:['table','table','jump','stepup'],big:1.15,names:['Swift','Easy Rider','Sunday','Honey','Swallow','Butter']},
 {n:'Roots',g:['dirt','wet','dirt','mud'],l:['woods','woods','rockwood','light'],s:[8,12],w:[0,1],long:['roots','rsteps','walk','edge','gully'],tech:['logs','roots','plank','puddle'],air:['drop','jump','tdrop'],big:.8,names:['Raven','Moss','Badger','Old Oak','Owl','Fern']},
 {n:'Rocks',g:['stony','gravel','dirt','stony'],l:['rocks','canyon','rockwood','rocks'],s:[9,14],w:[1,1],long:['garden','slab','whale','ledges'],tech:['slot','stairs','garden','stone'],air:['rdrop','drop','gap'],big:.9,names:['Granite','Marmot','Goat','Anvil','Stone Age','Echo']},
 {n:'Timber',g:['dirt','grass','wet','dirt'],l:['light','woods','meadow','woods'],s:[8,11],w:[1,1],long:['plank','walk','wave','bridge','flight'],tech:['logs','edge','plank','rsteps'],air:['tdrop','decks','table'],big:.9,names:['Sawmill','Beaver','Lumber','Plank Walk','Woodpecker','Splinter']},
 {n:'Air',g:['dirt','dirt','stony','dirt'],l:['meadow','light','canyon','light'],s:[9,12],w:[2,1],long:['roll','gully','pipe','camber'],tech:['wash','table','jump'],air:['table','gap','jump','stepup','decks'],big:1.4,names:['Falcon','Hang Time','Rocket','Skyline','Kite','Long Jump']},
 {n:'Snow',g:['snow','dirt','snow','stony'],l:['woods','light','rockwood','woods'],s:[8,11],w:[1,2],long:['roll','walk','gully','wave'],tech:['snowp','logs','wash','edge'],air:['table','jump','drop'],big:.95,names:['Snow Hare','Frostbite','White Lynx','Winter','Ice Age','Thaw']},
 {n:'Mix',g:['dirt','gravel','grass','sand','stony','wet','snow','mud'],l:['woods','meadow','rocks','canyon','light','rockwood'],s:[8,13],w:[0,1,1,2],long:['garden','plank','roots','roll','walk','slab','gully','flight','rsteps','wave','whale'],tech:['slot','logs','stairs','ledges','puddle','edge','bridge','camber'],air:['table','drop','gap','stepup','tdrop','rdrop','decks'],big:1,names:['Patchwork','Grand Tour','Wild Card','Chameleon','Odyssey','Kaleidoscope']}];
const NOUN=['Run','Line','Trail','Descent','Track','Way'];
export function random(seed,hard=0){let q=(seed>>>0)||1;const R=()=>{q=(q+0x6D2B79F5)>>>0;let x=Math.imul(q^q>>>15,q|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296},rr=(a,b)=>a+(b-a)*R(),of=a=>a[Math.min(a.length-1,R()*a.length|0)];
  for(let i=0;i<4;i++)R();const T=THEMES[R()*THEMES.length|0],lv0=hard||of([2,2,3,3,3,4]),nm=`${of(T.names)} ${of(NOUN)}`;let best=null;
  for(let go=0;go<40;go++){
    // the line: rows across the hill, joined by bends, some of them bowed. Turned and mirrored at random
    const up=R()<.6,rows=up?4:3+(R()*3|0),u0=rr(24,70),u1=rr(440,488),top=rr(24,60),low=rr(445,488),dv=(low-top)/(rows-.35),pts=[];let left=true;
    for(let k=0;k<rows;k++){const v=top+k*dv,ins=end=>up&&end?rr(.15,.33)*(u1-u0):rows>3&&k&&k<rows-1&&R()<.35?rr(.12,.34)*(u1-u0):rr(0,26),a=k?ins(left):0,b=k<rows-1?ins(!left):up?0:rr(0,20),p0=left?u0+a:u1-a,p1=left?u1-b:u0+b,mids=Math.abs(p1-p0)>300?of([1,2,2]):Math.abs(p1-p0)>190?of([0,1,1]):0,j=dv*.2;
      pts.push([p0,v+(k?rr(-j,j)*.6:0),k?0:2]);let sg=R()<.5?1:-1;for(let m=1;m<=mids;m++){pts.push([p0+(p1-p0)*(m/(mids+1)+rr(-.06,.06)),v+dv*(.12*m/(mids+1))+sg*rr(.12,.24)*dv,1]);sg=-sg}
      pts.push([p1,v+dv*rr(.10,.3),0]);left=!left}
    const mir=R()<.5,rot=R()*4|0,put=([u,v])=>{if(mir)u=512-u;for(let i=0;i<rot;i++)[u,v]=[512-v,u];return[u,v]};
    const sec=[];let g=0,l=0,keep=0;const c=pts.map(([u,v,kind],i)=>{if(keep--<=0){g=G_(of(T.g));l=L_(of(T.l));keep=of([0,1,1,2])}const[x,z]=put([u,v]);return[x,z,kind===1?rr(20,32):kind===2?14:rr(14,22),kind===0&&R()<.12?1:0,Math.round(rr(...T.s)),g,l,of(T.w)]});
    let t=tidy({v:2,name:nm.slice(0,24),lift:1,ground:0,sky:0,c,f:[]});if(!t)continue;let P=plan(t);if(P.bad.some(b=>b.lift)){t.lift=0;P=plan(t)}if(P.bad.length||P.dead||P.fin<650||P.fin>2600)continue;
    // nothing flat or steep for long after deep ground, and no deep mud or sand on two sections in a row
    for(let k=1;k<t.c.length;k++)if([3,4].includes(t.c[k][5])&&[3,4].includes(t.c[k-1][5]))t.c[k][5]=0;for(const c of t.c)if(c[5]===4||c[5]===3)c[4]=Math.max(c[4],11);
    P=plan(t);let last='',air=0;const N=P.legs.length,used={};
    const pick=L=>{const a=L.filter(id=>id!==last&&(used[id]||0)<2),b=a.filter(id=>!used[id]);return of(b.length&&R()<.8?b:a.length?a:[...T.long,...T.tech].filter(id=>id!==last))};
    const add=(id,l,m,len,lv,exact)=>{const k=NK[id],K=KINDS[k],air=K.form==='air',M=most(P,k,l,m);let n=Math.min(M,Math.round(len));if(n<(air?LIM.size[0]:K.min)||exact&&n<len*.8)return 0;const w=where(P,k,n,l,m);if(w<0)return 0;t.f.push([k,l,w,n,cl(Math.round(lv),1,5)]);const Q=plan(t);if(Q.bad.length){t.f.pop();return 0}P=Q;last=id;used[id]=(used[id]||0)+1;return Q.F.find(f=>f.i===t.f.length-1).s1-P.legs[l][0]};
    for(let l=0;l<N;l++){const L=P.legs[l][1]-P.legs[l][0];if(L<16)continue;const late=l/(N-1),slow=[3,4].includes(t.c[l][5]),lv=()=>lv0+(late>.6?.7:late<.25?-.8:0)+rr(-.7,.7),size=()=>cl(rr(16,30)*T.big+(late>.55?8:0)+(lv0-3)*5,LIM.size[0],T.big>1.2?58:46);
      let m=l?rr(4,10):rr(16,26);const mode=l===N-1?'end':slow?'tech':of(['flow','long','air','air','tech']);
      if(mode==='long'){const id=pick(T.long),K=KINDS[NK[id]];if(K.g==='Wood'||id==='flight'||id==='slot')m+=l?9:0;if(add(id,l,m,Math.min(L-m-6,id==='flight'?40:K.max||(id==='slab'||id==='whale'||id==='ledges'||id==='rsteps'||id==='garden'?34:90)),lv()))continue}
      for(let i=0,top=mode==='tech'?3:2+(L>150);i<top&&m<L-14;i++){let end=0;const w=mode==='end'?(i===0&&L>70?'tech':'air'):mode==='flow'?of(['long','air','tech']):mode==='air'?(i%2?'tech':'air'):'tech',rest=L-m;
        if(w==='air'&&!slow&&air<9){const id=mode==='end'&&T.air.includes('gap')&&R()<.5?'gap':pick(T.air);end=add(id,l,m+18,size(),lv());if(!end)end=add(of(['jump','table']),l,m+14,14,2);if(end)air++}
        else{const id=pick(w==='air'?T.tech:T[w]),K=KINDS[NK[id]];if(KINDS[NK[id]].form==='air'){if(!slow)end=add(id,l,m+16,size(),lv())}else end=add(id,l,m+(l&&(K.g==='Wood'||id==='slot')?i?4:9:0),Math.min(rest-4,K.len*rr(.75,1.7)),lv())}
        m=end?end+rr(14,mode==='tech'?26:42):m+rr(10,20)}}
    if(t.f.length<N*.8)continue;t=tidy(t);P=plan(t);if(P.bad.length)continue;const w=make(t);if(!w)continue;const b=base.check?.(t,w)||check(t,w);if(b.length){if(t.lift&&b.every(b=>b.lift)){t.lift=0;const w2=make(t);if(w2&&!check(t,w2).length)return t}best??=t;continue}return t}
  return best}
base.tools={random,THEMES,KINDS,NK,GROUNDS,LANDS,WIDTHS,MAXC,MAXF,LIM,LV,levelName,STARTS:O.STARTS.map((o,i)=>{const t=upgrade(o.t),L=[[2,1,1,2,0,1,2,0],[2,1,1,2,3,2,1,1],[2,3,3,4,5,3,6,2,1,1]][i],G=[[],[],[0,0,1,0,0,0,1,0,0]][i];t.c.forEach((c,k)=>{c[6]=L[k]??0;c[5]=G[k]??c[5];if(i===2)c[7]=1});if(i===2)t.f.push([20,3,25,14,2],[26,6,30,14,2]);return{...o,text:i===2?'Drops, planks, roots, rocks and mud':o.text,t}}),encode,decode,tidy,upgrade,plan,make,check,span,room,free,where,most,speed};
export default base;
