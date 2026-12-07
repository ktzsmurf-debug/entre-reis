const crypto=require('node:crypto');
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const hash=s=>crypto.createHash('sha256').update(String(s)).digest('hex');
function base32(buf){let bits=0,val=0,s='';for(const b of buf){val=(val<<8)|b;bits+=8;while(bits>=5){s+=alphabet[(val>>>(bits-5))&31];bits-=5}}if(bits)s+=alphabet[(val<<(5-bits))&31];return s}
function decode(s){let val=0,bits=0,out=[];for(const c of s){const n=alphabet.indexOf(c);if(n<0)throw Error('Chave inválida');val=(val<<5)|n;bits+=5;if(bits>=8){out.push((val>>>(bits-8))&255);bits-=8}}return Buffer.from(out)}
function totp(secret,step=Math.floor(Date.now()/30000)){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(step));const h=crypto.createHmac('sha1',decode(secret)).update(b).digest(),o=h.at(-1)&15;return String((h.readUInt32BE(o)&0x7fffffff)%1000000).padStart(6,'0')}
function checkCode(secret,code,last=-1){if(!/^\d{6}$/.test(String(code)))return null;const t=Math.floor(Date.now()/30000);for(const step of [t,t-1,t+1])if(step>last&&crypto.timingSafeEqual(Buffer.from(totp(secret,step)),Buffer.from(String(code))))return step;return null}
const newSecret=()=>base32(crypto.randomBytes(20));
const newRecovery=()=>Array.from({length:8},()=>crypto.randomBytes(8).toString('hex'));
const newCode=()=>crypto.randomBytes(24).toString('hex');
function emailAddress(v){const s=String(v||'').trim().toLowerCase();if(s.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(s)||s.split('@').length!==2)throw Error('E-mail inválido.');return s}
function mailConfigured(){return !!(process.env.RESEND_API_KEY&&process.env.MAIL_FROM)}
async function mail(to,subject,code){if(!mailConfigured())throw Error('Envio de e-mail ainda não configurado no servidor.');const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.MAIL_FROM,to:[to],subject,text:'Entre Reis\n\nCódigo de uso único: '+code+'\n\nNão compartilhe este código. Se você não solicitou esta ação, ignore este e-mail.'}),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Não foi possível enviar o e-mail. Tente novamente mais tarde.');}
module.exports={hash,totp,checkCode,newSecret,newRecovery,newCode,emailAddress,mailConfigured,mail};
