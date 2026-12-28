import {buildSync} from 'esbuild';import fs from 'fs'
const r=buildSync({entryPoints:['src/app.js'],bundle:true,minify:true,format:'esm',write:false,target:'es2022',legalComments:'inline'}).outputFiles[0].text
fs.mkdirSync('out',{recursive:true});fs.writeFileSync('out/index.html',fs.readFileSync('src/page.html','utf8').replace('/*APP*/',()=>r.replace(/<\/script/g,'<\\/script')));console.log(fs.statSync('out/index.html').size)
