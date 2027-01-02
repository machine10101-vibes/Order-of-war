import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root = new URL('../',import.meta.url)
const read = path => readFileSync(new URL(path,root),'utf8')
const version = JSON.parse(read('package.json')).version
const [major,minor,patch] = version.split('.').map(Number)
test('signed platform feeds match the downloads and public checksums',()=>{
  execFileSync(process.execPath,['native/release.mjs','--verify'],{cwd:fileURLToPath(root)})
})
test('menu and Android release agree with the embedded updater version',()=>{
  const android=read('native/android/AndroidManifest.xml')
  assert.ok(android.includes('android:versionName="'+version+'"'))
  assert.ok(android.includes('android:versionCode="'+(major*10000+minor*100+patch)+'"'))
  for(const ext of ['apk','exe'])assert.ok(read('index.html').includes('downloads/Order-of-War-'+version+'.'+ext))
  assert.ok(android.includes('android:icon="@mipmap/commander"'))
  assert.ok(android.includes('android:roundIcon="@mipmap/commander"'))
})
test('online editions carry the room endpoint and permit WebSocket play',()=>{
  const windows=readFileSync(new URL('../downloads/Order-of-War-'+version+'.exe',import.meta.url))
  const page=read('index.html')
  assert.ok(page.includes('v'+version))
  assert.ok(!page.includes('Offline APK')&&!page.includes('Offline EXE'))
  assert.ok(read('native/android/Main.java').includes('setBlockNetworkLoads(false)'))
  assert.ok(read('native/android/AndroidManifest.xml').includes('android:usesCleartextTraffic="false"'))
  assert.ok(read('server.mjs').includes('https://appassets.androidplatform.net'))
  assert.ok(read('server.mjs').includes("origin==='null'"))
  const address='wss://order-of-war-3030.onrender.com/rooms'
  assert.ok(read('portable.mjs').includes('connect-src '+address))
  assert.equal(windows.subarray(0,2).toString(),'MZ')
  for(const marker of [address,'queueGame','inviteCode','onlinePilots','v'+version]){
    assert.ok(windows.includes(marker),marker)
  }
})
