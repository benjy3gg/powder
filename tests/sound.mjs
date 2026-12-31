globalThis.DIRT=false; // these tests are about snow, the page itself decides this from the course
// Every prepared sound can be drawn from the recordings, is audible, stays finite, and every sound the game asks for exists.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const at=p=>new URL('../dist/'+p,import.meta.url),lib=fs.readFileSync(at('powder-sound-5.js'),'utf8'),game=fs.readFileSync(at('index.html'),'utf8')
const root={};new Function('self',lib)(root);const{recipes,HITS,VOICES,CUES,ENGINES}=root.PowderSound
// noise stands in for the recordings, so this needs no audio decoder
let q=1;const rnd=()=>(q=q*16807%2147483647)/2147483647*2-1,piece=s=>Float32Array.from({length:44100*s},rnd)
const rec={snow:[piece(2),piece(2)],paper:[piece(1),piece(1),piece(1)],skate:[piece(1),piece(1),piece(1)],wind:[piece(6)],step:Array.from({length:5},()=>piece(.5)),ice:[piece(1),piece(1)],start:[piece(3)],twig:[piece(.6),piece(.6)],breath:[piece(.7),piece(.7)],land:[piece(.4),piece(.4)],rattle:[piece(.3),piece(.3),piece(.3)],rain:[piece(6)],rider:Array.from({length:9},()=>piece(.6))}
let n=0;for(const[k,f]of recipes(['twin','triple','all'],rec)){const x=f();let e=0;for(const v of x){if(!Number.isFinite(v))assert.fail(k+' is not finite');e+=v*v}assert(Math.sqrt(e/x.length)>.002,k+' is silent')
  if(/^(bank|track|loop)/.test(k)){let d=0;for(let i=1;i<x.length;i++)d=Math.max(d,Math.abs(x[i]-x[i-1]));assert(Math.abs(x[0]-x.at(-1))<=d*1.01,k+' clicks where it repeats')}n++}
const known=new Set([...Object.keys(HITS),...Object.keys(VOICES),...Object.keys(CUES)]),used=[...game.matchAll(/(?:P\.play|cue|heard|grunt)\('(\w+)'/g)].map(m=>m[1])
for(const u of used)assert(known.has(u),'unknown sound '+u)
assert(used.length>15&&ENGINES.twin&&ENGINES.triple)
const need={snow:2,paper:3,skate:3,wind:1,step:5,ice:2,start:1,twig:2,breath:2,rider:9};for(const k in need)for(let i=1;i<=need[k];i++)assert(fs.existsSync(at(`samples/${k}-${i}.mp3`)),k+i)
const c=fs.readFileSync(at('CREDITS.txt'),'utf8');assert(/martian/.test(c)&&/Saltbearer/.test(c)&&/by martian/.test(game))
// the rider is only heard in a crash
assert.deepEqual([...new Set([...game.matchAll(/grunt\('(\w+)'/g)].map(m=>m[1]))].sort(),['argh','hnf']);assert(!/play\('breath'/.test(lib))
console.log(n,'sounds,',new Set(used).size,'used by name');console.log('sound OK')
