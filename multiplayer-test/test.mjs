import http from 'http';import fs from 'fs';import {start} from './relay.mjs'
import {chromium} from 'playwright'
const html=fs.readFileSync('out/index.html'),s=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end(html)}).listen(0,'127.0.0.1');await new Promise(r=>s.once('listening',r))
const url=`http://127.0.0.1:${s.address().port}/`,relay=start(7447)
const open=async(u=url)=>{const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']}),p=await b.newPage({viewport:{width:390,height:844}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='warning'&&console.log('warn',m.text().slice(0,200)));await p.addInitScript(()=>{window.__test={noStun:1,relays:['ws://127.0.0.1:7447']}});await p.goto(u);return{b,p}}
const wait=(p,ms=16000)=>p.waitForFunction(()=>+(window.__result?.['Packets received']||0)>600,null,{timeout:ms}).then(()=>p.evaluate(()=>window.__result),async()=>'NO: '+await p.textContent('#state'))
await Promise.all([(async()=>{ // invite link
 const A=await open();await A.p.click('#host');await A.p.waitForSelector('#hostbox:not([hidden])',{timeout:15000});const l=await A.p.inputValue('#inv');console.log('link length',l.length)
 const B=await open(l);await B.p.waitForSelector('#guestbox:not([hidden])',{timeout:15000});const c=await B.p.inputValue('#rep');console.log('answer length',c.length)
 await A.p.fill('#ans','abc');await A.p.click('#ok');console.log('bad code:',await A.p.textContent('#state'));await A.p.fill('#ans',c);await A.p.click('#ok')
 const n0=relay.count();console.log('host',await wait(A.p),'guest',await wait(B.p),'relay messages',n0,relay.count());await A.p.screenshot({path:'a.png',fullPage:true})
 await B.b.close();await A.p.waitForTimeout(5000);console.log('after leaving:',await A.p.textContent('#state'));await A.b.close()})(),(async()=>{await Promise.all([['snow1','snow1'],['snow1','wrong']].map(async([pa,pb])=>{const A=await open(),B=await open();for(const[x,w]of[[A,pa],[B,pb]]){await x.p.fill('#room','kitz-'+pa+pb);await x.p.fill('#pw',w);await x.p.click('#join')}
 console.log(pa,pb,await wait(A.p,pa===pb?45000:25000),await wait(B.p,2000),'relay messages',relay.count());await A.b.close();await B.b.close()}))
})()])
process.exit(0)
