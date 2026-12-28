globalThis.DIRT=false; // these tests are about snow, the page itself decides this from the course
// Snow rollers break off damp slopes, roll downhill, grow, stop on the flat and never appear in dry powder.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const s=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0]
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const run=(kind,grade)=>new Function('kind','grade',`
const noop=()=>chain,chain=new Proxy(noop,{get:(t,k)=>k==='needsUpdate'?0:chain,set:()=>true})
const V3=class{set(){return this}},THREE={Quaternion:class{setFromAxisAngle(){return this}multiply(){return this}}},mt={compose:noop}
const RLN=28,rollers=Array.from({length:RLN},()=>({on:false}));let rollAt=0,rollM={instanceMatrix:{},setMatrixAt:noop}
const clampN=(v,a,b)=>Math.min(b,Math.max(a,v)),ssN=(a,b,x)=>{x=clampN((x-a)/(b-a),0,1);return x*x*(3-2*x)},wrapN=v=>v
const terrainH=(x,z)=>-grade*Math.min(x,20),snowDepth=()=>.4,cellOf=()=>0,dF=[0],rq=[],tl0=[1],cfg={kind}
const S={x:0,z:0,v:12,vx:0,vz:12,yr:.2,ground:1,dep:.3}
${cut('const slopeAt=(x,z)','/* Small slabs. ')}
let born=0,far=0,big=0;for(let i=0;i<30*20;i++){if(i===300)S.v=0;stepRollers(1/30);S.z+=S.v/30*.2;for(const o of rollers)if(o.on){born=Math.max(born,1);far=Math.max(far,o.x);big=Math.max(big,o.r)}if(rq.length>20)rq.length=0}
return{born,far,big,left:rollers.filter(o=>o.on),trail:rq.length}`)(kind,grade)
const wet=run(2,.5),dry=run(0,.5),flat=run(2,.02)
console.log(`wet slope: furthest ${wet.far.toFixed(1)} m, largest radius ${(wet.big*100).toFixed(0)} cm, ${wet.left.length} left`)
assert(wet.far>5&&wet.big>.15&&wet.big<=.30)
assert(wet.left.every(o=>o.rest>0),'rollers come to rest')
assert.equal(dry.born,0);assert.equal(flat.born,0)
console.log('rollers OK')
