'use strict';
window.SnowReport=(()=>{
 const build='SnowLab V · Diagnostics 1',events=[],files=new Map(),enc=new TextEncoder();
 let active=false,record=null,link='',file=null,t0=performance.now(),wake=null;
 const clean=s=>String(s).replace(/(?:https?:\/\/|blob:)[^\s)]+/g,'[resource]').slice(0,2400);
 function log(kind,e){
  const text=clean(e?.stack||e?.message||e);
  if(events.length<100&&!events.some(x=>x.kind===kind&&x.text===text))events.push({kind,text,ms:Math.round(performance.now()-t0)})
 }
 for(const level of ['warn','error']){
   const print=console[level].bind(console);
   console[level]=(...args)=>{print(...args);try{const msg=args.map(a=>a?.message||String(a)).join(' ');if(level==='error'||/three|shader|gpu|webgl|glsl|wgsl/i.test(msg))log(level,msg)}catch{}}
 }
 window.addEventListener('error',e=>{log('runtime',e.error||e.message||e.target?.tagName);if(!self.__ready&&!active)fallback()},true);
 window.addEventListener('unhandledrejection',e=>{log('rejection',e.reason);if(!self.__ready&&!active)fallback()});
 const table=Uint32Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
 function zip(items){
  const parts=[],dir=[];let offset=0,bytes=0;
  const header=(...fields)=>{const a=[];for(const x of fields){a.push(x&255,(x>>>8)&255)}return new Uint8Array(a)};
  for(const [path,value]of items){
   const data=typeof value==='string'?enc.encode(value):value,name=enc.encode(path),n=data.length;
   let crc=-1;for(const x of data)crc=table[(crc^x)&255]^(crc>>>8);crc=~crc;
   const now=new Date(),date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
   const fields=[20,2048,0,time,date,crc,crc>>>16,n,n>>>16,n,n>>>16,name.length,0];
   const local=header(0x4b50,0x0403,...fields),central=header(0x4b50,0x0201,20,...fields,0,0,0,0,0,offset,offset>>>16);
   parts.push(local,name,data);dir.push(central,name);bytes+=central.length+name.length;offset+=local.length+name.length+n
  }
  return new Blob([...parts,...dir,header(0x4b50,0x0605,0,0,items.size,items.size,bytes,bytes>>>16,offset,offset>>>16,0)],{type:'application/zip'})
 }
 const $=id=>document.getElementById(id);
 function fallback(){const b=$('failureReport');if(b)b.hidden=false}
 function begin(){
   active=true;files.clear();file=null;if(link)URL.revokeObjectURL(link);
   $('failureReport').hidden=true;$('diagBox').hidden=true;
   record={build,started:new Date().toISOString(),status:'running',browser:navigator.userAgent,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,cores:navigator.hardwareConcurrency,webGPU:!!navigator.gpu,secure:isSecureContext,events,captures:[],longTasks:[],changes:[]};
   if(navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{if(active)wake=w;else w.release()}).catch(()=>{});
   return record
 }
 try{new PerformanceObserver(list=>{if(active)for(const e of list.getEntries())if(record.longTasks.length<300)record.longTasks.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask'})}catch{}
 for(const event of ['resize','visibilitychange'])window.addEventListener(event,()=>{if(active)record.changes.push([event,Math.round(performance.now()),innerWidth,innerHeight,document.hidden])});
 async function shot(source,name,metadata){
   try{
    const c=document.createElement('canvas'),s=Math.min(1,1280/Math.max(source.width,source.height));
    c.width=Math.round(source.width*s);c.height=Math.round(source.height*s);
    c.getContext('2d',{alpha:false}).drawImage(source,0,0,c.width,c.height);
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(!b)throw Error('Screenshot unavailable');
    const path='screens/'+name+'.jpg';files.set(path,new Uint8Array(await b.arrayBuffer()));record.captures.push({path,...metadata})
   }catch(e){log('screenshot',e)}
 }
 function finish(summary,success){
   active=false;wake?.release().catch(()=>{});wake=null;
   record.status=success?'complete':'partial';record.finished=new Date().toISOString();
   let compare='No matching earlier run on this device.';
   if(success&&record.benchmark?.scenes.length){
    const scenes=record.benchmark.scenes.map(s=>({name:s.name,fps:1000/s.avg,p95:s.p95}));
    try{
     const key='snowlab-reference-1',signature=JSON.stringify([record.settings,record.viewport,record.dpr,record.graphics.backend,record.track,record.snow,scenes.map(s=>s.name)]);
     const last=JSON.parse(localStorage.getItem(key)||'null');
     if(last?.signature===signature){
       record.previous=last;compare='Change since '+last.when+' (negative FPS means slower)\n'+scenes.map((s,i)=>s.name+'  '+(s.fps-last.scenes[i].fps).toFixed(1)+' fps, p95 '+(s.p95-last.scenes[i].p95).toFixed(2)+' ms').join('\n')
     }
     localStorage.setItem(key,JSON.stringify({signature,when:record.started,scenes}))
    }catch{compare='Local comparison unavailable.'}
   }
   files.set('summary.txt',[build,record.status,record.started,summary,compare,'Frame and script times are milliseconds. Pass ms uses repeated draws and queue completion. nativeMs is timestamp-query time when available. Hardware and queue measurements are separate.','Logged events: '+events.length,...events.map(e=>e.kind+' '+e.text)].join('\n\n'));
   files.set('diagnostics.json',JSON.stringify(record,null,2));
   const blob=zip(files),filename='SnowLab-'+record.started.replace(/[:.]/g,'-')+'.zip';
   file=new File([blob],filename,{type:blob.type});link=URL.createObjectURL(file);
   const a=$('saveDiag');a.href=link;a.download=filename;
   $('shareDiag').hidden=!navigator.canShare?.({files:[file]});
   $('diagTitle').textContent=success?'Phone test complete':'Partial report ready';
   $('diagInfo').textContent=(file.size/1048576).toFixed(2)+' MB · '+record.captures.length+(record.captures.length===1?' screenshot · ':' screenshots · ')+events.length+' logged events';
   $('diagBox').hidden=false
 }
 async function partial(){
   if(active)return;
   const data=begin();data.reason=$('msg')?.textContent||'3D unavailable or 2D mode selected';
   const canvas=document.querySelector('body > div > canvas:not(#map)');
   if(canvas&&canvas.parentElement.querySelector('b')?.textContent.includes('TERRAIN PROBE'))await shot(canvas,'terrain-probe',{mode:'2D'});
   finish('The 3D test did not run. '+data.reason,false)
 }
 $('failureReport').onclick=partial;
 $('hideDiag').onclick=()=>{$('diagBox').hidden=true;if(!self.__snow)fallback()};
 $('shareDiag').onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')$('diagInfo').textContent='Use Download ZIP instead.'}};
 setTimeout(()=>{if(!self.__ready&&!active)fallback()},18000);
 return {log,begin,finish,shot,fallback,get active(){return active},get record(){return record},show(){if(file)$('diagBox').hidden=false}}
})();
