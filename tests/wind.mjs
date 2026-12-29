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

function test(params){
 reset41();clock41=30;Object.assign(testR,{...physical41,scene:10,labSnow:0,looseDepth:.36},params);
 for(let i=0;i<60;i++)run41(1/60)
 const G=preview41;assert(Math.abs(sum(G.D)*G.cell**2)<1e-3);
 return G
}
const off=test({gust:0,zones:0}),z=test({gust:0}),g=test({zones:0}),a=test({erosion:0}),bare=test({scene:3,trackHold:0}),packed=test({scene:3,trackHold:1})
const amount=G=>G.D.filter((_,k)=>Math.abs(k%64-32)<14&&Math.abs((k>>6)-32)<16).reduce((a,b)=>a+Math.abs(b),0)
console.log('interior change sums',...[off,z,g,a].map(amount))
assert(amount(z)>amount(off)&&amount(g)>amount(off)&&!amount(a))
const tr=G=>G.moving.filter((_,k)=>Math.abs(k%64-32)<2).reduce((a,b)=>a+b,0)
console.log('track outgoing',tr(bare),tr(packed));assert(tr(packed)<tr(bare));

`)
await factory(THREE,assert,pct,Worker,once,HOST,TRK,PATH0,GZ,PARK)