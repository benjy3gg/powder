/* Cypress Mountain, code C-1: a real mountainside at true size, 1.8 km of trail and about 500 m of drop. Built by Astra as an add-on for v101 and moved into the course format in v107.
   Height data and notices: CREDITS.md. Route and obstacles are estimates. Not affiliated with or endorsed by the event, sponsors, mapping contributors or government agencies. */
import {trail} from '../kit.js';
import {LINE,LIFT,MARKS} from './route.js';
const SIZE=2048,TIMBER=[[188,482],[618,1322],[1485,1840]]; // where the trail runs through old trees
const EASE=[1390,1480,60]; // here, on the steepest part, the bends are eased further: from, to (on the old line), and by how much
let ground=null; // the height map, loaded when the course is chosen
/* The surveyed line is a chain of short kinks, tighter than a bike can turn at speed. It is smoothed until no bend is tighter than 16 m. That moves it by 2 m on average and 8 m at most, and makes it 1.8 km long instead of 2.
   Returns points half a metre apart, and at(s): where a place on the old line is on the new one. */
function route(){const n=LINE.length,box=(A,r)=>A.map((_,i)=>{const h=Math.min(r,i,n-1-i);let q=0;for(let j=-h;j<=h;j++)q+=A[i+j];return q/(2*h+1)}),ease=A=>{const B=box(box(A,EASE[2]),EASE[2]),e=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};return A.map((v,i)=>v+(B[i]-v)*e(i/2,EASE[0]-60,EASE[0])*(1-e(i/2,EASE[1],EASE[1]+60)))},[X,Z,Y]=[36,36,64].map((r,k)=>ease(box(box(LINE.map(p=>p[k]),r),r))),S=[0];
  for(let i=1;i<n;i++)S.push(S[i-1]+Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1]));const P=[];for(let k=0,i=0;k<=S.at(-1)*2;k++){while(i<n-2&&S[i+1]<k/2)i++;const t=(k/2-S[i])/(S[i+1]-S[i]);P.push([X,Z,Y].map(a=>a[i]+(a[i+1]-a[i])*t))}
  return{P,at:s=>S[Math.max(0,Math.min(n-1,Math.round(s*2)))]}}
