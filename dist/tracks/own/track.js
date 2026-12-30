/* Courses made in the track editor. A course is a small list of corners and features, and its code holds all of it: M- and then letters and digits. So a code or a link is
   enough to ride it on any device, and both riders of a race build the same course from it. The editor uses the same functions as the game: encode, decode, tidy, plan and build.
   t = {name, lift, ground, sky (0: up to the rider, or the number of a weather), c: corners [x, z, radius, kind, slope of the stretch behind it in percent], f: features [kind, stretch, metres from its beginning, size 1 to 5]}
   The first corner is the bend in front of the gate, the last one the bend behind the finish. The side from the last to the first is the lift. */
import {polygon,trail,ss,cl,TILE} from '../kit.js';
export const KINDS=[ // id, name, what it is. Only ever add at the end: the number is part of every code
 ['table','Table','A jump with a filled middle'],['gap','Gap jump','Wooden ramp, then nothing until the landing'],['jump','Dirt jump','Flies higher than a table, with nothing to fall into'],['drop','Drop','A wooden edge, landing on a slope'],
 ['plank','Skinny','A narrow bridge of planks'],['bridge','Rainbow bridge','Planks up and over'],['roll','Rollers','Waves to pump'],['ribs','Rocks and roots','Short bumps across the trail'],
 ['mud','Mud','Slow and slippery'],['sand','Sand','Slow, the front wheel digs in'],['stone','Gravel','Less grip']].map(([id,name,text])=>({id,name,text}));
export const MAXC=28,MAXF=40,LIM={x:[8,504],r:[10,39],g:[0,30]};
const AB='abcdefghijklmnopqrstuvwxyz234567',sum=b=>{let h=17;for(const v of b)h=(h*31+v)&1023;return h};
export function encode(t){const b=[],w=(v,n)=>{v=Math.max(0,Math.min(2**n-1,Math.round(v)));while(n--)b.push(v>>n&1)},nm=[...new TextEncoder().encode(t.name)].slice(0,40);
  w(1,4);w(t.lift?1:0,1);w(t.ground,3);w(t.c.length,5);w(t.f.length,6);w(nm.length,6);for(const v of nm)w(v,8);
  for(const[x,z,r,k,g]of t.c){w(x*2,10);w(z*2,10);w(r*2-16,6);w(k,2);w(g,5)}for(const[k,l,m,s]of t.f){w(k,4);w(l,5);w(m,9);w(s,3)}if(t.sky>0)w(t.sky,4); // the weather came later: codes without one stay as they were
  while(b.length%5)b.push(0);const o=[];for(let i=0;i<b.length;i+=5)o.push(b[i]*16+b[i+1]*8+b[i+2]*4+b[i+3]*2+b[i+4]);const h=sum(o);return'm-'+[h>>5,h&31,...o].map(v=>AB[v]).join('')}
export function decode(code){const m=/^m-?([a-z2-7]{12,900})$/.exec(String(code??'').trim().toLowerCase());if(!m)return null;const o=[...m[1]].map(c=>AB.indexOf(c)),h=o.shift()*32+o.shift();if(sum(o)!==h)return null;
  let p=0,bad=false;const w=n=>{let v=0;while(n--){const k=o[p/5|0];if(k===undefined){bad=true;return 0}v=v*2+(k>>(4-p%5)&1);p++}return v};
  if(w(4)!==1)return null;const t={lift:w(1),ground:w(3),c:[],f:[]},nc=w(5),nf=w(6),nn=w(6),nm=[];for(let i=0;i<nn;i++)nm.push(w(8));t.name=new TextDecoder().decode(new Uint8Array(nm));
  for(let i=0;i<nc;i++)t.c.push([w(10)/2,w(10)/2,w(6)/2+8,w(2),w(5)]);for(let i=0;i<nf;i++)t.f.push([w(4),w(5),w(9),w(3)]);if(bad)return null;t.sky=w(4);if(bad)t.sky=0;return tidy(t)}
