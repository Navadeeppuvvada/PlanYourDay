import { PGlite } from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {protect} from '../src/services/protect.js'
import {api} from '../lib/api.mjs'
const DB=new PGlite()
await DB.exec(readFileSync('netlify/database/migrations/20261218093000_dayflow.sql','utf8'))
const app={fetch:req=>api(req,async(s,a)=>(await DB.query(s,a)).rows,new URL(req.url),'127.0.0.1').catch(e=>{if(e instanceof Response)return e;throw e})}
const origin='https://example.test'
function client(){
 let cookie=''
 return async(method,path,body,status=200)=>{
   const req=new Request(origin+'/api/'+path,{method,headers:{Origin:origin,'X-DayFlow':'1',Cookie:cookie},body:JSON.stringify(body)})
   const response=await app.fetch(req,{DB})
   const data=await response.json()
   assert.equal(response.status,status,method+' '+path+' '+(data.message||''))
   if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0]
   return data
 }
}
const a=client(),b=client()
await a('GET','health')
await a('GET','tasks',undefined,401)
const details=async email=>({name:'Tester',email,password:await protect('sample-only-password',email)})
const creds=await details('a@example.test')
await a('POST','auth/register',creds,201)
await b('POST','auth/register',await details('b@example.test'),201)
const task={title:'Sample',due_date:'2024-10-01',scheduled_time:'10:00',priority:'high'}
await a('POST','tasks',task,201)
await a('PUT','tasks/1',{...task,title:'Changed'})
assert.equal((await a('GET','tasks'))[0].title,'Changed')
assert.equal((await b('GET','tasks')).length,0)
await b('DELETE','tasks/1',undefined,404)
await a('POST','notifications/sync')
assert.equal((await a('GET','notifications')).unread,1)
await a('PATCH','notifications/read-all')
await a('PATCH','tasks/1/status',{status:'completed'})
await a('POST','habits',{name:'Practice'},201)
await a('PUT','habits/1/today',{completed:true})
assert.equal((await a('GET','habits')).habits[0].currentStreak,1)
await b('PUT','habits/1/today',{completed:false},404)
await a('POST','focus',{id:crypto.randomUUID(),finished_ms:Date.now(),duration_minutes:25,task_id:1})
assert.equal((await b('GET','focus')).length,0)
const prefs=await a('GET','settings')
await a('PUT','settings',{...prefs,theme:'paper'})
assert.equal((await a('GET','settings')).theme,'paper')
await a('POST','auth/logout')
await a('GET','auth/me',undefined,401)
await a('POST','auth/login',creds)
await a('PUT','settings/password',{currentPassword:creds.password,newPassword:await protect('another-test-password',creds.email)})
await a('GET','auth/me',undefined,401)
await DB.close()
console.log('Passed account isolation, tasks, notifications, habits, focus, settings and authentication.')
