const fs = require('node:fs');
const path = require('node:path');
const db = require('./config/db');

async function start() {
  if (process.env.NODE_ENV !== 'production' || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
    throw new Error('Production settings missing');
  const statements = fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8').split(';').map(s=>s.trim()).filter(Boolean);
  for(let attempt=1; ; attempt++) {
    try {
      for(const sql of statements) await db.query(sql);
      for(const table of ['tasks','habits','focus_sessions','notifications','user_settings'])
        await db.query('SELECT user_id FROM ?? LIMIT 0',[table]);
      break;
    } catch(error) {
      console.error('Database setup attempt',attempt,error.code);
      if(attempt>=12) throw error;
      await new Promise(resolve=>setTimeout(resolve,3000));
    }
  }
  process.env.OWNERSHIP_ROUTES_READY='true';
  require('./server');
}
start().catch(error=>{ console.error('Startup failed',error.code || 'Check configuration'); process.exit(1); });