// makes sure that whatever comes in is a course that can be built, or null
export function tidy(t){try{const n=(v,a,b,d)=>Number.isFinite(+v)?cl(+v,a,b):d,c=t.c.slice(0,MAXC).map(([x,z,r,k,g])=>[Math.round(n(x,...LIM.x,100)*2)/2,Math.round(n(z,...LIM.x,100)*2)/2,Math.round(n(r,...LIM.r,18)*2)/2,n(k,0,1,0)|0,Math.round(n(g,...LIM.g,9))]);if(c.length<4)return null;
  const f=t.f.slice(0,MAXF).filter(f=>KINDS[f[0]]&&f[1]>=0&&f[1]<c.length-1).map(([k,l,m,s])=>[k|0,l|0,Math.round(n(m,0,511,20)),n(s,1,5,3)|0]);
  return{name:String(t.name??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,24)||'My track',lift:t.lift?1:0,ground:[0,1,2,3,4].includes(t.ground)?t.ground:2,sky:t.sky>0&&t.sky<9?t.sky|0:0,c,f}}catch{return null}}
const S=(s,...v)=>v[s-1];
// metres a feature takes before and behind its place: the lip of a jump, the beginning of everything else
export const span=(k,s)=>{const id=KINDS[k].id;return[{table:S(s,3,3.6,4.3,5.4,7),gap:9,jump:9,drop:S(s,10,11,13,15,17)}[id]??0,{table:S(s,8,10.3,12.4,16.4,22),gap:S(s,13,14,16,18,21),jump:S(s,12,14,16,19,22),drop:S(s,11,14,18,24,30),plank:S(s,10,14,18,22,26),bridge:S(s,14,17,20,23,26),roll:7*(s+1),ribs:3.4*(S(s,5,8,11,14,17))}[id]??S(s,5,9,14,20,28)]};
/* Is there room for a feature between a and b, behind something that ends at p (null: the stretch begins there, with a bend of radius R)? Returns what is wrong, or ''.
   v0 is how fast he can come out of the bend or off the feature before, and the slope and his legs make him faster from there. */
export function room(k,s,at,{a,b,R,g,p=null,first=false,last=false}){const[h,v]=span(k,s),s0=at-h,s1=at+v,id=KINDS[k].id,air=k<4,q=p==null?a:p.s1,need=k>7?0:p!=null?air?6:3:first?12:id==='plank'||id==='bridge'?16:air?8:3;
  if(s0<q+need)return p!=null?'behind '+p.name:first?'behind the gate':'behind the bend';if(s1>b+(last?0:-3))return'end';if(!air)return'';
  const v0=first&&p==null?3:p!=null?p.v:Math.min(9.5,Math.sqrt(3.6*R)),w=speed(id,s)-.4;return v0*v0+2*Math.max(.3,1.15+9.81*(g/100-.02))*(at-q-1)<w*w?'run-in':''}
