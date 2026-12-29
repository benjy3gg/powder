import SNOW from '../dist/tracks/snow/track.js'
Object.assign(globalThis,{TP:512,TR:1024,TS:.5,SNOW}); // the usual size of the world
globalThis.DIRT=false; // these tests are about snow, the page itself decides this from the course
import * as THREE from '../dist/three.webgpu.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
const s=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0],s0=fs.readFileSync(new URL('../dist/versions/v40.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0]
const read=(a,b,t=s)=>t.slice(t.indexOf(a),t.indexOf(b,t.indexOf(a))),HOST=null,TRK=null,PATH0=null,GZ=0,PARK=null
const pct=(times,p=.5)=>[...times].sort((a,b)=>a-b)[Math.floor(times.length*p)].toFixed(3)
const factory=new Function('THREE','assert','pct','Worker','once','HOST','TRK','PATH0','GZ','PARK',
read("let seed=TRK","function bakeWhite")+read('const {CPTS}=','const cAt=')+read('function courseWindZones','const bandS=')+read('const own=(k','function params41')+read('function sample41','const gx0=own')+read('function testHeight','function makeRidge')+read('const crest=z','const scenes39=')+read('function tex(d,r,type,mips)','// blast craters')+read('function stepWind','function stepRidges')+read('let preview41=','function matchRide()')+
`
const rfD=null,dW=F32(),dWf=new Uint16Array(4*DG*DG),gx0=F32(),gz0=F32(),wk={n:0},snowfall=.4;
bakeTerrain()
const zoneTex= {value:bakeWindZones(courseWindZones(PATH))},noiTex={value:bakeNoise()},drG=static41()
for(let k=0;k<D.length;k++){
 const i=k&255,j=k>>8;dBase[k]=H[j*4*TR+i*4];dLo[k]=-cDep[(j*2)*CG+i*2];
 dOb[k]=(k%83===0)?.6:0
}
for(let k=0;k<D.length;k++){const i=k&255,j=k-i;gx0[k]=(dBase[j+((i+1)&255)]-dBase[j+((i-1)&255)])*.25;gz0[k]=(dBase[(k+DG)&65535]-dBase[(k-DG)&65535])*.25}
const sum=d=>d.reduce((a,b)=>a+b,0)
const boot={dBase,dLo,rfD,gx0,gz0,DG,GZ,...drG}
const dynamic=()=>structuredClone({D,dE,dQ,dW,dHf,dWf,dOb,dStamp,dFree:dStamp.slice(),dF:F32(),dR:F32()})
const param=(tick,W)=>({h:.5,tick,W,wx:Math.sin(Math.PI/3),wz:.5,F:0,P:0,dU:0,flowX:tick*.5*W*.8660254,flowZ:tick*.25*W,opt:physical41,mode:0})
const S={x:0,z:0,...boot,...dynamic(),...param(0,14),cand:[]},T=structuredClone(S)
sweepRows(S,0,256);finish41(S,0,256)
for(let i=0;i<256;i+=16)sweepRows(T,i,i+16)
for(let i=0;i<256;i+=16)finish41(T,i,i+16)
assert.deepEqual(T.D,S.D);assert.deepEqual(T.dHf,S.dHf)
console.log('fallback matches',sum(S.D))
const u={t:{value:0},wP:{value:0},wM:{value:new THREE.Vector2()},wD:{value:new THREE.Vector2()},flow:{value:new THREE.Vector3()},fallV:{value:new THREE.Vector3()},wS:{}},testGrid41={value:new THREE.Vector4()},dwTex={value:null},labCover41={},testR={...physical41,scene:0,looseDepth:.36,labSnow:0,cutDepth:.32,cutWidth:.6},RL={value:1},priorR={flow:new THREE.Vector3(),time:0,phase:0},Sled={},rideBefore={...priorR,wind:{gust:1}}
let ridePreview=false,reseed=false
wind.spd=52/3.6;wind.x=1;wind.z=0;

// The packed base is untouchable: whatever the wind does, powder never drops below nothing and the total only moves around.
assert(dLo.every((v,k)=>v===-cDep[((k>>8)*2)*CG+(k&255)*2]||v===0))
const bareAt=dLo.reduce((a,v)=>a+(v>-1e-6),0)
assert(bareAt>200)
function blow(W,P,ticks){
 const G={x:0,z:0,...boot,...dynamic(),cand:[],change:null,moving:null,prior:null}
 G.D.fill(0);G.dQ.fill(0);G.dW.fill(0);G.dE.fill(1);G.dStamp.fill(0)
 delete G.change;delete G.moving;delete G.prior
 const fill=F32()
 for(let t=0;t<ticks;t++){Object.assign(G,param(t,W),{P});sweepRows(G,0,256);finish41(G,0,256);for(let k=0;k<fill.length;k++)fill[k]+=G.dR[k]}
 let low=9,moved=0;for(let k=0;k<G.D.length;k++){low=Math.min(low,G.D[k]-dLo[k]);moved+=Math.abs(G.D[k])}
 return {low,moved:moved/65536,sum:sum(G.D),fill:sum(fill)/65536}
}
const calm=blow(0,0,40),breeze=blow(5,0,120),storm=blow(14.44,0,120),snowy=blow(0,.0007,40)
console.log({calm,breeze,storm,snowy})
for(const r of [calm,breeze,storm,snowy])assert(r.low>-1e-5)
assert(Math.abs(storm.sum)<.05)
// calm air leaves the course alone, a breeze barely touches it, a storm rebuilds it
assert(calm.moved<.002&&breeze.moved<storm.moved*.25&&storm.moved>.01)
assert(Math.abs(snowy.sum/65536-.0007*20)<1e-4)
assert(storm.fill>breeze.fill*3)
// snow falling in a gale lands unevenly, but about as much of it lands
const even=blow(0,.0014,120),blown=blow(14.44,.0014,120)
console.log({even,blown})
assert(Math.abs(blown.sum/even.sum-1)<.25&&blown.low>-1e-5)
console.log('layers OK')
`)
await factory(THREE,assert,pct,Worker,once,HOST,TRK,PATH0,GZ,PARK)