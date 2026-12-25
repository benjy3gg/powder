import {DataUtils} from './three.core.js';
const THREE={DataUtils},DG=256,Ncell=DG*DG,clampN=(x,l,h)=>Math.max(l,Math.min(x,h)),workOf=v=>{const t=clampN((v-3.3)/8.2,0,1);return t*t*(3-2*t)};
let terrain;
self.onmessage=({data})=>{
 if(data.boot){terrain=data;self.postMessage({boot:true});return}
 const {dBase,dLo,gx0,gz0,rough,GZ,rfD}=terrain,{id,job,dTick,pool}=data;
 const {snapshot,dOb,dE,dW,axisX,axisZ,travel,cacheE,delta,depthBack,windBack,grade,carry,flux,net}=pool,cand=[];
 const t=performance.now();delta.fill(0);
function advanceSweep(end){
 const {wx,wz,h,W,P,F,gain,threshold,gravity,refresh,off,cx,cz}=job,m=DG-1,f=THREE.DataUtils.toHalfFloat,A=snapshot;
 const limit=Math.min(end,Ncell);
 for(let k=job.at;k<limit;k++){
   const i=k&m,j=Math.floor(k/DG),row=k-i,a=row+((i-1)&m),b=row+((i+1)&m),c=(k-DG)&(Ncell-1),r=(k+DG)&(Ncell-1),h0=dBase[k]+A[k];
   const roof=rfD&&rfD[k]===1,near=Math.abs(((i-cx+DG/2)&m)-DG/2)<48&&Math.abs(((j-cz+DG/2)&m)-DG/2)<48;
   // Cache shelter between sweeps. Direction changes invalidate the whole field.
   if(refresh||((i+3*j+dTick)&(near?1:7))===0){
     let s=-9,o=0;
     for(let q=0;q<5;q++){const O=off[q],n=((j+O[1])&m)*DG+((i+O[0])&m),g=(dBase[n]+A[n]-h0-GZ*O[1]*2)/O[2];if(g>s)s=g;const obs=dOb[n]*(1-q*.17);if(obs>o)o=obs}
     cacheE[k]=roof?.1:clampN((s>0?1-s*3.2:1+Math.min(.5,-s*2.4))*(1-.68*o),.10,1.5)
   }
   const ex=cacheE[k];dE[k]+= (ex-dE[k])*(refresh?1:.8);
   const gx=gx0[k]+(A[b]-A[a])*.25,gz=gz0[k]+(A[r]-A[c])*.25,
     cross=(gx*wz-gz*wx)*(gx*wx+gz*wz)*.8/(1+gx*gx+gz*gz),inv=1/Math.sqrt(1+cross*cross),
     x=(wx-cross*wz)*inv,z=(wz+cross*wx)*inv,slope=gx*x+gz*z,
     slow=1/(1+gain*Math.max(0,slope))+Math.min(.25,gain*.24*Math.max(0,-slope)),v=W*dE[k],p=k*4;
   grade[k]=slope;carry[k]=slow;
   const avail=roof?0:Math.max(0,A[k]-dLo[k]),vt=threshold+2.5*dW[k];
   const moving=v>vt&&avail>.00001;
   // Coarse variations in transport capacity form rideable banks, without adding height.
   const rate=moving?Math.min(avail*.16,(v*v-vt*vt)*v*.0000065)*slow*(1+.24*rough[k]):0;
   flux[k]=Math.min(1,rate*125);
   const w=workOf(v),g=w-dW[k];dW[k]+=g*h*(g>0?.022+.006*v:.004+.05*F*F);
   const adapt=h*flux[k]*(.32-.22*dW[k]);
   if(!axisX[k]&&!axisZ[k]){axisX[k]=x;axisZ[k]=z}
   const flip=axisX[k]*x+axisZ[k]*z<0?-1:1;
   axisX[k]+=(flip*x-axisX[k])*adapt;axisZ[k]+=(flip*z-axisZ[k])*adapt;
   // Signed ripple migration along the remembered ridge axis.
   travel[k]+=h*.016*flux[k]*slow*flip;
   windBack[p+1]=f(x*dE[k]);windBack[p+2]=f(z*dE[k]);windBack[p+3]=f(slow);
   if(roof)continue;
   delta[k]+=h*P;
   if(moving){
     const q=rate*h,nx=x>0?b:a,nz=z>0?r:c;
     if(!rfD||rfD[nx]!==1){const dx=q*Math.abs(x);delta[nx]+=dx;delta[k]-=dx}
     if(!rfD||rfD[nz]!==1){const dz=q*Math.abs(z);delta[nz]+=dz;delta[k]-=dz}
     if(ex>1.12&&cand.length<3000&&avail>.02&&((i*7+j*13+dTick)&3)===0)cand.push(k)
   }
   if(gravity&&avail>0&&h0-Math.min(dBase[a]+A[a],dBase[b]+A[b],dBase[c]+A[c]+2*GZ,dBase[r]+A[r]-2*GZ)>1.32){
     for(let l=0;l<4;l++){
       const n=l===0?a:l===1?b:l===2?c:r;
       if(rfD&&rfD[n]===1)continue;
       const excess=h0-dBase[n]-A[n]+(l===2?-2*GZ:l===3?2*GZ:0)-1.32;
       if(excess>0){const slip=Math.min(excess*.28,avail*.33)*h;delta[n]+=slip;delta[k]-=slip}
     }
   }
 }
 for(let k=Math.max(0,job.at-Ncell);k<end-Ncell;k++){
   const p=k*4,i=k&m,j=k-i,a=j+((i-1)&m),b=j+((i+1)&m),c=(k-DG)&(Ncell-1),r=(k+DG)&(Ncell-1),d=A[k]+delta[k];
   if(d>job.peak)job.peak=d;
   net[k]=rfD&&rfD[k]===1?0:delta[k]-h*P;
   dW[k]=clampN(dW[k]+clampN(-net[k]*3,-.25,.12),0,1);
   depthBack[p]=f(d);depthBack[p+1]=f((A[b]+delta[b]-A[a]-delta[a])*.25);
   depthBack[p+2]=f((A[r]+delta[r]-A[c]-delta[c])*.25);depthBack[p+3]=f(dE[k]);
   windBack[p]=f(dW[k]);const q=p+4*(Ncell+DG);
   windBack[q]=f(axisX[k]);windBack[q+1]=f(axisZ[k]);windBack[q+2]=f(travel[k]);windBack[q+3]=f(flux[k])
 }
 job.at=end
}

 advanceSweep(2*Ncell);
 self.postMessage({id,peak:job.peak,pool,cand,cost:performance.now()-t},Object.values(pool).map(a=>a.buffer))
}
