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
