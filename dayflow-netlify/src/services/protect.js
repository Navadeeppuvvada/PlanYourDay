// The server also applies a random per-account salt.
export async function protect(password,email){
  if(typeof password!=='string'||password.length<12||password.length>256)
    throw new Error("Use a password with 12 to 256 characters.")
  const enc=new TextEncoder()
  const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"])
  const salt=enc.encode("dayflow-v1:"+email.trim().toLowerCase())
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt},key,256)
  return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,"0")).join("")
}
