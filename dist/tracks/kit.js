/* What every course is built from. A course is a file of its own (see README.md) and gets here the things that all of them share. */
export const TILE=512,STEP=.5; // the usual size of the world in metres, and the distance between two points of a line
export const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// the shape of a stone over its middle, u and v from -1 to 1: a dome that has broken along a few flat faces. For the eye and for the wheels
export const stoneY=(o,u,v)=>{let h=1-Math.max(0,u*u+v*v)**1.35;for(const f of o.f){const p=f[2]-f[0]*u-f[1]*v;if(p<h)h=p}return h};
// the kinds of trail: colour, name and level
export const NCOL={flow:'#4f8df5',jump:'#ff5a43',roots:'#3fbf6e',rocks:'#c9c2b4',race:'#f2d34a',wood:'#c98a4b',wild:'#a77bf0',drop:'#ef4fa6'},NTY={flow:'Flow trail',jump:'Jump line',roots:'Roots in the woods',rocks:'Rock garden',race:'Straight downhill',wood:'Wooden bridges',wild:'Natural trail',drop:'Drops and chutes'},NLV=['easy','medium','hard'];
/* A closed line from a polygon with rounded corners, V: [x, z, radius]. It begins `begin` metres after the first corner, and the first corner closes it. Returns the points in half-metre steps and where each bend begins and ends. */
export function polygon(V,begin=24){const n=V.length,Q=[],legs=[],bends=[];
  // corners: a straight up to where the arc begins, then the arc
  const cor=V.map(([x,z,R],i)=>{const a=V[(i+n-1)%n],b=V[(i+1)%n],l1=Math.hypot(x-a[0],z-a[1]),l2=Math.hypot(b[0]-x,b[1]-z),u=[(x-a[0])/l1,(z-a[1])/l1],v=[(b[0]-x)/l2,(b[1]-z)/l2],c=u[0]*v[1]-u[1]*v[0],an=Math.atan2(Math.abs(c),u[0]*v[0]+u[1]*v[1]),t=R*Math.tan(an/2);return{x,z,R,u,v,an,t,sg:Math.sign(c)}});
  let len=0;const put=(x,z)=>{const q=Q.at(-1);if(q){const d=Math.hypot(x-q[0],z-q[1]);if(d<1e-4)return;len+=d}Q.push([x,z,len])};
  const c0=cor[0],sx=c0.x+c0.v[0]*(c0.t+begin),sz=c0.z+c0.v[1]*(c0.t+begin);put(sx,sz);
  for(let k=1;k<=n;k++){const c=cor[k%n];put(c.x-c.u[0]*c.t,c.z-c.u[1]*c.t);const s0=len,m=Math.ceil(c.an*c.R/.4),nx=-c.u[1]*c.sg,nz=c.u[0]*c.sg,ox=c.x-c.u[0]*c.t+nx*c.R,oz=c.z-c.u[1]*c.t+nz*c.R;for(let j=1;j<=m;j++){const a=c.an*j/m;put(ox-nx*c.R*Math.cos(a)+c.u[0]*c.R*Math.sin(a),oz-nz*c.R*Math.cos(a)+c.u[1]*c.R*Math.sin(a))}bends.push([s0,len])}
  put(sx,sz);const N=Math.floor(len/STEP),ds=len/N,A=()=>new Float32Array(N),W=i=>((i%N)+N)%N,X=A(),Z=A();
  for(let i=0,j=1;i<N;i++){const s=i*ds;while(Q[j][2]<s)j++;const a=Q[j-1],b=Q[j],t=(s-a[2])/(b[2]-a[2]||1);X[i]=a[0]+(b[0]-a[0])*t;Z[i]=a[1]+(b[1]-a[1])*t}
  return{N,ds,len,X,Z,bends}}
/* A bike course on one line: X, Z and bends from polygon(), or points of your own. Returns the tools to put features on it, and finish(), which makes the course.
   s is always metres along the line from the start gate, d metres to the left of the middle. */
