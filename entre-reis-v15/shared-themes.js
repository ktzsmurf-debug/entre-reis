'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(process.env.DATA_DIR||path.join(__dirname,'data'),'shared-themes');
const slots=['move','capture','check','mate','error','start','end'],pieces=[...'KQRBNPkqrbnp'];
const MAX=8*1024*1024;
function file(id){if(!/^[a-z0-9_]{3,24}$/.test(id))throw Error('Jogador inválido.');return path.join(root,id+'.json');}
function get(id){const p=file(id);return fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):null;}
function summary(id){const p=file(id);return fs.existsSync(p);}
function bytes(value,limit){if(typeof value!=='string'||value.length>Math.ceil(limit/3)*4||!(/^[A-Za-z0-9+/]+={0,2}$/.test(value))||value.length%4!==0)throw Error('Arquivo inválido ou muito grande.');const b=Buffer.from(value,'base64');if(!b.length||b.length>limit)throw Error('Arquivo muito grande.');return b;}
function publish(id,d){const out={pieces:{},sounds:{},updated:Date.now()};let total=0;
for(const key of pieces){const value=d.pieces?.[key];if(!value)continue;const b=bytes(value,512*1024);if(b.length<45||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||b.toString('ascii',12,16)!=='IHDR'||b.readUInt32BE(16)!==256||b.readUInt32BE(20)!==256)throw Error('As peças precisam ser PNG de 256 × 256.');total+=b.length;out.pieces[key]=b.toString('base64');}
for(const key of slots){const value=d.sounds?.[key];if(!value)continue;const b=bytes(value.data,5*1024*1024);if(b.length<4||!(b.toString('ascii',0,3)==='ID3'||(b[0]===255&&(b[1]&224)===224)))throw Error('Envie apenas áudio MP3.');total+=b.length;out.sounds[key]={name:String(value.name||key+'.mp3').slice(0,160),data:b.toString('base64')};}
if(total>MAX)throw Error('O conjunto compartilhado deve ter até 8 MB no total.');
if(!total)throw Error('Crie uma peça ou importe um MP3 primeiro.');
fs.mkdirSync(root,{recursive:true});const p=file(id),tmp=p+'.'+crypto.randomBytes(5).toString('hex')+'.tmp';try{fs.writeFileSync(tmp,JSON.stringify(out),{mode:0o600});fs.renameSync(tmp,p);}finally{fs.rmSync(tmp,{force:true});}return {ok:true};}
function remove(id){fs.rmSync(file(id),{force:true});return {ok:true};}
function migrate(old,next){if(old===next)return;const p=file(old);if(!fs.existsSync(p))return;if(next===undefined)remove(old);else fs.renameSync(p,file(next));}
module.exports={get,summary,publish,remove,migrate};