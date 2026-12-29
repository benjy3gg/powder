/* The snow courses: the round course the game came with, and random tracks from a code (random.js). They also run on dry ground. */
import {cl as clampN,ss as ssN} from '../kit.js';
import {build,codeOf,specOf} from './random.js';
// the original course: corner points of a closed curve
const CPTS=[[0,0],[0,62],[12,122],[56,166],[108,150],[124,98],[104,48],[128,-2],[172,-42],[168,-108],[112,-150],[54,-128],[8,-162],[-52,-184],[-112,-152],[-120,-92],[-68,-74],[-16,-88],[0,-44]];
const up=(t,h)=>h*Math.pow(clampN(t,0,1),1.55),dn=t=>1-ssN(0,1,t);
const table=(h,a,b,c)=>x=>x<a?up(x/a,h):x<a+b?h:h*dn((x-a-b)/c),kick=(h,a)=>x=>x<a?up(x/a,h):x<a+1.5?h+(h*.3-h)*((x-a)/1.5):h*.3*dn((x-a-1.5)/9);
const lerp=(a,b,t)=>a+(b-a)*t;
// features go on the straightest stretch near where they are wanted: [lap fraction, length, profile, lip position]
const FEAT=[[.045,30,table(1.5,9,7,12),9],[.125,24,kick(1.35,9),9],[.315,36,x=>.42*(1-Math.cos(x/7.2*6.2832)),-1],[.40,36,table(2.3,12,9,14),12],[.555,42,x=>x<10?up(x/10,1.6):x<11.5?lerp(1.6,.5,(x-10)/1.5):x<17?.5:x<21?lerp(.5,1.55,ssN(17,21,x)):1.55*dn((x-21)/14),10],[.69,24,kick(1.7,10),10],[.80,29,x=>.36*(1-Math.cos(x/7.2*6.2832)),-1],[.93,30,table(1.7,10,7,12),10]];
// powder by section: 0 is bare base, below 0 the base itself is ice
const SECT=[[0,0],[.19,.52],[.29,0],[.475,-.05],[.54,.12],[.62,.46],[.67,.10],[.745,-.05],[.785,.24],[.875,0]];
const GUNS=[[.018,1],[.235,-1],[.375,1],[.50,-1],[.645,1],[.83,-1],[.965,-1]]; // snow guns: [lap fraction, side]
export default {id:'snow',types:['loop','down'],name:'Snow',word:'snow course',text:(g,c)=>`Deep powder, wind and drifts${c.split?', laps on a groomed track.':c.bike?'. On the bike, as last time.':'. On the snowmobile.'}`,card:'menu-snow.webp',go:'go-snow.webp',
 store:'powder-dry',ground:1,race:'Laps against the clock',build,codeOf,specOf,original:{CPTS,FEAT,SECT,GUNS}};
