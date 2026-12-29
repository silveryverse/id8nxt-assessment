const http = require('node:http')
const fs = require('node:fs')
const {clean,dashboard} = require('./metrics')
const data = clean(require('./service-usage.json'))
const assets = new Map([['/','text/html'],['/app.js','text/javascript'],['/style.css','text/css']])
const server = http.createServer((req,res)=>{
  const {pathname,searchParams} = new URL(req.url,'http://localhost')
  if (pathname==='/api/dashboard') {
    const result = dashboard(data,searchParams.get('service'),searchParams.get('end'))
    res.writeHead(result?200:400,{'Content-Type':'application/json'})
    return res.end(JSON.stringify(result || {error:'Invalid service or comparison date'}))
  }
  if (!assets.has(pathname)) return res.writeHead(404).end()
  fs.readFile(__dirname+(pathname==='/'?'/index.html':pathname),(err,body)=>{
    if (err) return res.writeHead(500).end()
    res.writeHead(200,{'Content-Type':assets.get(pathname)+'; charset=utf-8'})
    res.end(body)
  })
})
if (require.main===module) server.listen(3000,'127.0.0.1',()=>console.log('http://127.0.0.1:3000'))
module.exports=server

