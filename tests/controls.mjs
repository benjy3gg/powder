globalThis.DIRT=false; // these tests are about snow, the page itself decides this from the course
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from '../dist/three.webgpu.js'
const s=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0];
const read=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const clampN=(v,a,b)=>Math.max(a,Math.min(v,b)),ssN=(a,b,v)=>{v=clampN((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const els=[],storage={},localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},document={createElement(type){let e={style:{},classList:{toggle(){}},type,append(){},insertBefore(){},prepend(){},addEventListener(){},add(){},setAttribute(k,v){this[k]=v}};els.push(e);return e}},Option=class{},TABS=[{b:{textContent:"World"},p:document.createElement("div")},{b:{textContent:'Ridge lab'},p:document.createElement('div')}];
const button=n=>els.find(v=>v.type==='button'&&v.textContent===n).onclick(),slider=(n,x)=>{const a=els.find(v=>v['aria-label']===n);a.value=x;a.oninput()};
let orbit=0,orbP=0,HOST=null,cfg={blow:0,wind:18},reseed=false,treeSrc=[{}],treeFullM={},add=()=>({layers:{set(){}}}),upTree=()=>{},instGeo=()=>{},putTree=()=>{},keep=()=>{},showCfg=()=>{},two=()=>false,say=()=>{},menu=()=>{},tuneWind=()=>{};
const run=new Function('THREE','assert','clampN','ssN','document','Option','TABS','HOST','cfg','treeSrc','treeFullM','add','upTree','instGeo','putTree','keep','showCfg','two','say','menu','tuneWind','localStorage','slider','clickIt','els',`
let stats41={},clock41=1,reset41=()=>{},orbit=0,orbP=0,RL={value:0},labEdited=false,self={},matchRide=()=>{};
${read("const ground41=","function noiseMip41")}
const ${read('tune={size:','const RTune=')}
${read('const ridgeDefault=', 'function tuneWind(')}
${read('function tex(d,r,type,mips)','// blast craters')}
${read(" const B=TABS.find(t=>t.b.textContent==='Ridge lab').p;",' const deb=TABS.find')}
const samples=[];
for(let j=0;j<11;j++){
 if(j===9)continue; choice.value=j;choice.onchange();
 const a=performance.now();makeRidge();samples.push((performance.now()-a).toFixed(1));
 assert.equal(testR.scene,j); assert.equal(labBuffer.length,512*512*4);
 for(const x of labBuffer)if((x&31744)===31744)throw Error('invalid height');
}
console.log('bake ms',samples.join(', '));
choice.value=4;choice.onchange();slider('Terrain Width',.8);slider('Terrain Depth',.4);slider('Direction swing',12);slider('Gust strength',.6);slider('Zone strength',.7);slider('Mist distance',230);choice.value=10;choice.onchange();
clickIt("100×");assert.equal(clock41,100);clickIt("Erosion");assert.equal(testR.inspect,3);clickIt("Transport");assert.equal(testR.inspect,4);clickIt("Deposition");assert.equal(testR.inspect,5);slider("Cohesion",.6);clickIt('Save');const snapshot=JSON.stringify(testR);clickIt('Reset');assert.equal(testR.scene,0);clickIt('Load');assert.equal(JSON.stringify(testR),snapshot);assert.equal(code.value,snapshot);clickIt('Apply to ride');assert.equal(rideR.cohesion,.6);assert(!("labSnow" in rideR));assert.equal(rideR.reach,230);assert.equal(rideR.zones,.7);assert.equal(rideR.turn,12);assert(!('scene' in rideR));console.log('roundtrip, zones and ride OK');
localStorage.setItem('ridgeMine',JSON.stringify({air:1,softness:.9,span:1,scene:7,width:.42}));clickIt('Load');assert.equal(testR.width,.42);assert.equal(testR.scene,7);assert(!('air' in testR));console.log('old preset ok');
`);
run(THREE,assert,clampN,ssN,document,Option,TABS,HOST,cfg,treeSrc,treeFullM,add,upTree,instGeo,putTree,keep,showCfg,two,say,menu,tuneWind,localStorage,slider,button,els)
