// The Pages branch serves one immutable JS entry to avoid mixed releases.
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const out=process.argv[2]
if(!out)throw Error('Pass the destination directory for the Pages overlay')
mkdirSync(out,{recursive:true})
const entry=(await build({entryPoints:['app.js'],external:['./assets/three.js'],write:false,bundle:true,minify:true,format:'esm',target:'es2020'})).outputFiles[0].text
function asset(name,ext,content){
 const id=createHash('sha256').update(content).digest('hex').slice(0,12)
 const file=name+'-'+id+'.'+ext
 write(join(out,file),content)
 return './'+file
}
const client=asset('battlefield','js',entry),css=asset('ui','css',read('style.css','utf8'))
let html=read('index.html','utf8').replace(/<script type="importmap"[^>]*>[\s\S]*?<\/script>/,'').replace(/\.\/app\.js\?v=\d+/,client).replace(/\.\/style\.css\?v=\d+/,css)
write(join(out,'index.html'),html)
