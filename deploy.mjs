import './build.mjs'
import fs from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const name='pakedu-admissions'
const db='pakedu-live'
function run(...args){
const out=execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...args],{encoding:'utf8',stdio:['inherit','pipe','inherit']})
console.log(out);return out}
run('login')
if(!fs.existsSync('wrangler.json')){
const created=run('d1','create',db)
const id=created.match(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i)?.[0]
if(!id)throw Error('Check database ID in Cloudflare before continuing.')
fs.writeFileSync('wrangler.json',JSON.stringify({name,main:'server.mjs',compatibility_date:'2025-06-01',workers_dev:true,d1_databases:[{binding:'DB',database_name:db,database_id:id}]},null,2))}
const sql=(...a)=>run('d1','execute',db,'--remote','--yes',...a)
sql('--file','schema.sql')
const key=randomBytes(32).toString('hex')
const hash=createHash('sha256').update(key).digest('hex')
sql('--command',"INSERT OR REPLACE INTO invites SELECT 'msabawoon443@gmail.com','"+hash+"',"+(Date.now()+86400000)+" WHERE NOT EXISTS (SELECT 1 FROM credentials WHERE email='msabawoon443@gmail.com')")
const log=run('deploy')
const url=log.match(/https:\/\/pakedu-admissions\.[a-z0-9-]+\.workers\.dev/i)?.[0]
if(!url)throw Error('Check the deployed URL in Cloudflare. Run again to issue a new setup link.')
console.log('Student site:',url,'\nAdmin:',url+'/admin')
console.log('PRIVATE first setup only. Never share this link:',url+'/admin#'+key)