function build(){const{P:L,at}=route(),ds=.5,fin=(L.length-1)*ds,liftA=fin+48,liftB=liftA+1650,len=liftB+42,N=len*2,X=new Float32Array(N),Z=new Float32Array(N),EL=new Float32Array(N),wd=TIMBER.map(([a,b])=>[at(a),at(b)]),timber=s=>wd.some(([a,b])=>s>a&&s<b);
  // behind the finish the line runs out straight, goes back up in one go and comes to the gate from behind. There is no lift to ride, see lift:false
  const U=L[0],V=L.at(-1),ext=(p,q,d)=>p.map((x,j)=>j===2?x:x+(x-q[j])*d/Math.hypot(p[0]-q[0],p[1]-q[1])),A0=ext(U,L[20],42),B0=ext(V,L.at(-21),48);
  for(let i=0;i<N;i++){const s=i*ds,p=L[i]||(s>=liftB?ext(U,L[20],len-s):s<=liftA?ext(V,L.at(-21),s-fin):A0.map((v,k)=>B0[k]+(v-B0[k])*(s-liftA)/1650));X[i]=p[0];Z[i]=p[1];EL[i]=p[2]}
  const B=trail({N,ds,len,X,Z,size:SIZE}),{K,bends,F,mound}=B,{launch,step}=B.flights(EL);
  for(let i=3;i<fin/ds;i++)if(Math.abs(K[i])>.014){let k=i;while(i<fin/ds&&Math.sign(K[i])===Math.sign(K[k])&&Math.abs(K[i])>.009)i++;bends.push([k*ds,i*ds])}
  // ribs across the trail: roots and stones, n of them, h high at most
  const rough=(s,n,h)=>{for(let j=0;j<n;j++){const v=s+j*3.4;mound(v,3,x=>h*(.6+.4*Math.cos(j*2.7))*Math.sin(x*Math.PI/3)**2,1.85)}},m=MARKS.map(at);
  mound(40,15,x=>.6*Math.sin(Math.PI*x/15)**2);
  step('Upper Drop',142,15,.2,9);
  rough(at(209),16,.12);rough(at(305),14,.18);F('Root Steps','rocks',at(305),48,18,7,{tip:'Root steps and rock ribs'});
  launch('Dirt Gap',m[7],13,11.5,{pit:0,tip:'Carry speed through the clearing'});
  launch('Road Gap',m[8]-6,14,12,{out:18,wood:true,tip:'Aim across the service road'});
  launch('Forest Hip',563,8,10,{high:1.1,pit:0,tip:'Look for the bend behind it'});
  for(const s of [665,765,862,990,1112,1200])rough(at(s),9,.10);
  launch('Clearing Jump',m[17]+28,6,8,{high:1,bow:.03,soft:.34,out:18,pit:0,tip:'Stay straight into the clearing'});
  launch('Timber Gap',m[18]+24,5,7.5,{high:.8,soft:.34,out:18,bow:.03,pit:.4,wood:true,w:2.1,tip:'Between the trees. Brake for the bend behind it'});
  rough(at(1510),10,.10);rough(at(1627),13,.15);F('Rock Garden','rocks',at(1627),46,20,7,{tip:'Bumpy rock steps'});
  step('Lower Drop',m[22]+12,14,.2,9.5);
  const d=m[23]+4;launch('Double Transition',d,7,9.5,{wood:true,high:1,bow:.045,out:18,tip:'Link the two transitions'});
  launch('Second Transition',d+42,9,11,{high:1.1,kind:'jump',pit:0});
  launch('Finish Jump',m[24]+12,9,10,{high:1.4,bow:.045,out:18,wood:true,w:2.6,tip:'Final jump, keep it straight'});
  // rocks beside the trail: [step, metres to the side, size]
  const rocks=Array.from({length:185},(_,j)=>{const s=at(j<55?1618+j*1.52:60+(j*57.17)%1740);return[Math.round(s/ds),(j%2?1:-1)*((j<55?4:6.6)+1.15*(1+Math.sin(j*23))),.62+1.18*Math.sin(j*7.8)**2]});
  const plan=(G,z)=>{for(const[a,b]of[[195,365],[512,550],[645,1315],[1500,1700]])z('stone',at(a),at(b),.65)};
  // a place for a tree: close to the trail in the timber, further away elsewhere
  const tree=(rand,cd)=>{const i=Math.floor(rand()*fin*2),s=i*ds,old=timber(s),d=(old?3.7:23)+rand()**1.6*86,e=rand()<.5?1:-1,x=X[i]+B.TZ[i]*e*d,z=Z[i]-B.TX[i]*e*d,c=cd(x,z);return c<5.2||c<12&&!old||x<0||z<0||x>=SIZE||z>=SIZE?null:[x,z]};
  return B.finish({EL,fin,liftA,liftB,name:'Cypress Mountain',code:'C-1',fall:U[2]-V[2],rocks,half:s=>timber(s)?1.65:2.7,plan,tree,guns:[],size:SIZE,lift:false,caps:false,poles:100,flags:2.5,pace:B.pacer(EL),
    terrain:H=>{for(let i=0;i<H.length;i++)H[i]=ground[i]*.025},scenery})}
