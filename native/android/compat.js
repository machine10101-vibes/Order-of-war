// Android 9 ships with a WebView older than flatMap, at and replaceChildren.
if (!Array.prototype.flatMap) {
  Object.defineProperty(Array.prototype, 'flatMap', {
    configurable: true, writable: true,
    value: function (f, that) {
      return this.reduce((result,item,i,a) => {
        const value = f.call(that,item,i,a)
        if (Array.isArray(value)) value.forEach(v=>result.push(v))
        else result.push(value)
        return result
      }, [])
    }
  })
}
if (!String.prototype.at) {
  Object.defineProperty(String.prototype, 'at', {
    configurable: true, writable: true,
    value: function (n) {
      n = Math.trunc(n) || 0
      return this[n<0?this.length+n:n]
    }
  })
}
if (!Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren = function (...children) {
    this.textContent=''
    this.append(...children)
  }
}
