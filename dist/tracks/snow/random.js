/* Random tracks. A track is a type and a number, nothing else, so a short code rebuilds it exactly.
   loop: a closed circuit with its own hills. down: a descent, see RUNS. */
import {TILE,STEP} from '../kit.js';
// section: [share of length, side to swing to (-1..1), steepness against the average, features]
const RUNS={
 kitz:{like:'Kitzbühel',s:[[3,.1,1.35,''],[3,-.35,2.1,'drop'],[2.2,.7,1.2,''],[2.2,-.8,1.1,'berm'],[3.4,.45,1.9,'narrow'],[3.6,1,1.0,'berm'],[5,.3,.40,'rollers'],[4.5,-.5,.55,'hang'],[3,-.9,1.0,'table'],[4,-.1,.8,'cave'],[4,.8,.9,''],[3,.95,2.0,'drop'],[3.2,-.7,1.25,'berm'],[4,-.95,.7,'pipe'],[4.5,0,1.6,'kick'],[2.5,.1,.45,'']]},
 wengen:{like:'Wengen',s:[[5,.25,.55,''],[3,-.3,.8,'table'],[4,.8,.7,'hang'],[2.6,.2,1.9,'narrow'],[2.2,-.2,2.0,'drop'],[2.4,-.9,1.1,'berm'],[2.6,-.55,1.0,'kick'],[4.6,.95,1.2,'berm'],[4,.4,.45,'slalom'],[1.9,-.5,.9,''],[1.9,.55,.9,'berm'],[3,.1,1.1,'cave'],[5,-.7,.42,'humps'],[4.5,-.2,1.75,''],[3,.4,1.5,'table'],[2,-.6,.9,'berm'],[2.4,.1,.6,'']]},
 beaver:{like:'Beaver Creek',s:[[5.5,.2,.40,'rollers'],[2.6,-.2,2.1,'drop'],[2.4,.9,1.5,'berm'],[2.4,-.85,1.4,'berm'],[4.4,.7,1.1,'pipe'],[3,.1,1.3,'table'],[3,-.6,1.2,'kick'],[3.2,.35,1.0,'cave'],[3,-.9,.9,'berm'],[3,-.2,1.5,'gap'],[3.4,.6,.45,'hang'],[3,.95,.9,''],[3,-.35,1.2,'slalom'],[3.4,-.8,1.1,'berm'],[3,0,1.3,'kick']]},
 gardena:{like:'Val Gardena',s:[[2.6,0,1.5,''],[2.6,-.5,1.9,'drop'],[2.4,.7,.9,'berm'],[2.4,-.75,.9,'berm'],[3.4,.2,1.2,'table'],[3.6,.6,1.9,'narrow'],[4,.1,.9,'humps'],[3.6,-.8,.8,'cave'],[2.4,.7,.9,'rollers'],[2.4,-.65,.9,'berm'],[2.4,.75,.9,'rollers'],[2.6,-.5,1.0,'hang'],[3.4,-.95,.8,'pipe'],[3,.3,1.2,'berm'],[4,.05,1.5,'kick'],[2.4,0,.7,'']]}};
