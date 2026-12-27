// Node 18+  NODE_PATH 指向含 lucide 的依赖目录
const fs=require('node:fs'),path=require('node:path')
const read=s=>fs.readFileSync(path.join(__dirname,'../src',s),'utf8').trim()
const lib=require('lucide')
const symbols=read('icons.txt').split(/\s+/).map(n=>{
 if(!lib[n])throw Error(n)
 return '<symbol id="ico-'+n+'" viewBox="0 0 24 24">'+lib[n].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</symbol>'
}).join('')
const js=['catalog','schema','land','data','shell','home','list','forms','work','reports','actions'].map(s=>read(s+'.js')).join('\n;\n')
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>JY国际物流系统</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101c37">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src data: blob:;style-src 'unsafe-inline';script-src 'unsafe-inline';form-action 'none';base-uri 'none';object-src 'none'">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%232660ff'/%3E%3Cpath d='M3 15L28 5L17 28L13 18L23 9L11 16Z' fill='white'/%3E%3C/svg%3E">
<style>${read('style.css')}</style></head><body>
<!-- Lucide icons. ${read('LUCIDE-LICENSE.txt')}  JsBarcode ${read('JSBARCODE-LICENSE.txt')}  Land geometry: Natural Earth, public domain. -->
<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">${symbols}</svg>
<aside id="side"></aside><div id="workspace"><header id="top"></header><main id="main"></main></div>
<div id="popup"></div><div id="overlay"></div><div id="toast" role="status"></div><div id="paper"></div>
<script>${read('JsBarcode.code128.min.js')}</script>\n<script>'use strict';\n${js}\n</script></body></html>`
new Function(js)
fs.writeFileSync(path.join(__dirname,'../JY国际物流系统.html'),html)
console.log('built',Buffer.byteLength(html))

