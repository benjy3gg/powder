/* Bike park. One fixed course for the bike, code B-1: a mountain with a lift line straight up one side and a trail that winds down
   the rest of it. The line is a polygon with rounded corners, so bends have an exact radius and everything on it has an exact place.
   Sizes follow published trail guides: tabletops 9 to 30 m long, ramps of 15 to 25 degrees, gaps of 4 and 7.5 m, planks 60 and 40 cm. */
import {polygon,trail,ss,cl} from '../kit.js';
const PARKV=[[62,56,12],[300,70,17.5],[306,110,17.5],[128,139,14],[122,170,14],[310,200,17.5],[314,240,17.5],[212,247,13],[176,288,13],[112,291,17.5],[108,331,17.5],[496,350,17.5],[500,392,17.5],[62,406,12]];
function build(){const B=trail(polygon(PARKV)),{A,W,K,N,ds,smooth,bends,E,snow,lips,drops,F,up,mound,deck,table,plank,gap,wall,berm,drop}=B;
  // --- first lane
  {const s=26;mound(s,35,x=>.32*(1-Math.cos(x/7*6.2832))*ss(0,6,x)*ss(35,29,x),3);F('Rollers','rollers',s,35,16,5)}
  table('First table',84,1.05,4.3,3.4,9,8);table('Table two',130,1.4,5.2,4.2,11,8.5);berm('First berm',[0,1],8);
  // --- second lane
  plank('Ladder bridge',E(1)+20,24,.65,1.0,5,5);gap('Kicker gap',E(1)+78,1.1,4.8,3.4,.5,9,.5,8.5);wall('The Wall',[2,3],9.5);
  // --- third
  plank('Skinny',E(3)+31,18,.5,.6,4.5,4);
  {const s=E(3)+76;deck({kind:'ramp',s0:s,s1:s+9,w:1.2,h:x=>.04+1.05*ss(0,8,x)});mound(s+8.2,10.5,x=>.36*(1-ss(1.5,10.5,x)),2.8);lips.push(Math.round((s+9)/ds));F('Drop','drop',s,20,20,6,{lip:s+9})}
  {const s=E(3)+122;mound(s,22,x=>x<5.2?up(x/5.2,1.15):x<10?1.15-.8*ss(5.2,6.8,x)+.65*ss(7.6,9.6,x):1.0*(1-ss(10,21,x)));lips.push(Math.round((s+5.2)/ds));F('Doubles','jump',s,22,22,8,{lip:s+5.2,land:s+9.6})}
  berm('Big berm',[4,5],8.5);
  // --- fourth
  gap('Canyon gap',E(5)+35,1.6,6.6,4.3,1.15,13,2.0,11,2.0,1.0);wall('Double wall',[6,7],9.5);plank('Log ride',E(7)+26,12,.7,.4,4,4);berm('Third berm',[8,9],8);
  // --- fifth
  {const s=E(9)+30;mound(s,28,x=>x<5?up(x/5,1):x<8.5?1-.1*(x-5)/3.5:-1.4+2.3*(1-ss(8.5,21,x))+1.4*ss(20,28,x));lips.push(Math.round((s+5)/ds));F('Step-down','jump',s,28,24,8.5,{lip:s+5,land:s+8.5})}
  plank('Rainbow',E(9)+88,22,2.0,1.1,6.5,0,1);
  // --- the drops, small to big
  drop('Curb drop',E(9)+134,{L:10,r:.8,H:.8,v:6,land:'flat landing'});drop('Roll-off',E(9)+174,{L:13,r:1.5,H:1.5,k:.35,g:.11,out:10,v:7,land:'sloped landing'});
  {const s=E(9)+220,L=14,M=8.5;deck({kind:'ramp',s0:s,s1:s+L,w:1.35,h:x=>.04+1.96*ss(0,L-4,x)+.4*Math.pow(cl((x-L+3.5)/3.5,0,1),1.5)});deck({kind:'ramp',s0:s+L+.02,s1:s+L+M,w:1.7,h:x=>.95+.25*Math.pow(cl((x-M+3)/3,0,1),1.5)});lips.push(Math.round((s+L)/ds),Math.round((s+L+M)/ds));drops.push([s+L,s+L+M+12,7]);F('Double drop','drop',s,L+M+7,20,6,{lip:s+L,lip2:s+L+M,land:s+L+M+3,H:1.2,text:'twice, then flat'})}
  drop('Flat drop',E(9)+270,{L:15,r:2,H:2,v:6.5,land:'flat landing'});berm('Last berm',[10,11],8.5);
  // --- the run in
  drop('Side hill',E(11)+30,{L:15,r:2,H:2,v:6.5,tilt:.3,land:'landing tilts to the side'});drop('Cliff drop',E(11)+78,{L:16,r:2,H:3,k:.42,g:.14,out:16,v:8,land:'steep landing'});drop('Big drop',E(11)+138,{L:17,r:2.2,H:4,k:.5,g:.16,out:20,v:9,land:'steep landing'});
  table('Big table',E(11)+222,2.1,7,6,16,11);table('Finish jump',E(11)+292,1.6,5.8,4.6,13,9.5);
  const fin=E(11)+334,liftA=bends[12][1]+7,liftB=bends[13][0]-7;
  // --- how steep: percent by stretch, then back up under the lift
  const G=A(),EL=A(),D=A(),gr=(a,b,g)=>{for(let i=Math.round(a/ds);i<b/ds;i++)G[W(i)]=g};gr(0,fin,8.6);gr(0,24,7);gr(62,84,11);gr(E(1),E(1)+44,5);gr(E(1)+46,E(1)+76,12.5);gr(E(1)+100,E(3),6.5);gr(E(3),E(3)+52,4.5);gr(E(3)+100,E(3)+122,11);gr(E(5)-14,E(5)+29,13);gr(E(5)+58,E(7),6.5);gr(E(7),E(7)+42,4.5);gr(E(9)+4,E(9)+30,12);gr(E(9)+80,E(9)+112,6);gr(E(11)+186,E(11)+222,13);gr(E(11)+258,E(11)+292,10);for(const d of drops)gr(...d);gr(fin,liftA+4,1);gr(liftA+4,liftB-4,0);smooth(G,10,2);
  let h=0;for(let i=0;i<N;i++){EL[i]=h;h-=G[i]*.01*ds}const lo=EL[W(Math.round((liftA+4)/ds))],a=Math.round((liftA+4)/ds),b=Math.round((liftB-4)/ds);for(let i=0;i<N;i++){if(i>=a&&i<=b)EL[i]=lo+(0.2-lo)*((i-a)/(b-a));else if(i>b)EL[i]=.2-.2*ss(b,N,i)}smooth(EL,10,2);const mid=lo/2;for(let i=0;i<N;i++)EL[i]-=mid;
  /* Sand, mud, stones and puddles, for ground G (see README.md). They lie where he has to be slow anyway or has room to pass, never on a run-up that needs speed */
  const soilPlan=(G,z,pud)=>{const f=n=>T.feats.find(f=>f.name===n),all=G===0;
    if(all||G===3){z('sand',f('Ladder bridge').s0-15,f('Ladder bridge').s0-4,.10);z('sand',f('Curb drop').s0-23,f('Curb drop').s0-9,.12);z('sand',E(9)+278+26,E(9)+278+52,.17);z('sand',T.fin+6,T.fin+34,.14);z('sand',3,17,.07,{d:2.1,w:1.7})}
    if(G===3){for(const n of['Rollers','Drop','Side hill','Flat drop','Double drop'])z('sand',f(n).s1+3,f(n).s1+14,.09);z('sand',E(2)-60,E(2)-34,.08);for(const b of f('Last berm').ks)z('sand',T.bends[b][0],T.bends[b][1],.05)}
    if(all||G===4){const w=f('Skinny').s0-19;z('mud',w,w+7,.8);pud(w+3.5,-1.3,1.6,1.2,.07);const l=f('Side hill').s0-26;z('mud',l,l+12,.85);pud(l+3.5,1.2,1.7,1.3,.08);pud(l+8.5,-1.1,1.5,1.2,.07);z('mud',T.fin+42,T.fin+66,.9);pud(T.fin+48,1.2,2.2,1.5,.09);pud(T.fin+57,-1.0,2.4,1.7,.12);pud(T.fin+63,1.9,1.4,1.2,.07);pud(9,-2.2,1.6,1.1,.07);z('mud',5,14,.75,{d:-2.4,w:1.6})}
    if(G===4){for(const[n,d]of[['Rollers',1.6],['First table',-1.7],['Table two',1.7],['Drop',-1.6],['Rainbow',1.5],['Curb drop',-1.7],['Flat drop',1.6],['Side hill',-1.6]]){const s=f(n).s1+9;z('mud',s-5,s+5,.7,{d:d*.8,w:1.9});pud(s,d,1.5,1.15,.06)}z('mud',T.liftA+20,T.liftA+80,.6)}
    if(G!==2){z('stone',f('Kicker gap').s0-34,f('Kicker gap').s0-14,.9);z('stone',E(5)+4,E(5)+22,.9);z('stone',f('Big table').s0-50,f('Big table').s0-32,.85)}else z('stone',f('Kicker gap').s0-34,f('Kicker gap').s0-14,.8)};
  const T=B.finish({EL,D,fin,liftA,liftB,name:'Bike park',code:'B-1',fall:-lo,plan:soilPlan,guns:[[72,1],[560,-1],[985,1],[1222,-1]]});return T}
export default {id:'park',code:'B-1',type:'bike',seed:9,name:'Bike park',word:'bike park',text:g=>`${g===1?'Packed snow':'Dirt'} trail downhill with jumps, drops and berms. On the bike.`,card:'menu-park.webp',go:'go-park.webp',
 store:'powder-park',ground:0,race:'From the top to the finish, with checkpoints and the clock',hello:'Bike park. Ride through the gate. R starts again.',lessons:true,
 about:'A downhill trail for the e-bike with jumps, gaps, planks, berms and wall rides, and a lift back to the top. After a crash you try the same feature again.',build};