const TNAME=[['Wolf','Raven','Frost','Glacier','Thunder','Silver','Ghost','Falcon','Avalanche','Midnight','Iron','Lynx','Ember','Crystal','Bear','Echo'],{loop:['Ring','Circuit','Bowl','Loop','Basin'],down:['Plunge','Descent','Couloir','Run','Drop','Schuss']}];
export const codeOf=t=>(t.type==='down'?'D':'R')+'-'+t.seed.toString(36).toUpperCase().padStart(5,'0'),specOf=c=>{const m=/^\s*([dr])-?([0-9a-z]{1,6})\s*$/i.exec(c||'');return m?{type:m[1].toLowerCase()==='d'?'down':'loop',seed:parseInt(m[2],36)>>>0}:null};
export function build({spec}){
  let s0=(spec.seed^0x5bd1e995)>>>0;const R=()=>{s0=(s0+0x6D2B79F5)|0;let t=Math.imul(s0^s0>>>15,1|s0);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+(b-a)*R(),pick=a=>a[R()*a.length|0],cl=(x,a,b)=>x<a?a:x>b?b:x,wr=v=>v-TILE*Math.round(v/TILE);
  const name=pick(TNAME[0])+' '+pick(TNAME[1][spec.type]),down=spec.type==='down';let T=null;
  for(let tryN=0;tryN<220&&!T;tryN++){
    const P=[];let ex=0,ez=0,G=0,sec=null,like='';
    if(down){const key=pick(Object.keys(RUNS)),run=RUNS[key],mir=R()<.5?-1:1,a=R()<.5?-1:1,amp=rr(44,60);like=run.like;ex=TILE*a;ez=TILE*3;G=rr(.27,.33);
      const L=run.s.map(q=>q[0]*rr(.85,1.18)),sum=L.reduce((x,y)=>x+y,0);sec=run.s.map((q,i)=>({u:L[i]/sum,m:cl(q[1]*mir*rr(.8,1.15)+rr(-.1,.1),-1.05,1.05)*amp,g:q[2],f:q[3]}));let u=0;for(const q of sec){q.u0=u;u+=q.u;q.u1=u}
      const nl=Math.hypot(ex,ez),nx=ez/nl,nz=-ex/nl,M=v=>{let i=sec.findIndex(q=>v<q.u1);if(i<0)i=sec.length-1;const q=sec[i],p=sec[(i+sec.length-1)%sec.length].m,t=(v-q.u0)/q.u;return p+(q.m-p)*(1-Math.cos(Math.PI*cl(t,0,1)))/2};
      for(let i=0;i<900;i++){const v=i/900,m=M(v);P.push([ex*v+nx*m,ez*v+nz*m])}}
    else{const n=11+(R()*6|0),sx=rr(.82,1.12),sz=rr(.82,1.12),C=[],ph=rr(0,6.28);for(let i=0;i<n;i++){const a=ph+(i+rr(-.26,.26))/n*6.283,r=(i&1?(R()<.62?rr(42,92):rr(95,140)):rr(158,212));C.push([Math.cos(a)*r*sx,Math.sin(a)*r*sz])}
      const cr=(a,b,c,d,t)=>.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);for(let i=0;i<n;i++)for(let k=0;k<50;k++){const q=j=>C[(i+j+n)%n];P.push([0,1].map(e=>cr(q(-1)[e],q(0)[e],q(1)[e],q(2)[e],k/50)))}}
    // even steps along the line, then rounded until no bend is tighter than a sled can take
    const even=Q=>{const n=Q.length,c=[0];for(let i=1;i<=n;i++){const a=Q[i-1],b=i<n?Q[i]:[Q[0][0]+ex,Q[0][1]+ez];c.push(c[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const N=Math.floor(c[n]/STEP),X=new Float32Array(N),Z=new Float32Array(N);for(let i=0,j=1;i<N;i++){const s=i/N*c[n];while(c[j]<s)j++;const t=(s-c[j-1])/(c[j]-c[j-1]||1),a=Q[j-1],b=j<n?Q[j]:[Q[0][0]+ex,Q[0][1]+ez];X[i]=a[0]+(b[0]-a[0])*t;Z[i]=a[1]+(b[1]-a[1])*t}return{N,X,Z}};
    let E=even(P),K,TX,TZ,kmax=0;const wrap=(A,i,N,e)=>i<0?A[i+N]-e:i>=N?A[i-N]+e:A[i];
    for(let q=0;q<26;q++){const{N,X,Z}=E;TX=new Float32Array(N);TZ=new Float32Array(N);K=new Float32Array(N);for(let i=0;i<N;i++){const x=wrap(X,i+1,N,ex)-wrap(X,i-1,N,ex),z=wrap(Z,i+1,N,ez)-wrap(Z,i-1,N,ez),l=Math.hypot(x,z);TX[i]=x/l;TZ[i]=z/l}kmax=0;for(let i=0;i<N;i++){const a=(i+N-3)%N,b=(i+3)%N;K[i]=(TX[b]*TZ[a]-TZ[b]*TX[a])/(6*STEP);kmax=Math.max(kmax,Math.abs(K[i]))}
      if(kmax<(down?.066:.074))break;const r=9,W=[];for(let i=0;i<N;i+=4){let x=0,z=0;for(let k=-r;k<=r;k++){x+=wrap(X,i+k*2,N,ex);z+=wrap(Z,i+k*2,N,ez)}W.push([x/(2*r+1),z/(2*r+1)])}E=even(W)}
    if(kmax>=.079)continue;const{N,X,Z}=E,len=N*STEP;if(!down&&(len<1000||len>1800))continue;
    // no two parts of the track may come close, across the repeating world too
    let ok=true;for(let i=0;i<N&&ok;i+=16)for(let j=i+150;j<N;j+=16){if(N-(j-i)<150)continue;const dx=wr(X[i]-X[j]),dz=wr(Z[i]-Z[j]);if(dx*dx+dz*dz<37*37){ok=false;break}}if(!ok)continue;
    T={N,X,Z,TX,TZ,K,ex,ez,G,sec,like,len}}
  if(!T)return null;const{N,X,Z,K,sec,G}=T,W=i=>((i%N)+N)%N;
  // --- where it is steep and where it is flat: height added to the whole neighbourhood of the track
  const EL=new Float32Array(N);if(down){const avg=G*T.ez/T.len;let h=0;const at=new Int32Array(sec.length+1);{const nl=T.ex*T.ex+T.ez*T.ez;let j=0;for(let i=0;i<N;i++){const v=(X[i]*T.ex+Z[i]*T.ez)/nl;while(j<sec.length&&v>=sec[j].u1)at[++j]=i;}while(j<sec.length)at[++j]=N}for(let q=0;q<sec.length;q++){sec[q].i0=at[q];sec[q].i1=at[q+1];for(let i=at[q];i<at[q+1];i++){h-=(sec[q].g-1)*avg*STEP;EL[i]=h}}const d=h/N;for(let i=0;i<N;i++)EL[i]-=d*i}
  else{const k=2+(R()*3|0),a=rr(9,15),b=rr(3,6),p=rr(0,6.28),q=rr(0,6.28);for(let i=0;i<N;i++)EL[i]=a*Math.sin(i/N*6.2832*k+p)+b*Math.sin(i/N*6.2832*(k*2+1)+q)}
  let mean=0;for(const v of EL)mean+=v/N;for(let i=0;i<N;i++)EL[i]-=mean;
  // --- features. Each looks for the straightest free place near where it is wanted
  const F=new Float32Array(N),BH=new Float32Array(N),PH=new Float32Array(N),CV=new Float32Array(N),HG=new Float32Array(N),NR=new Float32Array(N),lips=[],caves=[],hangs=[],slalom=[],rocks=[],list=[],used=[[-50,75]],up=(t,h)=>h*Math.pow(cl(t,0,1),1.55),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},dn=t=>1-ss(0,1,t);
  const free=(a,b)=>!used.some(([c,d])=>[0,N,-N].some(o=>a+o<d&&b+o>c)),find=(want,len,before,after,kx,span=130)=>{let best=1e9,at=-1;const n=len/STEP|0,p=before/STEP|0,q=after/STEP|0;for(let o=-span;o<=span;o+=5){const s=want+o;if(!free(s-p,s+n+q))continue;let k=0,m=0;for(let i=-(p>>1);i<n+(q>>1);i+=4){const v=Math.abs(K[W(s+i)]);k+=v;m=Math.max(m,v)}if(m>kx)continue;k+=Math.abs(o)*.002;if(k<best){best=k;at=s}}if(at>=0||best<1e9)used.push([at-p,at+n+q]);return best<1e9?at:null},shape=(at,len,fn,lip,nm)=>{for(let i=0;i<len/STEP;i++)F[W(at+i)]+=fn(i*STEP);if(lip>0)lips.push(W(at+Math.round(lip/STEP)));list.push([nm,W(at)])};
  const put={
    table(w){const h=rr(1.3,2.3),a=rr(9,12),b=rr(6,9),c=rr(12,15),at=find(w,a+b+c,18,20,.030);if(at!=null)shape(at,a+b+c,x=>x<a?up(x/a,h):x<a+b?h:h*dn((x-a-b)/c),a,'Tabletop');return at!=null},
    kick(w){const h=rr(1.2,1.8),a=9.5,at=find(w,22,18,32,.028);if(at!=null)shape(at,22,x=>x<a?up(x/a,h):x<a+1.5?h*(1-.7*(x-a)/1.5):h*.3*dn((x-a-1.5)/9),a,'Kicker');return at!=null},
    gap(w){const h=rr(1.6,2.1),at=find(w,44,18,24,.024);if(at!=null)shape(at,44,x=>x<10?up(x/10,h):x<11.5?h-(h+.5)*(x-10)/1.5:x<17?-.5:x<21?-.5+(h+.4)*ss(17,21,x):(h-.1)*dn((x-21)/15),10,'Gap jump');return at!=null},
    drop(w){const h=rr(2.4,3.8),at=find(w,66,16,26,.032);if(at!=null){shape(at,66,x=>x<2.5?.25*ss(0,2.5,x):x<7.5?.25-(h+.25)*ss(2.5,7.5,x):-h*dn((x-9)/56),2.5,'Cliff drop');for(const s of[1,-1])for(let k=0;k<3;k++)rocks.push([W(at+2+k*9),s*rr(6.9,8.6),rr(1.1,2.1)])}return at!=null},
    humps(w){const h=rr(.9,1.35),at=find(w,54,16,18,.030);if(at!=null)shape(at,54,x=>h*.5*(1-Math.cos(x/18*6.2832)),-1,'Camel humps');return at!=null},
    rollers(w){const at=find(w,49,12,12,.052,200);if(at!=null)shape(at,49,x=>.30*(1-Math.cos(x/7*6.2832))*ss(0,8,x)*ss(49,42,x),-1,'Rollers');return at!=null},
    cave(w){const len=rr(38,62),at=find(w,len,42,24,.040,170);if(at==null)return false;const n=len/STEP|0;for(let i=-12;i<=n+12;i++)CV[W(at+i)]=ss(-12,2,i)*ss(n+12,n-2,i);caves.push({i0:at,n,gap:len>50?rr(.42,.58):0,ice:R()<.6});list.push([caves.at(-1).ice?'Ice cave':'Rock cave',W(at)]);return true},
    hang(w){const len=rr(34,52),at=find(w,len,14,14,.045,170);if(at==null)return false;const n=len/STEP|0;let k=0;for(let i=0;i<n;i+=6)k+=K[W(at+i)];const side=Math.abs(k)>.4?-Math.sign(k):R()<.5?1:-1;for(let i=-10;i<=n+10;i++)HG[W(at+i)]=side*ss(-10,14,i)*ss(n+10,n-14,i);hangs.push({i0:at,n,side});list.push(['Overhang',W(at)]);return true},
    pipe(w){const len=rr(46,72),h=rr(2.4,3.3),at=find(w,len,16,14,.036,170);if(at==null)return false;const n=len/STEP|0;for(let i=0;i<=n;i++)PH[W(at+i)]=h*ss(0,26,i)*ss(n,n-26,i);list.push(['Half-pipe',W(at)]);return true},
    narrow(w){const at=find(w,36,10,10,.050,170);if(at==null)return false;for(let i=0;i<=72;i++)NR[W(at+i)]=ss(0,14,i)*ss(72,58,i);for(let k=0;k<10;k++)rocks.push([W(at+4+k*7),(k&1?1:-1)*rr(6.3,7.6),rr(1.3,2.8)]);list.push(['Rock gate',W(at)]);return true},
    slalom(w){const at=find(w,66,8,8,.050,170);if(at==null)return false;for(let k=0;k<7;k++)slalom.push([W(at+k*20),(k&1?1:-1)*1.7]);list.push(['Slalom gates',W(at)]);return true},
    berm(){return true}};
  if(down){const Q=[];for(const q of sec)for(const f of q.f.split(' ').filter(Boolean))Q.push([f,Math.round(q.i0+(q.i1-q.i0)*.35)]);const pr={cave:0,hang:1,drop:2,gap:3,pipe:4};Q.sort((a,b)=>(pr[a[0]]??9)-(pr[b[0]]??9));for(const[f,w]of Q)put[f](w)}
  else{const must=['cave','hang','drop','pipe'],more=['table','kick','gap','humps','rollers','table','kick','narrow','slalom','humps','table'];for(let i=more.length;i--;){const j=R()*(i+1)|0;[more[i],more[j]]=[more[j],more[i]]}const n=Math.max(7,Math.round(T.len/125)),all=[...must,...more].slice(0,n),slot=all.map((_,i)=>i);for(let i=slot.length;i--;){const j=R()*(i+1)|0;[slot[i],slot[j]]=[slot[j],slot[i]]}all.forEach((f,i)=>{for(let q=0;q<n;q++)if(put[f](Math.round(((slot[(i+q)%n]+.5)/n*.92+.05)*N)))break})}
  // steep berms on the outside of every real bend, higher the tighter it is
  let bends=0,inB=false;for(let i=0;i<N;i++){const k=Math.abs(K[i]);BH[i]=cl((k-.020)/.030,0,1)*(1.5+cl((k-.03)/.03,0,1)*1.9)*(1-CV[i])*(1-Math.abs(HG[i]));if(k>.034&&!inB){inB=true;bends++}if(k<.02)inB=false}
  if(bends)list.push([bends+' steep berms',-1]);const smooth=(A,r,n)=>{for(;n--;){const s=A.slice();let q=0;for(let i=-r;i<=r;i++)q+=s[W(i)];for(let i=0;i<N;i++){A[i]=q/(2*r+1);q+=s[W(i+r+1)]-s[W(i-r)]}}};smooth(BH,14,2);smooth(EL,down?36:28,3);
  // snow by section: groomed, deep powder, ice
  const D=new Float32Array(N);{const n=8+(R()*4|0);let a=R()*N|0;for(let k=0;k<n;k++){const b=k===n-1?N:Math.round(N/n*rr(.7,1.3)),d=pick([0,0,0,.50,.44,-.05,.14,.24,.10]);for(let i=0;i<b;i++)D[W(a+i)]=d;a+=b}for(let i=0;i<N;i++)if(CV[i]>.4)D[i]=-.05;for(let i=0;i<120;i++)D[W(i-60)]=0;smooth(D,8,2)}
  let drop=0,steep=0;if(down)drop=G*T.ez;else{let a=1e9,b=-1e9;for(const v of EL){a=Math.min(a,v);b=Math.max(b,v)}drop=b-a}for(let i=0;i<N;i+=10){const j=W(i+30),dz=(j<i?Z[j]+T.ez:Z[j])-Z[i];steep=Math.max(steep,(G*dz-(EL[j]-EL[i]))/15)}
  return Object.assign(T,{name,EL,F,BH,PH,CV,HG,NR,lips,caves,hangs,slalom,rocks,list,D,drop,steep,type:spec.type,code:codeOf(spec)})}
