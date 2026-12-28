globalThis.DIRT=false; // these tests are about snow, the page itself decides this from the course
// A pressed track counts as packed snow while it is fresh, and turns back into powder as snow covers it.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const s=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0]
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const {press,firmAt,rutAt,dF,u}=new Function(`
const DG=256,u={t:{value:0}},dF=new Float32Array(DG*DG),own=(k,f)=>f(),clampN=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,ssN=(a,b,x)=>{x=clampN((x-a)/(b-a),0,1);return x*x*(3-2*x)}
${cut('const RG=1024','// a few dozen plume sources')}
return {press:pressRut,firmAt,rutAt,dF,u}`)()
for(let z=0;z<20;z+=.25)for(const x of [10,10.5])press(x,z,.18)
const line=()=>firmAt(10.25,10)
assert(line()>.99);assert.equal(firmAt(14,10),0)
const cover=c=>{dF.fill(c);return line()}
const seen=[0,.01,.04,.07,.10,.2].map(cover)
console.log('firmness under 0, 1, 4, 7, 10, 20 cm of cover',seen.map(v=>v.toFixed(2)).join(' '))
assert(seen[1]>.99&&seen[3]<seen[2]&&seen[4]<.05&&seen[5]===0)
assert(seen.every((v,i)=>!i||v<=seen[i-1]))
assert.equal(rutAt(10.25,10),0)
// a track that had two minutes to freeze keeps carrying under a little more snow
u.t.value=0;const young=cover(.09);u.t.value=200;assert(cover(.09)>young)
// riding it again clears it
for(let z=0;z<20;z+=.25)for(const x of [10,10.5])press(x,z,.18)
assert(line()>.99)
console.log('tracks OK')