function scenery({T,P3,Parts,V3,beam,UP,STL,FR,place3,terrainH,cAt,cDist}){
 // Boundary tape following the banked terrain and the steel lift towers
 const postUp=new V3(1,0,0),scarlet=[.71,.033,.016],cream=[.88,.8,.58];
 for(let s=0;s<T.fin;s+=56){
   const C=P3(s+20,0,0),G=new Parts();
   for(let side of [-1,1]){
    let last=null;
    for(let i=s;i<=s+56&&i<T.fin;i+=4){
      const d=side*(4.4+1.3*Math.sin(i*.022)**2),v=P3(i,d,0);v.y=terrainH(v.x,v.z)+1;v.sub(C);
      if(i%8===0)beam(G,v.clone().add(new V3(0,-1.23,0)),v,.05,.05,postUp,STL,.7,.1);
      const tip=v.clone().add(new V3(0,-.12,0));if(last)beam(G,last,tip,.027,.088,UP,i%16?scarlet:cream,.72);last=tip;
    }
   }place3(G,C,50)
 }
 for(const [aa,bb] of [LIFT,[[1364,956],[1518,438]]]){
 const stations=[];
 for(let i=0;i<=12;i++){const t=i/12,x=aa[0]+(bb[0]-aa[0])*t,z=aa[1]+(bb[1]-aa[1])*t;if(cAt(cDist,x,z)>8)stations.push(new V3(x,terrainH(x,z)+16,z))}
 const across=new V3(bb[1]-aa[1],0,aa[0]-bb[0]).normalize();
 stations.forEach((v,i)=>{const G=new Parts(),mid=new V3(),last=stations[i-1];
 beam(G,new V3(0,-19,0),mid,.56,.56,postUp,STL,.64,.45);
 beam(G,across.clone().multiplyScalar(-4),across.clone().multiplyScalar(4),.6,.6,UP,STL,.6,.4);
 if(last)for(const d of [-3.6,3.6]){
  const offset=across.clone().multiplyScalar(d);
  let p=offset;
  for(let k=1;k<=8;k++){const t=k/8,q=last.clone().sub(v).multiplyScalar(t).add(offset);q.y-=Math.sin(t*Math.PI)*2;beam(G,p,q,.065,.065,UP,FR,.66,.4);p=q;
   if(k%4===2){const m=q.clone().add(new V3(0,-3,0));beam(G,m,q,.08,.08,postUp,STL,.62,.4);beam(G,m.clone().addScaledVector(across,-1.5),m.clone().addScaledVector(across,1.5),.64,.24,UP,STL,.62,.4)}
  }
 }
 place3(G,v,100)})}
}
const L=(t,u)=>[t,u];
export default {id:'cypress',code:'C-1',type:'bike',seed:11,name:'Cypress Mountain',word:'mountain',kind:'Mountain downhill',text:'A real mountainside in British Columbia. 1.8 km down with roots, rocks and big gaps. On the bike.',card:'tracks/cypress/card.webp',go:'tracks/cypress/go.webp',
 ground:0,grounds:[0,1,2,3,4],race:'From the top to the finish, with checkpoints and the clock',hello:'Cypress Mountain. Ride through the gate. R starts again.',
 about:'Downhill course on real terrain, 1.8 km long, with 12 features. Built by Astra.',
 // short: shown where the course is chosen. full: the whole notice, [heading or null, [text or [text, link], ...]]
 credits:{by:'Course by Astra',short:[L('Open Government Licence – Canada','https://open.canada.ca/en/open-government-licence-canada'),L('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright')],full:[
  [null,['This independent game course is an approximation. It is not affiliated with or endorsed by the event, sponsors, mapping contributors or government agencies. It is unsuitable for navigation.']],
  ['Elevation',['Contains information licensed under the ',L('Open Government Licence – Canada','https://open.canada.ca/en/open-government-licence-canada'),'. Natural Resources Canada, CanElevation series.']],
  [null,[L('High Resolution Digital Elevation Model','https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995'),', project BC-Vancouver_Island_Sunshine_Coast_2018-1m, terrain layer.']],
  [null,[L('Medium Resolution Digital Elevation Model','https://open.canada.ca/data/en/dataset/18752265-bda3-498c-a4ba-9dfe68cb98da'),', 30 m terrain layer for gaps.']],
  [null,['Powder clips, resamples, blends and quantizes these sources, then modifies slopes and builds game features.']],
  [null,['MRDEM incorporates Copernicus data. ',L('Modified data notice','https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM')]],
  [null,['produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.']],
  ['Lift positions',['Lift reference points © ',L('OpenStreetMap contributors','https://www.openstreetmap.org/copyright'),' via ',L('OpenSkiMap','https://openskimap.org/'),'. The source database is available under the ',L('Open Database License 1.0','https://opendatacommons.org/licenses/odbl/1-0/'),'. Positions are approximate and adjusted for gameplay.']],
  ['Course references',['The route and obstacles were estimated from a published course diagram and race footage. Neither source is bundled. The game uses independently modelled features and descriptive names.']]]},
 async load(){ground??=await(await import('./terrain.js')).heights()},build};
