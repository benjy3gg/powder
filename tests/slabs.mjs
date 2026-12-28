globalThis.DIRT=false; // these tests are about snow, the page itself decides this from the course
// A slab needs new snow on a steep bank, moves its snow downhill without losing any, and buries old tracks where it stops.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const s=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0]
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const run=(load,grade)=>new Function('load','grade',`
const DG=256,TOUCH=false,D=new Float32Array(DG*DG).fill(load),dF=new Float32Array(DG*DG),dLo=new Float32Array(DG*DG).fill(-1),slabs=[],SLOAD=${s.match(/SLOAD=([\d.]+)/)[1]},SSTEEP=${s.match(/SSTEEP=([\d.]+)/)[1]}
const clampN=(v,a,b)=>Math.min(b,Math.max(a,v)),ssN=(a,b,x)=>{x=clampN((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const slopeAt=(x,z)=>[x>80&&x<100?-grade:0,0] // a bank that falls towards +x between 80 and 100 m
${cut('const moved41=new Map()','function sendGrid(){')}
${cut('const cellAt=(i,j)','function crackLine(o){')}
const sum=()=>D.reduce((a,v)=>a+v,0),before=sum(),o=releaseSlab(90,100);if(!o)return null
for(let i=0;i<90;i++){moveSlab(o,1/30);if(i%15===14)pushSnow(D)}pushSnow(D)
let cx=0,w=0,f=0;for(let k=0;k<D.length;k++){const g=D[k]-load;if(g>1e-4){cx+=(k%DG)*2*g;w+=g}f+=dF[k]}
return{lost:sum()-before,cells:o.cells.length,left:Math.max(...o.cells.map(c=>D[c.k])),vol:o.vol,gainAt:cx/w,from:o.cells.reduce((a,c)=>a+c.i*2,0)/o.cells.length,fill:f}`)(load,grade)
const a=run(.4,.5)
console.log(`slab of ${a.cells} cells, ${a.vol.toFixed(1)} m³, from ${a.from.toFixed(0)} m to ${a.gainAt.toFixed(0)} m, balance ${a.lost.toExponential(1)} m`)
assert(a.cells>=4&&Math.abs(a.lost)<.01&&a.gainAt>a.from+2&&a.fill>.1)
assert.equal(run(.1,.5),null,'too little new snow');assert.equal(run(.4,.2),null,'not steep enough')
console.log('slabs OK')
