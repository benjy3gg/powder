/* Ground test, code G-1. Six straight lanes side by side, each on another ground, all level. One lap rides through every lane, goes 100 m away and comes back.
   So the second lap shows what is left of the tracks of the first: are they still there, are they still sharp, what did the weather do to them.
   LANES is also read by the game (T.lanes), which says the name when he rides in, and by the test in tools (ground-lanes). */
import {polygon,trail,ss} from '../kit.js';
export const LANES=[['dirt','Packed dirt'],['sand','Sand'],['mud','Mud'],['deep','Deep mud'],['gravel','Gravel'],['snow','Snow']];
const X0=196,X1=300,Z0=60,GAP=14,R=6.9,A=226,B=262; // the grounds lie between x = A and x = B
function build(){
  const V=[[40,Z0,20]];LANES.forEach((_,i)=>{const z=Z0+i*GAP,last=i===LANES.length-1;if(i)V.push([i&1?X1:X0,z,R]);if(!last)V.push([i&1?X0:X1,z,R])});V.push([40,Z0+(LANES.length-1)*GAP,20]);
  const T0=trail(polygon(V)),{X,Z,N,ds,len,bends,F}=T0;
  // metres along the line where each ground begins and ends
  const lanes=LANES.map(([id,name],i)=>{const z=Z0+i*GAP;let a=1e9,b=-1e9;for(let k=0;k<N;k++)if(Math.abs(Z[k]-z)<.5&&X[k]>=A&&X[k]<=B){a=Math.min(a,k*ds);b=Math.max(b,k*ds)}return{id,name,s0:a,s1:b,z,x0:A,x1:B,dir:i&1?-1:1}}),by=id=>lanes.find(l=>l.id===id);
  const last=lanes.at(-1),fin=last.s1+66,liftA=fin+16,liftB=len-30,EL=T0.A();
  const plan=(G,z)=>{for(const[id,k,v]of[['sand','sand',.12],['mud','mud',.88],['gravel','stone',.92]]){const l=by(id);z(k,l.s0,l.s1,v)}};
  const T=T0.finish({EL,fin,liftA,liftB,name:'Ground test',code:'G-1',fall:0,plan,guns:[],lift:false,pace:T0.pacer(EL,{top:6.5}),lanes,dips:false});
  // the deep mud lies in a bed of its own, 13 cm deep, over most of the width of the lane. Fields: see T.mud in dirt-trails/network.js
  const d=by('deep'),nx=(B-A)/.02|0,nz=220;T.mud={y:0,x:A,z:d.z-nz*.01,nx,nz,sx:(A+B)/2,sz:d.z,lane:99,go:2.2,old:2.2,s:d.s0-6,pud:[[9,1.4,1.3,.7,.05],[25,3.0,1.5,.7,.05]],ruts:[]};
  T.mudBed=(H,TR,TS)=>{const Q=T.mud,m=TR-1;for(let j=Math.floor(Q.z/TS);j<=(Q.z+nz*.02)/TS;j++)for(let i=Math.floor(Q.x/TS);i<=(Q.x+nx*.02)/TS;i++){const x=i*TS,z=j*TS,e=Math.min(x-Q.x,Q.x+nx*.02-x,z-Q.z,Q.z+nz*.02-z)-.3;if(e>0)H[(j&m)*TR+(i&m)]-=.135*ss(0,1.2,e)}};
  // real snow in one lane: metres of it, written into the grid of the game (cells of 2 m, n across). No list of stones here: then the page takes only the snow from T.nat
  const w=by('snow');T.nat={half:()=>3.1,tight:()=>false,snow:(G,n)=>{for(let j=-3;j<=3;j++)for(let i=Math.floor(A/2)-2;i<=B/2+2;i++){const x=i*2,z=Math.round(w.z/2)*2+j*2,h=.20*ss(A-2,A+4,x)*ss(B+2,B-4,x)*(1-ss(2.6,5.6,Math.abs(z-w.z)));const k=((z/2)&(n-1))*n+(i&(n-1));if(h>G[k])G[k]=h}}};
  return T}
export default {id:'lanes',code:'G-1',type:'bike',seed:131,name:'Ground test',word:'ground test',text:'Six lanes side by side: packed dirt, sand, mud, deep mud, gravel and snow. Ride a lap, come back and look at your tracks.',card:'tracks/lanes/card.webp',go:'go-dry.webp',kind:'Test course',
  ground:0,grounds:[0],race:'One lap through all six lanes, with the clock',hello:'Ground test. Ride through all six lanes, stop behind the finish, and ride them again.',about:'Six lanes with six grounds, to see how tyre tracks last on each of them. Change the weather in the settings to see what it does to them.',build};