/* Everything about the line that does not need a world: corners with the radius that fits, bends, stretches [from, to], where every feature lies, and what is wrong with it. */
export function plan(t){const n=t.c.length,bad=[],say=(text,o={})=>bad.push({text,...o}),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),V=t.c.map((p,i)=>{const a=t.c[(i+n-1)%n],b=t.c[(i+1)%n],l1=Math.max(.5,d(a,p)),l2=Math.max(.5,d(p,b)),an=Math.acos(cl(((p[0]-a[0])*(b[0]-p[0])+(p[1]-a[1])*(b[1]-p[1]))/(l1*l2),-1,1)),
    // the first stretch needs room for the gate, the last one for the finish
    r1=(l1-(i===1?34:i===n-1?64:i===0?16:4))*(i===1||i===n-1?.62:.5),r2=(l2-(i===0?34:i===n-2?64:i===n-1?16:4))*(i===0||i===n-2?.38:.5),fit=Math.max(1,Math.min(r1,r2))/Math.max(.02,Math.tan(an/2)),R=Math.min(p[2],fit);
    if(R<9.5&&an>.35&&(t.lift||i&&i<n-1))say(i===0||i===n-1?'No room for this bend at the lift':'Too sharp, there is no room for this bend',{c:i});return[p[0],p[1],an>2.7?fit:Math.max(3,R)]});
  const L=polygon(V),{bends,len,N,ds,X,Z}=L,E=k=>bends[k][1],B0=k=>bends[k][0],fin=Math.max(E(n-3)+12,B0(n-2)-50),liftA=E(n-2)+7,liftB=B0(n-1)-7,legs=t.c.slice(0,n-1).map((_,k)=>[k?E(k-1):0,k===n-2?fin-6:B0(k)]);
  const g=t.c.map(c=>c[4]),drop=legs.reduce((q,_,k)=>q+(( k===n-2?fin:E(k))-(k?E(k-1):0))*g[k]/100,0),at=s=>{const i=((Math.round(s/ds)%N)+N)%N;return[X[i],Z[i]]};
  const F=t.f.map(([k,l,m,s],i)=>{const[a,b]=legs[l],id=KINDS[k].id,v=speed(id,s),[ahead,back]=span(k,s);return{i,k,id,l,s,v,lip:a+m,s0:a+m-ahead,s1:a+m+back,a,b}});
  F.sort((a,b)=>a.lip-b.lip);const q={};for(const f of F){const m=KINDS[f.k].name;q[f.k]=(q[f.k]||0)+1;f.name=t.f.filter(x=>x[0]===f.k).length>1?`${m} ${q[f.k]}`:m}
  const side=(f,p)=>({a:f.a,b:f.b,R:V[f.l][2],g:g[f.l],p:p&&p.s1>f.a-1?p:null,first:!f.l,last:f.l===n-2}),solid=F.filter(f=>f.k<8);solid.forEach((f,j)=>{const w=room(f.k,f.s,f.lip,side(f,solid[j-1]));if(w)say(w==='end'?`${f.name}: ends too close to ${f.l===n-2?'the finish':'the bend'}`:w==='run-in'?`${f.name}: not enough run-up for this size`:`${f.name}: too close ${w}`,{f:f.i})});
  for(const f of F)if(f.id==='mud'||f.id==='sand'){const o=solid.find(q=>f.s1>q.s0-14&&f.s0<q.s1);if(o)say(`${f.name}: too close to ${o.name}`,{f:f.i})}
  const dead=!(len<9000&&fin>60&&fin<liftA-5&&liftB-liftA>30&&liftB<len);if(dead)say(fin>=liftA-5?'No room for the finish on the last stretch':'The track is too short',{c:n-1});return{dead,side,V,L,E,legs,fin,liftA,liftB,g,drop,F,bad,at,n,len,N,ds,bends,X,Z}}
