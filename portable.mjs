import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { build } from 'esbuild'
const android = process.argv.includes('--android')
const css = read('style.css', 'utf8') + (android ? read('native/android/compat.css','utf8') : '')
const output = await build({
  entryPoints: ['app.js'],
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  target: android ? 'chrome65' : 'es2020',
  banner: android ? {js:read('native/android/compat.js','utf8')} : {},
})
const script = output.outputFiles[0].text.replaceAll('</script', '<\\/script')
const licenses = ['three', 'rajdhani', 'barlow-condensed']
  .map((n) => read('assets/' + n + '-LICENSE.txt', 'utf8'))
  .join('\n')
let html = read('index.html', 'utf8')
  .replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="connect-src wss://order-of-war-3030.onrender.com/rooms data: blob:">')
  .replace(/<nav id="downloads"[\s\S]*?<\/nav>/,'')
  .replace(/<script type="importmap"[^>]*>[\s\S]*?<\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => '<script>' + script + '</script>',
  )
  .replace(/(?:\.\/)?assets\/[a-z-]+\.(webp|svg|woff2|png)(?:\?v=[0-9]+)?/g, (path, ext) => {
    const type = {
      webp: 'image/webp',
      png: "image/png",
      svg: 'image/svg+xml',
      woff2: 'font/woff2',
    }[ext]
    return 'data:' + type + ';base64,' + read(path.split('?')[0]).toString('base64')
  })
  .replace(
    '</body>',
    () =>
      '<template id="licenses"><pre>' +
      licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</pre></template></body>',
  )
write(process.argv[2] || 'Order-of-War-3030.html', html)
