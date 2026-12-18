const bytes=s=>new TextEncoder().encode(s)
const hex=data=>Array.from(new Uint8Array(data),b=>b.toString(16).padStart(2,'0')).join('')
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',bytes(s)))
const defaults={bio:'',avatar:'initials',theme:'dark',daily_task_goal:5,daily_focus_goal:120,focus_duration:25,short_break:5,long_break:15}
const integer=(n,max)=>Number.isInteger(n)&&n>0&&n<=max
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}})
function check(ok,message='Invalid request',status=400){
  if(!ok) throw reply({message},status)
}
function field(value,min,max){
  check(typeof value==='string' && value.trim().length>=min && value.trim().length<=max)
  return value.trim()
}
async function derive(secret,salt){
  check(typeof secret==='string' && /^[a-f0-9]{64}$/.test(secret),'Check your password.')
  const k=await crypto.subtle.importKey('raw',bytes(secret),'PBKDF2',false,['deriveBits'])
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:bytes(salt)},k,256))
}
function matches(a,b){
  let diff=a.length^b.length
  for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i)
  return diff===0
}
const cookie=token=>({'Set-Cookie':'__Host-dayflow='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(token?604800:0)})
function streaks(dates,today){
  let currentStreak=0,longestStreak=0,previous=-Infinity
  for(const day of dates){
    const n=Date.parse(day)/86400000
    currentStreak=n===previous+1?currentStreak+1:1
    longestStreak=Math.max(currentStreak,longestStreak)
    previous=n
  }
  if(previous<Date.parse(today)/86400000-1)currentStreak=0
  return {currentStreak,longestStreak}
}
export async function api(req,db,url,ip){
  const all=(sql,...args)=>{
    let i=0
    return db(sql.replace(/\?/g,()=>'$'+(++i)),args)
  }
  const first=async(...args)=>(await all(...args))[0]
  const run=all
  const route=req.method+' '+url.pathname.slice(4)
  if(route==='GET /health'){
    await first('SELECT id FROM users LIMIT 1')
    return reply({server:'Running',database:'Connected'})
  }
  let body={}
  if(req.method!=='GET'){
    check(req.headers.get('Origin')===url.origin && req.headers.get('X-DayFlow')==='1','Request rejected',403)
    check(Number(req.headers.get('content-length')||0)<=65536,'Request too large',413)
    const raw=await req.text()
    check(raw.length<=65536,'Request too large',413)
    try {body=JSON.parse(raw||'{}')}catch{throw reply({message:'Invalid JSON'},400)}
    check(body&&typeof body==='object'&&!Array.isArray(body))
  }
  const now=Date.now()
  const ist=new Date(now+19800000).toISOString()
  const today=ist.slice(0,10)
  const sessionId=await digest(req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-dayflow=([a-f0-9]{64})(?:;|$)/)?.[1]||'')
  async function limit(scope){
    const span=900000
    const key=await digest(scope+':'+Math.floor(now/span))
    const record=await first('INSERT INTO attempts(key,hits,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=attempts.hits+1 RETURNING hits',key,now+span)
    check(record.hits<=20,'Too many attempts. Please try again later.',429)
    if(record.hits===1){
      await run('DELETE FROM attempts WHERE expires<?',now)
      await run('DELETE FROM sessions WHERE expires<?',now)
    }
  }
  if(route==='POST /auth/login'||route==='POST /auth/register'){
    const email=field(body.email,3,254).toLowerCase()
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid email address.')
    await limit(ip||email)
    const signUp=route.endsWith('/register')
    let account
    if(signUp){
      const name=field(body.name,2,100)
      const salt=random()
      account=await first('INSERT INTO users(name,email,salt,verifier) VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id,name,email',name,email,salt,await derive(body.password,salt))
      check(account,'Unable to register this email. Try signing in.',409)
    }else{
      account=await first('SELECT id,name,email,salt,verifier FROM users WHERE email=?',email)
      const actual=await derive(body.password,account?.salt||random())
      check(account&&matches(actual,account.verifier),'Invalid email or password.',401)
    }
    const token=random()
    const {id,name}=account
    await run('INSERT INTO sessions(digest,user_id,expires) VALUES(?,?,?)',await digest(token),id,now+604800000)
    return reply({user:{id,name,email}},signUp?201:200,cookie(token))
  }
  if(route==='POST /auth/logout'){
    await run('DELETE FROM sessions WHERE digest=?',sessionId)
    return reply({message:'Signed out'},200,cookie(''))
  }
  const account=await first('SELECT u.id,u.name,u.email,u.preferences FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.digest=? AND s.expires>?',sessionId,now)
  check(account,'Please sign in.',401)
  const {id:uid,name,email}=account
  if(route==='GET /auth/me')return reply({user:{id:uid,name,email}})
  if(route==='GET /settings')return reply({name,email,...defaults,...JSON.parse(account.preferences)})
  if(route==='PUT /settings'){
    const prefs={bio:field(body.bio,0,250),avatar:field(body.avatar,1,20),theme:body.theme}
    check(['dark','light','forest','paper'].includes(prefs.theme))
    for(const [k,max] of Object.entries({daily_task_goal:100,daily_focus_goal:1440,focus_duration:180,short_break:60,long_break:120})){
      check(integer(body[k],max),'Check your goal and timer settings.')
      prefs[k]=body[k]
    }
    await run('UPDATE users SET name=?,preferences=? WHERE id=?',field(body.name,2,100),JSON.stringify(prefs),uid)
    return reply({message:'Settings saved'})
  }
  if(route==='PUT /settings/password'){
    await limit('password:'+uid)
    const user=await first('SELECT salt,verifier FROM users WHERE id=?',uid)
    check(matches(await derive(body.currentPassword,user.salt),user.verifier),'Incorrect password.')
    check(body.currentPassword!==body.newPassword,'Choose a different password.')
    const salt=random()
    const update=await first('WITH changed AS (UPDATE users SET salt=?, verifier=? WHERE id=? AND salt=? RETURNING id), cleared AS (DELETE FROM sessions WHERE user_id IN (SELECT id FROM changed)) SELECT id FROM changed',salt,await derive(body.newPassword,salt),uid,user.salt)
    check(update,'Please sign in again.',409)
    return reply({message:'Password changed. Please sign in again.'},200,cookie(''))
  }
  if(route==='GET /tasks'||route==='GET /tasks/today'){
    return reply(await all('SELECT * FROM tasks WHERE user_id=? AND (?=0 OR due_date=?) ORDER BY due_date,scheduled_time,id',uid,Number(route.endsWith('today')),today))
  }
  const task=route.match(/^(PUT|DELETE|PATCH) \/tasks\/(\d+)(\/status)?$/)
  if(route==='POST /tasks'||task){
    const id=Number(task?.[2])
    if(task){
      check((task[1]==='PATCH')===Boolean(task[3]))
      check(await first('SELECT id FROM tasks WHERE id=? AND user_id=?',id,uid),'Task not found',404)
    }
    if(task?.[1]==='DELETE')await run('DELETE FROM tasks WHERE id=? AND user_id=?',id,uid)
    else if(task?.[1]==='PATCH'){
      check(['pending','in_progress','completed'].includes(body.status))
      await run('UPDATE tasks SET status=?,completed_at=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?',body.status,body.status==='completed'?new Date(now).toISOString():null,id,uid)
    }else{
      const {priority='medium',due_date:date,scheduled_time:time}=body
      check(['low','medium','high'].includes(priority))
      check(!date||typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date)
      check(!time||typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time))
      const args=[field(body.title,1,200),field(body.description??'',0,10000),field(body.category??'',0,100),priority,date||null,time?.length===5?time+':00':time||null]
      if(!task){
        const result=await first('INSERT INTO tasks(title,description,category,priority,due_date,scheduled_time,user_id) VALUES(?,?,?,?,?,?,?) RETURNING id',...args,uid)
        return reply({taskId:result.id},201)
      }
      await run('UPDATE tasks SET title=?,description=?,category=?,priority=?,due_date=?,scheduled_time=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?',...args,id,uid)
    }
    return reply({message:'Task saved'})
  }
  if(route==='GET /habits'){
    const habits=await all('SELECT id,name,started_on FROM habits WHERE user_id=? ORDER BY id',uid)
    const logs=await all('SELECT habit_id,day FROM habit_logs JOIN habits ON habits.id=habit_id WHERE user_id=? ORDER BY day',uid)
    const dates=new Map(habits.map(h=>[h.id,[]]))
    for(const log of logs)dates.get(log.habit_id)?.push(log.day)
    return reply({today,habits:habits.map(h=>{
      const completedDates=dates.get(h.id)
      return {...h,completedDates,completedToday:completedDates.includes(today),totalCompleted:completedDates.length,...streaks(completedDates,today)}
    })})
  }
  if(route==='POST /habits'){
    const result=await first('INSERT INTO habits(user_id,name,started_on) VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING id',uid,field(body.name,1,100),today)
    check(result,'Habit already exists',409)
    return reply({habitId:result.id},201)
  }
  const habit=route.match(/^(PUT|DELETE) \/habits\/(\d+)(\/today)?$/)
  if(habit){
    const id=Number(habit[2])
    check((habit[1]==='PUT')===Boolean(habit[3]))
    check(await first('SELECT id FROM habits WHERE id=? AND user_id=?',id,uid),'Habit not found',404)
    if(habit[1]==='DELETE')await run('DELETE FROM habits WHERE id=? AND user_id=?',id,uid)
    else{
      check(typeof body.completed==='boolean')
      await run(body.completed?'INSERT INTO habit_logs(habit_id,day) VALUES(?,?) ON CONFLICT DO NOTHING':'DELETE FROM habit_logs WHERE habit_id=? AND day=?',id,today)
    }
    return reply({completed:body.completed})
  }
  if(route==='GET /focus')return reply(await all('SELECT f.id,f.user_id,f.task_id,f.duration_minutes,f.finished_ms::double precision AS finished_ms,t.title AS task_title FROM focus_sessions f LEFT JOIN tasks t ON t.id=f.task_id AND f.user_id=t.user_id WHERE f.user_id=? ORDER BY finished_ms DESC',uid))
  if(route==='POST /focus'){
    const {id,task_id,duration_minutes,finished_ms}=body
    check(typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id)&&integer(duration_minutes,180)&&integer(finished_ms,now+60000))
    await run('INSERT INTO focus_sessions(user_id,id,task_id,duration_minutes,finished_ms) VALUES(?,?,(SELECT id FROM tasks WHERE id=? AND user_id=?),?,?) ON CONFLICT DO NOTHING',uid,id,task_id??null,uid,duration_minutes,finished_ms)
    return reply({message:'Session saved'})
  }
  const deadline="due_date || ' ' || COALESCE(scheduled_time,'23:59:59')"
  if(route==='POST /notifications/sync'){
    const local=ist.slice(0,19).replace('T',' ')
    const upcoming=new Date(now+21600000).toISOString().slice(0,19).replace('T',' ')
    const newNotifications=await all("INSERT INTO notifications(user_id,task_id,title,kind,deadline) SELECT user_id,id,title,CASE WHEN "+deadline+"<=? THEN 'overdue' ELSE 'soon' END,"+deadline+" FROM tasks WHERE user_id=? AND status!='completed' AND "+deadline+"<=? ON CONFLICT DO NOTHING RETURNING id,task_id,title,kind",local,uid,upcoming)
    await run("DELETE FROM notifications WHERE user_id=? AND NOT EXISTS (SELECT 1 FROM tasks WHERE tasks.id=notifications.task_id AND tasks.user_id=notifications.user_id AND status!='completed' AND "+deadline+"=notifications.deadline AND (kind='overdue' OR notifications.deadline>?))",uid,local)
    return reply({newNotifications})
  }
  if(route==='GET /notifications'){
    const notifications=await all('SELECT n.id,n.task_id,t.title,n.kind,n.is_read,substr(n.deadline,1,16) AS deadline FROM notifications n JOIN tasks t ON t.id=n.task_id AND n.user_id=t.user_id WHERE n.user_id=? ORDER BY n.id DESC LIMIT 100',uid)
    return reply({notifications,unread:notifications.filter(n=>!n.is_read).length})
  }
  const read=route.match(/^PATCH \/notifications\/(\d+)\/read$/)
  if(read||route==='PATCH /notifications/read-all'){
    await run('UPDATE notifications SET is_read=1 WHERE user_id=? AND (?=0 OR id=?)',uid,Number(!!read),Number(read?.[1]||0))
    return reply({message:'Read'})
  }
  throw reply({message:'Not found'},404)
}