export const speed=(id,s)=>({table:S(s,6,7,8,9,11),gap:S(s,8,9,10,11,12),jump:S(s,7,8,9,10,11),drop:S(s,6,6.5,7,8,9),plank:5,bridge:6.5,roll:5.5,ribs:6.5})[id]??6;
export function make(t,code='m-draft'){const P=plan(t);if(P.dead)return null;const B=trail(P.L),{bends,fin,liftA,liftB,n,F}=P,{ds,N,W,K,F:put,mound,deck,lips}=B,parts=[],turn=(a,b)=>{let q=0;for(let i=Math.round(a/ds);i<b/ds;i++)q+=Math.abs(K[W(i)])*ds;return q};
  for(let k=0;k<n-1;k++)parts.push([k?P.E(k-1):0,Math.min(fin,k===n-2?fin:P.E(k)),P.g[k]]);parts.push([0,20,Math.min(7,P.g[0])]);
  // drops bring the slope they land on with them
  for(const f of F)if(f.id==='drop'){const s=f.s,g=P.g[f.l]/100,L=S(s,10,11,13,15,17);if(s<3)B.drop(f.name,f.lip-L,{L,r:S(s,.6,1),H:S(s,.6,1),v:f.v});else B.drop(f.name,f.lip-L,{L,r:S(s,0,0,1.5,2,2.2),H:S(s,0,0,1.5,2.4,3.4),k:S(s,0,0,.35,.42,.46),g:Math.max(g,.13),out:S(s,0,0,10,14,18),v:f.v,land:'sloped landing'})}
  for(const[a,b,g]of B.drops)parts.push([a,Math.min(b,fin),g]);
  const EL=B.slope({fin,liftA,liftB,grade:9,parts}),{launch}=B.flights(EL);if(EL.some(v=>!Number.isFinite(v)))return null;
  for(const f of F){const s=f.s,a=f.lip,m=f.name;switch(f.id){
    case'table':B.table(m,f.s0,S(s,.6,.85,1.1,1.5,2.1),S(s,3,3.6,4.3,5.4,7),S(s,2,2.8,3.4,4.4,6),S(s,6,7.5,9,12,16),f.v);break;
    // the landing is laid for somebody who is a little slower than he should be: falling short into the hole is what hurts
    case'gap':launch(m,a,S(s,4.5,6,7.5,9.5,11.5),f.v*.85,{v:f.v,wood:true,high:S(s,.2,.3,.4,.55,.7),pit:S(s,0,.3,.6,.9,1.1)});break;
    case'jump':launch(m,a,S(s,3.5,5,6.5,8.5,11),f.v*(s>1?.92:1),{v:f.v,high:S(s,.4,.55,.7,.9,1.1),pit:0,kind:'jump'});break;
    case'plank':B.plank(m,a,S(s,10,14,18,22,26),S(s,.4,.5,.55,.6,.65),S(s,1.2,1,.8,.7,.6),f.v,4.5);break;
    case'bridge':B.plank(m,a,S(s,14,17,20,23,26),S(s,.7,.9,1.1,1.4,1.7),S(s,2.2,2.1,2,1.8,1.6),f.v,0,1);break;
    case'roll':{const l=7*(s+1);mound(a,l,x=>S(s,.22,.26,.3,.33,.36)*(1-Math.cos(x/7*6.2832))*ss(0,6,x)*ss(l,l-6,x),3);put(m,'rollers',a,l,16,f.v);break}
    case'ribs':{const c=S(s,5,8,11,14,17),h=S(s,.07,.09,.11,.13,.15);for(let j=0;j<c;j++)mound(a+j*3.4,3,x=>h*(.6+.4*Math.cos(j*2.7))*Math.sin(x*Math.PI/3)**2,1.85);put(m,'rocks',a,c*3.4,18,f.v,{tip:'Rock ribs, stay loose'})}}}
  // bends: a wall ride where one was chosen, and a name for every real berm
  let nb=0,nw=0;for(let k=1;k<n-1;k++){const[a,b]=bends[k-1],q=turn(a,b);if(b>fin||q<.3)continue;if(t.c[k][3]===1&&b-a>9)B.wall(`Wall ride ${++nw}`,[k-1],9);else if(q>1.1)B.berm(`Berm ${++nb}`,[k-1],7.5)}
  const solid=B.feats.splice(0).sort((a,b)=>a.s0-b.s0);B.feats.push(...solid);lips.sort((a,b)=>a-b);
  const zones=F.filter(f=>f.k>=8),soil=(G,z,pud)=>{for(const f of zones){const l=S(f.s,5,9,14,20,28);if(f.id==='mud'){z('mud',f.lip,f.lip+l,.85);if(f.s>1)pud?.(f.lip+l/2,f.i%2?1.2:-1.2,1.7,1.25,.07)}else z(f.id,f.lip,f.lip+l,f.id==='sand'?S(f.s,.09,.1,.12,.13,.15):.9)}};
  const T=B.finish({EL,fin,liftA,liftB,name:t.name,code,fall:EL[0]-Math.min(...EL),plan:soil,guns:[],...(t.lift?{}:{lift:false}),pace:B.pacer(EL,{top:9.5})});T.own=P;return T}
