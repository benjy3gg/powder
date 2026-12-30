/* Snowpark, code S-1: a course made for the snowboard. One long descent that goes on from the bottom to the top of the next run, so nobody needs a lift. In this order: carving bends on a wide groomed piste, a line of
   small jumps with two sizes side by side, boxes and a tube to slide on, a half-pipe, powder between trees, a line of big jumps, and a banked slalom.
   s is metres along the line from the start gate, d metres to the left of the middle. All heights are metres above the piste. */
import {TILE,STEP,cl,ss} from '../kit.js';
const WIDE=10,GZ=.2,EX=TILE,EZ=TILE*3,GRAV=9.81*1.2; // half the width of the piste, tilt of the whole mountain, how far one run goes, gravity of the game
// the line: [metres, how far to the side it goes by then, percent of fall, name]
const RUN=[[40,0,13,'start'],[120,42,23,'carve'],[130,-34,24,'carve'],[80,0,17,'carve'],[175,0,13.5,'small'],[75,-38,15,''],[120,-38,14,'jib'],[75,10,17,''],[130,10,17,'pipe'],[60,45,25,'powder'],[70,5,27,'powder'],[60,40,25,'powder'],[55,20,19,''],[200,20,16,'big'],[180,20,17,'bank'],[49,0,13,'end']];
const CALM=.3,BANKS=5; // bends of the banked slalom
export function line(){
  const nl=Math.hypot(EX,EZ),nx=EZ/nl,nz=-EX/nl,sum=RUN.reduce((a,r)=>a+r[0],0),sec=[];let u=0,pm=0;for(const[l,m,g,n]of RUN){sec.push({v0:u/sum,v1:(u+l)/sum,m0:pm,m1:m,g,n});u+=l;pm=m}
  const bk=sec.find(q=>q.n==='bank'),M=v=>{const q=sec.find(q=>v<q.v1)||sec.at(-1),t=(v-q.v0)/(q.v1-q.v0);let m=q.m0+(q.m1-q.m0)*(1-Math.cos(Math.PI*t))/2;if(q===bk)m+=6.4*Math.sin(Math.PI*t*BANKS)*ss(0,.16,t)*ss(1,.84,t);return m},Q=[];
  for(let i=0;i<3300;i++){const v=i/3300,m=M(v);Q.push([EX*v+nx*m,EZ*v+nz*m,v])}
  // points half a metre apart
  const n=Q.length,c=[0];for(let i=1;i<=n;i++){const a=Q[i-1],b=i<n?Q[i]:[Q[0][0]+EX,Q[0][1]+EZ];c.push(c[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
  const len=c[n],N=Math.floor(len/STEP),ds=len/N,A=()=>new Float32Array(N),W=i=>((i%N)+N)%N,X=A(),Z=A(),V=A(),TX=A(),TZ=A(),K=A();
  for(let i=0,j=1;i<N;i++){const s=i*ds;while(c[j]<s)j++;const t=(s-c[j-1])/(c[j]-c[j-1]||1),a=Q[j-1],b=j<n?Q[j]:[Q[0][0]+EX,Q[0][1]+EZ,1];X[i]=a[0]+(b[0]-a[0])*t;Z[i]=a[1]+(b[1]-a[1])*t;V[i]=a[2]+(b[2]-a[2])*t}
  const at=(B,i,e)=>i<0?B[i+N]-e:i>=N?B[i-N]+e:B[i],smooth=(B,r,q)=>{for(;q--;){const p=B.slice();let m=0;for(let i=-r;i<=r;i++)m+=p[W(i)];for(let i=0;i<N;i++){B[i]=m/(2*r+1);m+=p[W(i+r+1)]-p[W(i-r)]}}return B};
  for(let i=0;i<N;i++){const x=at(X,i+2,EX)-at(X,i-2,EX),z=at(Z,i+2,EZ)-at(Z,i-2,EZ),l=Math.hypot(x,z);TX[i]=x/l;TZ[i]=z/l}for(let i=0;i<N;i++){const a=W(i-4),b=W(i+4);K[i]=(TX[b]*TZ[a]-TZ[b]*TX[a])/(8*ds)}smooth(K,6,2);
  for(const q of sec){q.s0=V.findIndex(v=>v>=q.v0)*ds;q.s1=q.v1>=1?len:V.findIndex(v=>v>=q.v1)*ds}
  // height: how steep it is by section, on top of the tilt of the mountain, made to meet itself at the end of the run
  const g=A();for(let i=0;i<N;i++)g[i]=(sec.find(q=>i*ds<q.s1)||sec.at(-1)).g/100;smooth(g,24,3);let f=0;for(const v of g)f+=v*ds;const k=GZ*EZ/f,y=A();let h=0;for(let i=0;i<N;i++){y[i]=h;h-=g[i]*k*ds;g[i]*=k}
  const EL=A();for(let i=0;i<N;i++)EL[i]=y[i]+GZ*(Z[i]-Z[0]);
  return{N,X,Z,TX,TZ,K,W,ds,len,sec,g,EL,smooth,A,S:(n,k=0)=>sec.filter(q=>q.n===n)[k]}}
/* What stands on the piste. Every piece says how high the snow is at (s, d); pieces that overlap take the higher one. */
export function features(L){const{ds,W,g,S}=L,P=[],feats=[],boxes=[],lips=[],gr=s=>g[W(Math.round(s/ds))],side=(d,c,w,e)=>1-ss(w,w+e,Math.abs(d-c));
  const put=(s0,s1,f)=>P.push({s0,s1,f}),name=(n,s0,s1,o={})=>feats.push({name:n,s0,s1,...o});
  /* A jump with a filled middle: nobody falls short. The flight is worked out from the speed v at the lip and the fall of the piste, and the landing lies as steep as he comes down. l: metre of the lip, c: middle of its lane,
     a: length of the ramp, h: height of the lip, down: how much lower than the lip the table lies */
  const jump=(l,c,{v,a,h,w=1.7,down=0,soft=.06,over=1.12,steep=.34})=>{const G=gr(l),k=2*h/a,q=GRAV*(1+(k-G)**2)/(2*v*v),top=h-down;let x=1;while(h+k*x-q*x*x>top*.80&&x<40)x+=.05;const D=x*over,m=cl(2*q*D-k-soft,.16,steep),kn=x-top*.2/m,e=kn+top/m,R=2.5+m*9; // kn: where the table ends. over: he should land behind the knuckle
    const bend=u=>u<-R?0:u<R?(u+R)**2/(4*R):u,y=x=>x<=0?h*Math.max(0,1+x/a)**2:x<0?0:(q=>q+down*(1-ss(0,1.2,x)))(top-m*(bend(x-kn)-bend(x-e)));
    put(l-a,l+e+R,(s,d)=>y(s-l)*side(d,c,w+ss(0,6,s-l)*.7,1.1+.5*h));lips.push({s:l,c,w});return{l,c,x,kn,e:l+e+R,m,v}};
  // --- 1. small jumps: easy on the left, medium on the right
  {const q=S('small'),s=q.s0+34;[['First kickers',4.4,.62,5.8,.95],['Second kickers',4.4,.72,6,1.1],['Third kickers',4.6,.8,6.2,1.25]].forEach(([n,a1,h1,a2,h2],i)=>{const l=s+i*52;const u=jump(l,4.6,{v:9,a:a1,h:h1}),v=jump(l,-4.6,{v:11,a:a2,h:h2,w:2.1});name(n,l-7,Math.max(u.e,v.e),{lip:l,kind:'jump',text:'Left easy, right bigger'})})}
  /* --- 2. boxes. The snow leads up to the edge of the box and lies close to its sides. top(x): height x metres from its start */
  const box=(n,s0,c,len,top,o={})=>{const w=o.w??.6,B={name:n,s0,s1:s0+len,c,w,top,round:0,col:0,...o};boxes.push(B);const h0=top(0),h1=top(len);
    put(s0-4.5,s0+len+7,(s,d)=>{const x=s-s0,e=Math.abs(d-c);return x<0?h0*ss(-4.5,-.2,x)*(1-ss(w+.5,w+1.7,e)):x<len?(top(x)-.10-(o.round?.12:0))*(1-ss(w+.1,w+1.1,e)):Math.max(0,h1-.28)*(1-ss(.3,6.5,x-len))*(1-ss(w+.5,w+1.7,e))});name(n,s0-5,s0+len+7,{kind:'box',text:o.text})};
  {const q=S('jib'),s=q.s0+8;box('Wide box',s,-4.4,8,()=>.42,{w:.75,col:0,text:'Flat board, no edge'});box('Down box',s,4.4,9,x=>.62-.5*.075*Math.max(0,x-4)**2/2,{w:.6,col:1,text:'Flat, then down'});
    box('Rainbow box',s+38,-4.4,9,x=>.35+.55*Math.sin(Math.PI*x/9),{w:.6,col:2,text:'Up and over'});box('Tube',s+38,4.4,9,()=>.6,{w:.42,round:.42,col:3,text:'Round and narrow'});box('Long box',s+78,0,15,()=>.45,{w:.6,col:4,text:'15 metres, stay flat'})}
  // --- 3. the half-pipe: a flat bottom, round walls that end at 65 degrees, and a deck on both sides
  let pipe;{const q=S('pipe'),s0=q.s0+2,s1=q.s1-2,F=2.1,R=4.2,T=1.13,dT=F+R*Math.sin(T),hT=R*(1-Math.cos(T)),dC=dT+.65,hC=hT+.65*Math.tan(T),wall=e=>e<F?0:e<dT?R-Math.sqrt(R*R-(e-F)**2):e<dC?hT+(e-dT)*Math.tan(T):hC;pipe={s0,s1,dC,hC};
    put(s0,s1,(s,d)=>{const e=Math.abs(d),k=ss(s0,s0+16,s)*ss(s1,s1-14,s);return k*wall(e)*(1-ss(dC+3,dC+9,e))});name('Half-pipe',s0,s1,{kind:'pipe',text:'Ride up the walls and turn at the top'})}
  // --- 4. powder between the trees: pillows, soft humps under the deep snow
  {const a=S('powder',0).s0+18,b=S('powder',2).s1-6;for(let i=0,s=a;s<b;i++,s+=11.5){const c=[5.5,-6,1.5,-3,7,-7.5][i%6],h=.45+.25*((i*7)%4)/3,r=3+((i*5)%3)*.5;put(s-r*1.5,s+r*1.5,(q,d)=>{const e=Math.hypot((q-s)/1.5,d-c)/r;return e<1?h*(1-e*e)**2:0})}name('Powder trees',a-10,b,{kind:'powder',text:'Weight back, float'})}
  // --- 5. the big line
  {const q=S('big'),l=q.s0+42;let j=jump(l,4.8,{v:10,a:6,h:1.05}),k=jump(l,-3.8,{v:12.5,a:8.5,h:1.8,w:2.5});name('Big kickers',l-9,Math.max(j.e,k.e),{lip:l,kind:'jump',text:'Left medium, right big'});
    const l2=l+62;j=jump(l2,4.8,{v:10,a:6,h:1.1});k=jump(l2,-3.8,{v:13.5,a:10,h:2.3,w:2.6});name('Big table',l2-10,Math.max(j.e,k.e),{lip:l2,kind:'jump',text:'Straight over the lip'});
    // a hip: a long bank on the left to ride up, turn in the air and come down sideways
    const h=l2+52;put(h-14,h+20,(s,d)=>{const e=(d-3)/6;return e<=0?0:2.1*ss(0,1,e)*ss(h-14,h,s)*(1-ss(h+3,h+20,s))*(1-ss(10,15,d))});name('Side hit',h-14,h+20,{kind:'hip',text:'Up the bank on the left and turn'})}
  // --- 6. banked slalom: on the outside of every bend the snow stands up like a bowl
  const q=S('bank'),amp=L.A();for(let i=0;i<L.N;i++){const s=i*ds;amp[i]=s>q.s0+4&&s<q.s1-4?cl(L.K[i]/.045,-1,1):0}L.smooth(amp,12,2);put(q.s0,q.s1,(s,d)=>{const k=-amp[W(Math.round(s/ds))]*Math.sign(d);if(k<=0)return 0;const a=Math.max(0,Math.abs(d)-.6);return k*Math.min(.046*a*a,3.0)*(1-ss(9,14.5,Math.abs(d)))});name('Banked slalom',q.s0,q.s1,{kind:'bank',text:'High into the bend, low out'});
  const slalom=[];{let i=Math.round(q.s0/ds);const e=q.s1/ds;for(;i<e;){if(Math.abs(L.K[i])>.02){let k=i,b=i;while(k<e&&L.K[k]*L.K[i]>0){if(Math.abs(L.K[k])>Math.abs(L.K[b]))b=k;k++}slalom.push([b,Math.sign(L.K[b])*3.2]);i=k}else i++}}
  const by=new Map();for(const p of P)for(let a=Math.floor(p.s0/16);a<=Math.floor(p.s1/16);a++)by.has(a)?by.get(a).push(p):by.set(a,[p]);
  const shape=(s,d)=>{let h=0;for(const p of by.get(Math.floor(s/16))||[])if(s>=p.s0&&s<=p.s1)h=Math.max(h,p.f(s,d));return h};
  // where the autopilot rides, metres to the left of the middle
  const goal=[];{const J=feats.filter(f=>f.kind==='jump'),q=S('jib'),B=S('big');goal.push([J[0].s0-45,J[2].s1+4,-4.6],[q.s0-22,boxes[2].s1+6,-4.4],[B.s0-2,J[4].s1+4,-3.8])}
  const wv=L.A();for(const[a,b,c]of goal)for(let i=Math.round(a/ds);i<b/ds;i++)wv[W(i)]=c;L.smooth(wv,16,3);
  for(let i=Math.round((pipe.s0+12)/ds);i<(pipe.s1-16)/ds;i++){const t=i*ds-pipe.s0-12;wv[i]=4.6*Math.sin(t/19*Math.PI)*ss(0,10,t)}L.smooth(wv,6,2);
  const cm=L.A().fill(1),quiet=(a,b,k)=>{for(let i=Math.round(a/ds);i<b/ds;i++)cm[W(i)]=k};for(const f of feats)if(f.kind==='jump')quiet(f.lip-16,f.s1+3,CALM);for(const b of boxes)quiet(b.s0-7,b.s1+6,CALM);L.smooth(cm,6,2); // on jumps and boxes he steers softly
  return{feats,boxes,lips,shape,slalom,pipe,calm:s=>cm[W(Math.round(s/ds))],way:s=>{const u=((s/ds)%L.N+L.N)%L.N,i=Math.floor(u);return wv[i]+(wv[W(i+1)]-wv[i])*(u-i)}}}
function build(){const L=line(),{N,X,Z,ds,len,EL,A,W}=L,F=features(L),BK=A(),D=A();
  for(let i=0;i<N;i++){const q=L.sec.find(q=>i*ds<q.s1)?.n;BK[i]=q==='bank'||i*ds>len-60?0:cl(L.K[i]*3.2,-.16,.16)*ss(25,60,i*ds)}L.smooth(BK,16,2);for(let i=0;i<N;i++)BK[i]+=GZ*L.TX[i]; // the piste hangs a little into its bends. The start is level from side to side. The rest takes out the tilt of the mountain where the line runs across it, so jumps, boxes and the pipe stand level
  // snow: groomed, deep between the trees, a little soft at the end of the carving bends
  const a=L.S('powder',0).s0+6,b=L.S('powder',2).s1-4;for(let i=0;i<N;i++)D[i]=i*ds>a&&i*ds<b?.42:0;L.smooth(D,14,2);
  const boxes=F.boxes.map(o=>{const i=W(Math.round((o.s0+o.s1)/2/ds));return{...o,x:X[i],z:Z[i],r:(o.s1-o.s0)/2+Math.abs(o.c)+2}});
  // height of a box under a point of the world (without the tilt of the mountain), far below everything where there is none
  const at=(B,s)=>{const u=s/ds,k=Math.floor(u);return B[W(k)]+(B[W(k+1)]-B[W(k)])*(u-k)},wr=v=>v-TILE*Math.round(v/TILE),
    boxAt=(x,z)=>{for(const o of boxes){const px=wr(x-o.x),pz=wr(z-o.z);if(px*px+pz*pz>o.r*o.r)continue;const i=W(Math.round((o.s0+o.s1)/2/ds)),d=px*L.TZ[i]-pz*L.TX[i]-o.c,s=(o.s0+o.s1)/2+px*L.TX[i]+pz*L.TZ[i];if(Math.abs(d)>o.w||s<o.s0||s>o.s1)continue;return boxY(o,s,d)}return-1e9},
    boxY=(o,s,d)=>at(EL,s)-(o.c+d)*at(BK,s)+o.top(s-o.s0)-(o.round?o.round-Math.sqrt(Math.max(0,o.round**2-d*d)):0);
  // trees: a loose wood along the piste, close to the line and also on it where the powder is
  const glade=[];const tree=(rand,cd)=>{const i=Math.floor(rand()*N),s=i*ds,deep=s>a+16&&s<b-8,e=rand()<.5?1:-1;let d;if(deep&&rand()<.10)d=6.2+rand()*4;else d=(deep?10.5:17+rand()*4)+rand()**1.7*70;const x=X[i]+L.TZ[i]*e*d,z=Z[i]-L.TX[i]*e*d,m=v=>((v%TILE)+TILE)%TILE,c=cd(m(x),m(z));if(d<10.5){if(c<5.6||glade.some(g=>Math.hypot(wr(g[0]-x),wr(g[1]-z))<11))return null;glade.push([x,z])}else if(c<(deep?9.5:15.8))return null;return[m(x),m(z)]};
  const list=F.feats.map(f=>[f.name,Math.round(f.s0/ds)]),lips=[...new Set(F.lips.map(l=>Math.round(l.s/ds)))];
  // flags: orange ones beside every lip, red and blue ones in the slalom
  const marks=[];for(const l of F.lips)for(const o of[-7,0])for(const e of[1,-1])marks.push([W(Math.round(l.s/ds)+o),l.c+e*(l.w+1)]);
  return{N,X,Z,TX:L.TX,TZ:L.TZ,K:L.K,EL,BK,ex:EX,ez:EZ,G:GZ,sec:null,like:'',len,name:'Snowpark',code:'S-1',type:'down',exact:true,wide:WIDE,F:A(),BH:A(),PH:A(),CV:A(),HG:A(),NR:A(),D,lips,caves:[],hangs:[],slalom:F.slalom,rocks:[],marks,list,
    drop:GZ*EZ,steep:Math.max(...L.g),shape:F.shape,way:F.way,calm:F.calm,boxAt,parts:F,tree,guns:[[.012,1],[.232,-1],[.43,1],[.735,-1]],
    signs:F.feats.map((f,i)=>({s:f.s0-7,d:(f.kind==='bank'?-1:i&1?-1:1)*(WIDE+1.1),title:f.name,text:f.text,hard:f.name==='Big table'||f.kind==='pipe'})),decor:o=>decor(o,{X,Z,L,boxes,boxY,at})}}
const SHEET=[[.86,.20,.05],[.03,.22,.62],[.80,.50,.02],[.10,.11,.13],[.02,.42,.30]],EDGE=[.62,.64,.67],SKIRT=[.055,.06,.07];
/* The boxes for the eye: a sheet of plastic on top with a steel edge on both sides, and a dark skirt that goes down into the snow */
function decor({THREE,Parts,propSet},{X,Z,L,boxes,boxY}){
  for(const o of boxes){const len=o.s1-o.s0,i=L.W(Math.round((o.s0+o.s1)/2/L.ds)),tx=L.TX[i],tz=L.TZ[i],m=(o.s0+o.s1)/2,y0=boxY(o,m,0),n=Math.round(len/.3),G=new Parts();
    // d to the left, s along: a point of the box, seen from its middle
    const P=(s,d,y)=>[tx*(s-m)+tz*(o.c+d),boxY(o,s,cl(d,-o.w,o.w))-y0-GZ*(tz*(s-m)-tx*(o.c+d))+y,tz*(s-m)-tx*(o.c+d)],
      strip=(cut,col,ro,me)=>{const V=[],k=cut.length;for(let j=0;j<n;j++){const s=o.s0+len*j/n,t=o.s0+len*(j+1)/n;for(let q=0;q<k-1;q++){const a=P(s,...cut[q]),b=P(s,...cut[q+1]),c=P(t,...cut[q]),d=P(t,...cut[q+1]);V.push(...a,...c,...b,...b,...c,...d)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));G.add(g,col,ro,me)},
      e=.045,w=o.w,flat=o.round?Array.from({length:11},(_,q)=>[w*(1-q/5),0]):[[w-e,.002],[0,.002],[-w+e,.002]];
    // the sheet, with two pale bands across so that the eye sees how fast it goes by
    strip(flat,(x,y,z)=>{const s=x*tx+z*tz+len/2;return Math.abs(s-len*.12)<.16||Math.abs(s-len*.88)<.16?[.80,.81,.82]:SHEET[o.col]},o.round?.35:.42,o.round?.6:0);
    if(!o.round)for(const q of[1,-1]){const c=[[q*w,-.01],[q*(w-e),.006],[q*(w-e*1.2),-.01]];strip(q>0?c:c.reverse(),EDGE,.3,.9)}
    for(const q of[1,-1]){const c=[[q*w,-.75],[q*w,0]];strip(q>0?c:c.reverse(),SKIRT,.7,0)}
    for(const[s,q]of[[o.s0,-1],[o.s1,1]]){const V=[],r=flat.map(([d])=>d);if(!o.round){r[0]=w;r[r.length-1]=-w}for(let k=0;k<r.length-1;k++){const a=P(s,r[k],0),b=P(s,r[k+1],0),c=P(s,r[k],-.75),d=P(s,r[k+1],-.75);if(q>0)V.push(...a,...c,...b,...b,...c,...d);else V.push(...a,...b,...c,...b,...d,...c)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));G.add(g,SKIRT,.7,0)}
    propSet(G,[{x:X[i],z:Z[i],y:y0-GZ*Z[i],r:0}])}}
// Versions before 131 read this file too but cannot build the jumps and boxes, so they do not show it
export default {id:'snowpark',code:'S-1',type:'snowpark',seed:21,snow:true,suits:['board'],hidden:!(globalThis.__vers?.[0][0]>=131),name:'Snowpark',word:'snowpark',text:'Made for the snowboard: jumps in two sizes, boxes, a half-pipe, powder trees and a banked slalom, all downhill.',card:'tracks/snowpark/card.webp',go:'tracks/snowpark/go.webp',
  ground:1,grounds:[1],race:'One run from the top against the clock',hello:'Snowpark. Small jumps first, big ones further down. It goes on from the bottom to the top of the next run.',
  about:'A downhill course for the snowboard, 1.7 km long: carving bends, small and big jumps, five boxes, a half-pipe, powder between trees and a banked slalom.',build};
