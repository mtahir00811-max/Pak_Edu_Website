import fs from 'node:fs'
const assets=Object.fromEntries(fs.readdirSync('ui').map(k=>['/'+k,fs.readFileSync('ui/'+k,'utf8')]))
fs.writeFileSync('server.mjs',fs.readFileSync('worker/index.js','utf8')+'\nconst assets='+JSON.stringify(assets))
