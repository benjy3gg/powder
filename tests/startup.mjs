import SNOW from '../dist/tracks/snow/track.js'
Object.assign(globalThis,{TP:512,TR:1024,TS:.5,SNOW}); // the usual size of the world
globalThis.DIRT=false; // these tests are about snow, the page itself decides this from the course
import * as THREE from '../dist/three.webgpu.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const s=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0],read=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a))),HOST=null,TRK=null,PATH0=null,GZ=0,PARK=null
eval(read('let seed=TRK','function bakeWhite')+read('const {CPTS}=','const cAt=')+read('const own=(k','// a few dozen plume')+read('const dW=own','const depthNow=')+read('function courseWindZones','const bandS=')+`
const trees=[],u={flow:{value:{x:0,z:0}}},rfD=null,snowfall=.4,PEER=null,pickRidges=()=>{},texture=t=>({value:t});
let driftFull=false,sunStale=false
bakeTerrain()
const noiTex=texture(bakeNoise())
`+read('const zoneTex=texture','const drTex=texture')+`
for(let j=0;j<600;j++)stepDrift(1/60)
assert(D.every(Number.isFinite)&&dHf.every(v=>(v&31744)!==31744))
console.log('10s 60hz',dTick,'updates, depth range',Math.min(...D),Math.max(...D))
`.replace('sunStale=false,',''))