/* What only shows once the course is made: parts of the trail that run into each other, and how steep the ground gets. Returns more of the same as plan().bad */
export function check(t,T){const P=T.own,bad=[...P.bad],{X,Z,EL,N,ds}=T,end=t.lift?N:Math.round(P.liftA/ds),st=6,w=d=>1-ss(6,13.5,d);let hit=null,far=0;
  for(let i=0;i<end;i+=st)for(let j=i+st;j<end;j+=st){let a=(j-i)*ds;if(t.lift)a=Math.min(a,T.len-a);if(a<34)continue;let dx=Math.abs(X[i]-X[j]),dz=Math.abs(Z[i]-Z[j]);if(dx>TILE/2)dx=TILE-dx;if(dz>TILE/2)dz=TILE-dz;const d=Math.hypot(dx,dz);if(d>27||a<d*2.1)continue;const h=Math.abs(EL[i]-EL[j]),q=d<13?9-d*.1:h*w(d/2);if(q>.8&&q>far){far=q;hit=[i,j]}}
  if(hit){const[i,j]=hit.map(v=>v*ds),lift=t.lift&&(j>P.liftA||i>P.liftA);bad.push({text:lift?'The lift runs too close to the trail':'Two parts of the trail run into each other',s:lift?Math.min(i,j):i,s2:j,lift})}
  if(P.fin<150)bad.push({text:'The trail is too short'});else if(t.lift){const l=P.liftB-P.liftA;if(l<60)bad.push({text:'The lift is too short',c:0,lift:true});else if(P.drop/l>.55)bad.push({text:'The lift is too steep',c:0,lift:true})}
  return bad}
const hash=c=>{let h=7;for(const q of c)h=(Math.imul(h,31)+q.charCodeAt(0))|0;return h>>>1};
const base={id:'own',types:['own'],hidden:true,word:'track',text:'Made in the track editor.',card:'menu-dry.webp',go:'go-dry.webp',kind:'Own track',ground:2,grounds:[0,1,2,3,4],race:'From the top to the finish, with checkpoints and the clock',
  specOf(c){const t=decode(c);if(!t||plan(t).dead)return null;const code=encode(t);return{type:'own',seed:hash(code),code}},codeOf:s=>s.code,build({spec}){const t=decode(spec.code);return t&&make(t,spec.code)}};
const seen=new Map();
/* The course that belongs to one code, with its own name and ground */
base.of=s=>{let c=seen.get(s.code);if(!c){const t=decode(s.code);if(!t)return base;seen.set(s.code,c={...base,of:null,own:true,code:s.code,name:t.name,ground:t.ground,sky:t.sky,store:'powder-ground-own-'+s.seed,hello:t.name+'. Ride through the gate. R starts again.',about:'A track made in the editor.'})}return c};
export default base;
// what a new track starts with
const turned=t=>({...t,c:t.c.map(([x,z,...o])=>[512-x,512-z,...o])});
export const STARTS=[
 {name:'Empty line',text:'A gate, three bends and a lift',t:{name:'My track',lift:1,ground:2,c:[[60,60,14],[330,70,18],[330,130,18],[150,160,16],[150,225,16],[400,250,18],[400,320,18],[60,330,14]].map(c=>[...c,0,9]),f:[]}},
 {name:'Jump line',text:'Fast bends, tables and gaps',t:{name:'My jump line',lift:1,ground:2,c:[[50,60,14,0,9],[400,70,20,0,10],[400,140,20,0,9],[120,170,20,0,10],[120,240,20,0,9],[430,270,20,0,9],[430,340,20,0,9],[50,350,14,0,9]],f:[[0,0,60,2],[0,0,130,3],[2,0,205,3],[1,2,80,2],[0,2,160,4],[2,4,90,3],[1,4,175,3],[0,6,90,4],[0,6,170,3]]}},
 {name:'Wild trail',text:'Drops, planks, rocks and mud',t:{name:'My wild trail',lift:0,ground:0,c:[[60,70,14,0,9],[180,60,22,0,12],[260,130,20,0,10],[390,90,20,0,13],[430,190,20,0,9],[290,230,24,0,12],[160,200,20,0,10],[80,280,20,1,9],[220,330,24,0,11],[430,320,14,0,9]],f:[[6,0,26,2],[3,1,45,3],[7,2,55,3],[4,4,45,2],[8,5,60,2],[3,7,70,2],[5,8,85,2]]}}].map(o=>({...o,t:turned(o.t)}));
base.tools={KINDS,MAXC,MAXF,LIM,STARTS,encode,decode,tidy,plan,make,check,span,room,speed};
