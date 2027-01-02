// Sign only final, already-packaged binaries. Keep the private key off Pages.
import {createHash,sign,verify} from 'node:crypto'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const pub=read('native/release.pub')
const secret=process.env.ORDER_RELEASE_KEY
const version=JSON.parse(read('package.json')).version
const [major,minor,patch]=version.split('.').map(Number)
const code=major*10000+minor*100+patch
if(!Number.isInteger(code)||code<1||minor>99||patch>99||code>99999999)throw Error('Invalid release version')
const check=process.argv.includes('--verify')
mkdirSync('updates',{recursive:true})
const sums=[]
for(const [tag,platform,ext] of [[1,'android','apk'],[2,'windows','exe']]){
  const name='Order-of-War-'+version+'.'+ext
  const file=read('downloads/'+name)
  if(!file.length||file.length>64*1024*1024)throw Error('Invalid artifact size')
  const hash=createHash('sha256').update(file).digest()
  sums.push(hash.toString('hex')+'  '+name)
  const header=Buffer.alloc(48)
  header.write('OOW1')
  header.writeUInt32LE(tag,4)
  header.writeUInt32LE(code,8)
  header.writeUInt32LE(file.length,12)
  hash.copy(header,16)
  const path='updates/'+platform+'.oow'
  const feed=check?read(path):Buffer.concat([header,sign('sha256',header,read(secret))])
  if(feed.length!==432||!header.equals(feed.subarray(0,48))||!verify('sha256',header,pub,feed.subarray(48)))throw Error('Invalid release signature for '+name)
  if(!check)write(path,feed)
  console.log('Verified',name,code)
}
const digest=sums.join('\n')+'\n'
if(check){if(read('downloads/SHA256SUMS.txt','utf8')!==digest)throw Error('Checksums differ')}
else write('downloads/SHA256SUMS.txt',digest)
