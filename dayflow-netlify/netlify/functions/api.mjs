import {getDatabase} from '@netlify/database'
import {api} from '../../lib/api.mjs'
export const config={path:'/api/*'}
export default async function handler(req,context){
  try{
    const {sql}=getDatabase()
    return await api(req,(query,args)=>sql.unsafe(query,args),new URL(req.url),context.ip)
  }catch(error){
    if(error instanceof Response)return error
    return Response.json({message:'Service temporarily unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})
  }
}