export function trail({N,ds,len,X,Z,bends=[],size=TILE}){const A=()=>new Float32Array(N),W=i=>((i%N)+N)%N,TX=A(),TZ=A(),K=A();
  const smooth=(B,r,q)=>{for(;q--;){const s=B.slice();let m=0;for(let i=-r;i<=r;i++)m+=s[W(i)];for(let i=0;i<N;i++){B[i]=m/(2*r+1);m+=s[W(i+r+1)]-s[W(i-r)]}}return B};
  smooth(X,4,2);smooth(Z,4,2); // bends begin and end softly
  for(let i=0;i<N;i++){const a=W(i-1),b=W(i+1),l=Math.hypot(X[b]-X[a],Z[b]-Z[a]);TX[i]=(X[b]-X[a])/l;TZ[i]=(Z[b]-Z[a])/l}for(let i=0;i<N;i++){const a=W(i-3),b=W(i+3);K[i]=(TX[b]*TZ[a]-TZ[b]*TX[a])/(6*ds)}
  const E=k=>bends[k][1],feats=[],snow=[],wood=[],lips=[],F=(name,kind,s0,l,back,v,o={})=>{const f={name,kind,s0,s1:s0+l,back,v,...o};feats.push(f);return f},up=(t,h)=>h*Math.pow(cl(t,0,1),1.9);
  const mound=(s0,l,h,w=2.5)=>snow.push({s0,s1:s0+l,h,w}),deck=o=>wood.push(o);
  const table=(name,s0,h,a,b,c,v)=>{mound(s0,a+b+c,x=>x<a?up(x/a,h):x<a+b?h:h*(1-ss(0,1,(x-a-b)/c)));lips.push(Math.round((s0+a)/ds));F(name,'jump',s0,a+b+c,22,v,{lip:s0+a,land:s0+a+b})};
  const plank=(name,s0,l,h,w,v,r=4,arch=0)=>{deck({kind:'plank',s0,s1:s0+l,w:w/2,h:x=>(arch?h*Math.pow(Math.sin(Math.PI*x/l),1.0):h*ss(0,r,x)*ss(l,l-r,x))+.05});F(name,'balance',s0,l,14,v,{w})};
  const gap=(name,s0,h,a,g,low,c,pit,v,w=1.3,sink=0)=>{deck({kind:'ramp',s0,s1:s0+a,w,h:x=>.04+h*Math.pow(cl(x/a,0,1),1.9)});mound(s0+a+.8,g+c+(sink?14:0),x=>x<g-1.6?-pit*ss(0,1.4,x):x<g?-pit+(pit+h-low)*ss(g-1.6,g,x):x<g+c?-sink+(h-low+sink)*(1-ss(0,1,(x-g)/c)):-sink*(1-ss(g+c,g+c+14,x)),2.3);lips.push(Math.round((s0+a)/ds));F(name,'gap',s0,a+g+c,30,v,{lip:s0+a,land:s0+a+.8+g})};
  const wall=(name,ks,v,H=3.3)=>{const seg=[];for(const k of ks){const[a,b]=bends[k],sd=-Math.sign(K[W(Math.round((a+b)/2/ds))]),l=seg.at(-1);if(l&&l.side===sd)l.s1=b+10;else seg.push({side:sd,s0:a-4,s1:b+10})}for(const q of seg)deck({kind:'wall',s0:q.s0,s1:q.s1,side:q.side,H});F(name,'wall',seg[0].s0,seg.at(-1).s1-seg[0].s0,22,v,{segs:seg})};
  const berm=(name,ks,v)=>F(name,'berm',bends[ks[0]][0]-2,bends[ks.at(-1)][1]-bends[ks[0]][0]+4,16,v,{ks});
  /* A drop: a wooden deck whose end points up a little, so that the front wheel does not fall first, r metres above the lane, and H from its edge down to where he lands at the speed it is made for. Landing: k is how steep it falls
     (0 is flat), tilt how much it hangs to one side. A steep one is dug into the lane behind a flat step, and runs out over `out` metres; g is the lane's own fall there. */
  const drops=[],drop=(name,s0,{L=15,r,H,k=0,g=0,out=12,v,tilt=0,land})=>{const e=s0+L,xl=v*.74*Math.sqrt(2*H/11.8),abs=x=>-H-k*(x-xl),kn=Math.max(1.2,xl*.55),end=xl+Math.max(3,xl*.45),rel=x=>r+abs(Math.max(x,kn))+g*x;
    deck({kind:'ramp',s0,s1:e,w:1.35,h:x=>.04+(r-.44)*ss(0,L-4,x)+.4*Math.pow(cl((x-L+3.5)/3.5,0,1),1.5)});if(k)mound(e+.3,end+out,x=>x<end?rel(x):rel(end)*(1-ss(end,end+out,x)),2.9);if(tilt)snow.push({s0:e-1,s1:e+xl+11,h:()=>0,w:3.4,t:x=>tilt*ss(0,2,x)*(1-ss(xl+5,xl+12,x))});
    if(g)drops.push([e-2,e+end+out*.6,g*100]);else drops.push([e-3,e+xl+9,2.5]);lips.push(Math.round(e/ds));F(name,'drop',s0,L+xl+5,20,v,{lip:e,land:e+xl,H,text:land})};
  /* EL: height of the line. fin: the finish. liftA, liftB: where the lift begins and ends. half(s): half the width of the trodden trail. fall: metres from top to bottom. more: anything else the course needs, see README.md */
  const finish=({EL,D=A(),fin,liftA,liftB,name,code,fall,rocks=[],half=()=>3.1,...more})=>{
  feats.forEach((f,i)=>{const p=feats[i-1];if(p)f.back=Math.min(f.back,f.s0-p.s1-1.5)});  // a new try never begins inside the feature before
  const BH=A(),inWall=i=>wood.some(o=>o.kind==='wall'&&i*ds>o.s0-6&&i*ds<o.s1+6);for(let i=0;i<N;i++){const s=i*ds,k=Math.abs(K[i]);BH[i]=inWall(i)||s>fin?0:cl((k-.02)/.03,0,1)*2.6}smooth(BH,14,2);
  const BK=A();for(let i=0;i<N;i++)BK[i]=inWall(i)||s2(i)?0:cl(K[i]*5,-.26,.26);function s2(i){return i*ds>fin}smooth(BK,8,2);
  const T={N,X,Z,TX,TZ,K,W,ds,ex:0,ez:0,G:0,sec:null,like:'',len,name,EL,F:A(),BH,BK,PH:A(),CV:A(),HG:A(),NR:A(),lips,caves:[],hangs:[],slalom:[],rocks,list:feats.map(f=>[f.name,Math.round(f.s0/ds)]),D,drop:fall,steep:.14,type:'bike',code,feats,snow,wood,bends,fin,liftA,liftB};
  // a berm is a bowl: the further out he rides, the steeper it gets. a is the distance from the middle, 1 stands for 2.6 m. With the lane's own bank it is 18 degrees in the middle, 33 at 2 m, 43 at 4 m
  // which way the nearest bend turns. On the straights K itself is noise around zero, so its sign cannot say on which side the berm stands
  T.BS=A();{const mid=bends.map(([a,b])=>{const m=(a+b)/2;return[m,Math.sign(K[W(Math.round(m/ds))])]});for(let i=0;i<N;i++){let g=1e9;for(const[m,sg]of mid){let e=Math.abs(i*ds-m);e=Math.min(e,len-e);if(e<g){g=e;T.BS[i]=sg}}}}
  T.bermP=a=>{a=Math.min(a,5.4);return(.078*a*a+.08*a)/2.6};
  // height of a snow shape at s metres along and d metres to the side
  T.snowH=(s,d)=>{let v=0;for(const m of snow)if(s>=m.s0&&s<m.s1)v+=(m.h(s-m.s0)+(m.t?m.t(s-m.s0)*d:0))*(1-ss(m.w,m.w+(m.w<2.4?1.3:1.9),Math.abs(d)));return v};
  // how far inside the trodden trail a point lies, in metres; below zero is grass. The trail is 6 m wide, wider around jumps, landings and lift, and it covers the whole bowl of a berm
  T.soil=(s,d)=>{const i=W(Math.round(s/ds));let w=half(s);for(const m of snow)if(s>m.s0-4&&s<m.s1+4)w=Math.max(w,m.w+1.2);if(s>fin-14)w=Math.max(w,4.2);if(d*T.BS[i]<0)w+=4.6*Math.min(1,BH[i]/1.6);return cl(w-Math.abs(d),-9,9)};
  // the place on the line next to a point, between the half-metre steps too. i is a step close by
  T.at=(x,z,i,o)=>{let u=i;for(let q=0;q<3;q++){const k=Math.floor(u),t=u-k,a=W(k),b=W(k+1),cx=X[a]+(X[b]-X[a])*t,cz=Z[a]+(Z[b]-Z[a])*t,tx=TX[a]+(TX[b]-TX[a])*t,tz=TZ[a]+(TZ[b]-TZ[a])*t,px=x-cx-size*Math.round((x-cx)/size),pz=z-cz-size*Math.round((z-cz)/size),l=px*tx+pz*tz,l2=1/Math.hypot(tx,tz);u+=cl(l/ds,-2,2);o.d=(px*tz-pz*tx)*l2;o.tx=tx*l2;o.tz=tz*l2}o.s=((u%N)+N)%N*ds;return o};
  /* Wood. How high a deck stands above the lane at (s, d), and -1 where there is none. Walls start flat, bend up through a transition of 2.6 m radius to 60 degrees
     and go on straight; at both ends the wall twists out of the ground. */
  const WR=2.6,W0=.6;T.wallAt=(o,s,e)=>{const th=1.047*ss(o.s0,o.s0+7,s)*ss(o.s1,o.s1-8,s);if(e<=0)return .03;const f=WR*Math.sin(th);return .03+(e<f?WR-Math.sqrt(WR*WR-e*e):WR*(1-Math.cos(th))+(e-f)*Math.tan(th))};T.wallTop=2.25+(3.3-1.3)/1.732;
  T.deck=(s,d)=>{for(const o of wood){if(s<o.s0||s>o.s1)continue;if(o.kind==='wall'){const e=d*o.side-W0;if(e>=-.5&&e<=T.wallTop)return T.wallAt(o,s,e)}else if(Math.abs(d)<=o.w)return o.h(s-o.s0)}return -1};
  /* The same as heights and slopes in the world: what a wheel on wood stands on. The slope is that of the deck itself, never of the drop beside it. */
  const lerpA=(B,s)=>{const u=s/ds,k=Math.floor(u),t=u-k;return B[W(k)]*(1-t)+B[W(k+1)]*t};T.lane=(s,d)=>lerpA(EL,s)-d*lerpA(BK,s);
  T.woodAt=(x,z,i,o)=>{T.at(x,z,i,o);const v=T.deck(o.s,o.d);return o.y=v<0?-1e9:v+T.lane(o.s,o.d)};
  T.woodSlope=(o,out)=>{const e=.12,{s,d}=o,v=T.deck(s,d);let a=T.deck(s-e,d),b=T.deck(s+e,d),w=2*e;if(a<0){a=v;w=e}if(b<0){b=v;w=e}let q=T.deck(s,d-e),r=T.deck(s,d+e),m=2*e;if(q<0){q=v;m=e}if(r<0){r=v;m=e}
    const gs=(b-a)/w+(T.lane(s+e,d)-T.lane(s-e,d))/(2*e),gd=(r-q)/m-lerpA(BK,s);out[0]=gs*o.tx+gd*o.tz;out[1]=gs*o.tz-gd*o.tx;return out};
  return Object.assign(T,more)};
  /* Jumps for a slope, worked out from the speed he comes with: v in metres per second at the lip, EL the height of the line. The flight is followed and the landing is laid under it: it starts a little before the place
     where he comes down, falls almost as steeply as he does (soft is the difference in slope) and runs out into the trail. So a jump fits wherever it is put. Heights are metres above the lane, distances metres along it. */
  const flights=EL=>{const ye=s=>{const u=s/ds,i=Math.floor(u);return EL[W(i)]+(EL[W(i+1)]-EL[W(i)])*(u-i)},gr=s=>(ye(s+1)-ye(s-1))/2,
    // height above the lane x metres behind a lip of height h, with slope k against the lane, and how steep he falls against the lane there
    // measured on the finished bike: he falls a little faster than a stone (11.8), loses a tenth of his speed at the edge and what the climb costs before that. Who stretches his legs at the lip leaves it steeper than the ramp is (pop). CLR: a wheel hangs lower than the middle of the bike
    CLR=.4,fly=(l,h,k,v0,x,a,pop=.17)=>{const v=.9*Math.sqrt(Math.max(9,v0*v0-19.6*Math.max(0,ye(l)+h-ye(l-a)))),g=gr(l)+k+pop,c=11.8*(1+g*g)/(2*v*v);return[ye(l)+h+g*x-c*x*x-ye(l+x),g-2*c*x-gr(l+x)]},
    land=(l,D,hl,m,w,pit,run,h=0,R=8)=>{const k=D-run,hk=hl+m*run,e=D+hl/m,y=x=>{const q=hl-m*(x-D);return x<k?-pit*ss(0,2.5,x):x<e-R/2?q:x<e+R/2?m*(e+R/2-x)**2/(2*R):0};mound(l+.3,e+R/2,pit===0?x=>x<k?h+(hk-h)*x/k:y(x):x=>x>k-2.4&&x<k?-pit+(hk+pit)*ss(k-2.4,k,x):y(x),w);return e+R/2};
    return{fly,gr,
    // a kicker: gap is how far he flies, high how much higher than the trail he comes down. wood: planks on the ramp. bow: how hard the ramp bends upwards. out: over how many metres the landing levels out. pit: how deep the ground lies in between, 0 fills it up, so that nobody falls short
    launch(name,l,gap,v,{high=1.6,w=2.4,wood:wd=false,pit=1.2,soft=.3,kind='gap',amt,bow=.055,out=14,...o}={}){const v1=v+4.4*Math.max(0,-gr(l)-.25); // on a steep slope nobody holds the speed right up to the lip
      let a=8,h=0;const ramp=q=>Math.max(7,Math.sqrt(2*q/bow));for(;!h;gap-=.5)for(let q=.3;q<3.2&&!h;q+=.02)if(fly(l,q,2*q/(a=ramp(q)),v1,gap,a)[0]>=high+CLR)h=q;gap+=.5; // if the speed does not carry him that far, the gap gets shorter
      const m=Math.max(.12,-fly(l,h,2*h/a,v1,gap,a)[1]-soft),run=Math.min(gap*.4,soft*2*v1*v1/11.8*.5);
      if(wd)deck({kind:'ramp',s0:l-a,s1:l,w,h:x=>.06+h*(x/a)**2});mound( // planks lie on earth that reaches a little past them: a hard edge would drop the front wheel
        l-a,a+.3,x=>h*Math.min(1,x/a)**2,w+.4);
      const e=land(l,gap,high,m,w+.5,pit,run,h,out);lips.push(Math.round(l/ds));return F(name,kind,l-a,a+e,Math.round(18+v*1.6),v,{lip:l,land:l+gap-run,h,fly:gap,amt:amt??1,hold:.1,...o})},
    // a drop from a wooden step that points less downhill than the trail, by k. a: how long the step is
    step(name,l,a,k,v,{high=1,w=1.6,soft=.24,...o}={}){const h=k*a-k*1.5;let gap=2;while(fly(l,h,k,v,gap,a,0)[0]>high+CLR&&gap<40)gap+=.1;const m=Math.max(.12,-fly(l,h,k,v,gap,a,0)[1]-soft),run=Math.min(gap*.4,soft*2*v*v/11.8*.5);
      deck({kind:'ramp',s0:l-a,s1:l,w,h:x=>.045+k*(x<3?x*x/6:x-1.5)});const e=land(l,gap,high,m,w+1,.2,run);lips.push(Math.round(l/ds));return F(name,'drop',l-a,a+e,Math.round(18+v*1.6),v,{lip:l,land:l+gap-run,H:h-high+ye(l)-ye(l+gap),h,fly:gap,text:'Land on the slope',...o})}}};
  /* The speed the autopilot keeps, for every point of the line: as fast as the bends allow (grip: metres per second squared), the speed of a jump in front of its lip, and braked in time for what comes next. top: never faster */
  const pacer=(EL,{top=9.5,grip=3.8,brake=5.2}={})=>{const V=A().fill(top);for(let i=0;i<N;i++){let k=0;for(let j=-4;j<=4;j++)k+=K[W(i+j)]/9;V[i]=Math.min(top,Math.sqrt(grip*(1-.8*Math.min(.8,Math.abs(EL[W(i+4)]-EL[W(i-4)])/(8*ds)))/Math.max(1e-3,Math.abs(k))))}
    for(const f of feats){const a=Math.round((f.lip!=null?f.lip-14-Math.max(0,f.v*f.v-top*top)/3:f.s0)/ds),b=Math.round(((f.land??f.s1)+2)/ds);for(let i=a;i<b;i++)V[W(i)]=f.lip!=null?f.v:Math.min(V[W(i)],f.v)}
    for(let q=0;q<2;q++)for(let i=N-1;i>=0;i--){const a=Math.max(1,brake+9.81*Math.min(0,(EL[W(i+4)]-EL[i])/(4*ds)));V[i]=Math.min(V[i],Math.sqrt(V[W(i+1)]**2+2*a*ds))}const Q=V.slice();for(let i=0;i<N;i++)for(let j=1;j<=6/ds;j++)V[i]=Math.min(V[i],Math.max(Q[W(i-j)],Q[i]-3)); // no faster before the bend is behind him
    for(const f of feats)if(f.lip!=null)for(let i=Math.round((f.lip-10)/ds);i<f.lip/ds+2;i++)V[W(i)]=f.v;return s=>V[W(Math.round(s/ds))]};
  /* The heights of the line from how steep it is: grade in percent, parts [from, to, percent] where it differs. Behind the finish it levels out, and from liftA to liftB it goes back up in one straight line */
  const slope=({fin,liftA,liftB,grade=9,parts=[]})=>{const G=A(),EL=A(),set=(a,b,g)=>{for(let i=Math.round(a/ds);i<b/ds;i++)G[W(i)]=g};set(0,fin,grade);set(0,24,Math.min(7,grade));set(fin,liftA,0);for(const p of parts)set(...p);let h=0;for(let i=0;i<N;i++){EL[i]=h;h-=G[i]*.01*ds}
    const a=Math.round((liftA+4)/ds),b=Math.round((liftB-4)/ds),lo=EL[W(a)];for(let i=a;i<N;i++)EL[i]=i<=b?lo+(.2-lo)*(i-a)/(b-a):.2-.2*ss(b,N,i);smooth(EL,10,2);for(let i=0;i<N;i++)EL[i]-=lo/2;return EL};
  return{A,W,K,TX,TZ,X,Z,N,ds,len,smooth,bends,E,feats,snow,wood,lips,drops,F,up,mound,deck,table,plank,gap,wall,berm,drop,flights,pacer,slope,finish}}
