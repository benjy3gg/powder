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
for(const speed of [1,10,30,100]){
 reset41();clock41=speed;
 const ms=[]
 for(let i=0;i<240;i++){let t=performance.now();run41(1/60);ms.push(performance.now()-t)}
 const G=preview41;console.log(speed,'x',G.tick,'ticks, ms/frame mean',sum(ms)/ms.length,'p95',pct(ms,.95),'min/max',G.cut,G.fill,'mass residual',sum(G.D)*G.cell**2);
 assert(Math.abs(sum(G.D)*G.cell**2)<.001);assert(Math.min(...G.D)>-.3601)
}
for(const side of [1,-1]){
 reset41();wind.x=side;testR.gust=0;testR.cohesion=0;testR.scene=0;
 for(let i=0;i<72;i++)run41(1/60)
 const G=preview41;
 let top=0,lee=0,a=0,b=0
 for(let k=0;k<G.D.length;k++){const x=((k%64-32)*G.cell-crest((Math.floor(k/64)-32)*G.cell))*side
 if(Math.abs(x)<.65){top+=G.D[k];a++}if(x>.65&&x<3.5){lee+=G.D[k];b++}}
 assert(top/a<0 && lee/b>0);console.log('wind',side,'crest',top/a,'lee',lee/b)
}
reset41();wind.spd=0;clock41=1;testR.scene=2;testR.labSnow=6;for(let i=0;i<60;i++)run41(1/60);
assert(Math.abs(sum(preview41.D)/4096-.001)<1e-6);console.log('calm snowfall OK')
const snap=preview41.D.slice();run41(0);assert.deepEqual(preview41.D,snap);
reset41();testR.labSnow=0;ridePreview=true;RL.value=0;wind.spd=15;clock41=100;
for(let i=0;i<15;i++)run41(1/60);
assert.equal(sum(D),0);assert(preview41.cut>0);console.log('current ride preview isolated')
const source=[OLD,NEW]
return (async()=>{
for(const W of [5,14.44444])for(const v of [0,1]){
 const w=new Worker("const {parentPort}=require('node:worker_threads');const postMessage=(v,t)=>parentPort.postMessage(v,t);let onmessage;"+source[v]+";parentPort.on('message',data=>onmessage({data}));",{eval:true})
 w.postMessage({boot:v?boot:{...boot,dLo:Float32Array.from(dLo,v=>Math.min(0,v+.042)*.75)}});await once(w,'message')
 let a=dynamic(),times=[],flux=[],end=[],round=[];
 for(let tick=0;tick<100;tick++){
 const start=performance.now()
 w.postMessage({id:tick,a,p:param(tick,W)},Object.values(a).map(x=>x.buffer))
 const [r]=await once(w,'message');a=r.a
 if(tick===0&&v===1&&W===14.44444)assert.deepEqual(a.D,S.D)
 if(tick>=20){times.push(r.ms);flux.push(r.flux||0);end.push(r.ms-(r.flux||0));round.push(performance.now()-start)}
 }
 await w.terminate()
 console.log({W,v:40+v,median:pct(times),p95:pct(times,.95),flux:pct(flux),finish:pct(end),round:pct(round),netM3:sum(a.D)*4,min:Math.min(...a.D),max:Math.max(...a.D)})
}
})()
`.replace('[OLD,NEW]',JSON.stringify([s0,s].map(src=>{let a=src.indexOf('const src=`'+(src===s0?'${sweepRows}':'${sample41}'));return src.slice(a+11,src.indexOf('`;',a)).replace(/\$\{(sample41|fingers41|sweepRows|finish41)\}/g,(_,name)=>{const part=read('function '+name+'(', 'const gx0=own',src);return part.split('\nfunction ')[0]})}))).replace('14),cand','14.44444),cand').replace('14),cand','14.44444),cand')
)
await factory(THREE,assert,pct,Worker,once,HOST,TRK,PATH0,GZ,PARK)
