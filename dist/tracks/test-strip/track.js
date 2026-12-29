// The test strip, code T-1: a dead straight lane where each obstacle asks one question of the sled. Settings > Track.
import {TILE,STEP} from '../kit.js';
/* Test strip: a dead straight, flat 512 m lane that meets its own start (the world repeats every 512 m). Each obstacle asks one question
   of the sled. [name, start, length, height at s metres into it and d metres left of the middle] */
export const TESTS=[['Kicker',45,12,s=>s<10?1.5*Math.pow(s/10,1.55):1.5*Math.max(0,1-(s-10)/1.5)],
 ['Tabletop',110,33,s=>{const t=Math.max(0,Math.min(1,(s-18)/14));return s<10?1.8*Math.pow(s/10,1.55):1.8*(1-t*t*(3-2*t))}],
 ['Single bump',175,5,s=>.25*(1-Math.cos(s/5*6.2832))],
 ['Long bumps',205,56,s=>.30*(1-Math.cos(s/7*6.2832))],
 ['Short bumps',287,36,s=>.20*(1-Math.cos(s/4.5*6.2832))],
 ['Left and right bumps',345,40,(s,d)=>{const k=Math.max(0,Math.min(1,.5+(s%10<5?d:-d)/.5));return .16*(1-Math.cos(s/5*6.2832))*k}],
 ['Side slope',405,36,(s,d)=>{const e=Math.max(0,Math.min(1,Math.min(s,36-s)/14));return Math.tan(.36)*(d+5)*e*e*(3-2*e)}],
 ['Half ramp',462,9.5,(s,d)=>(s<8?.8*Math.pow(s/8,1.4):.8*Math.max(0,1-(s-8)/1.5))*Math.max(0,Math.min(1,.5+d/.4))]];
// the same bumps again under 45 cm of powder, then a climb: 40 m at 14 degrees, a flat top and a way down
const POWDER=[515,825],CLIMB=[880,40,30,80,10];
for(const[n,at]of[['Single bump',545],['Long bumps',575],['Short bumps',660],['Left and right bumps',725]]){const t=TESTS.find(t=>t[0]===n);TESTS.push([n+' in powder',at,t[2],t[3]])}
function build(){const ex=TILE,ez=TILE*2,len=Math.hypot(ex,ez),N=Math.floor(len/STEP),A=()=>new Float32Array(N),X=A(),Z=A(),D=A(),EL=A(),ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},[c,up,top,dn,h]=CLIMB;
  for(let i=0;i<N;i++){const s=i*STEP;X[i]=ex*i/N;Z[i]=ez*i/N;D[i]=.45*ss(POWDER[0],POWDER[0]+8,s)*(1-ss(POWDER[1]-8,POWDER[1],s));EL[i]=h*Math.max(0,Math.min(1,(s-c)/up))*(1-ss(c+up+top,c+up+top+dn,s))}
  return{N,X,Z,TX:A().fill(ex/len),TZ:A().fill(ez/len),K:A(),ex,ez,G:0,sec:null,like:'',len,name:'Test strip',EL,F:A(),BH:A(),PH:A(),CV:A(),HG:A(),NR:A(),lips:[],caves:[],hangs:[],slalom:[],rocks:[],list:[...TESTS.map(t=>[t[0],t[1]/STEP]),['Climb',c/STEP]],D,drop:h,steep:h/up,type:'test',code:'T-1'}}
const testH=(s,d)=>{for(const[,a,l,f]of TESTS)if(s>=a&&s<a+l)return f(s-a,d);return 0};
export default {id:'test',store:'powder-dry',code:'T-1',type:'test',seed:1,name:'Test strip',hidden:true,ground:1,grounds:[1],build,testH,TESTS};
