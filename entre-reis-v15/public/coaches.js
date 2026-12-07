
(function(){
'use strict';
const coaches=[
{id:'marcos',name:'Marcos',gender:'m',style:'Calmo e estratégico',rate:.91,pitch:.86,skin:'#bd805d',shade:'#94583d',hair:'#302923',shirt:'#315775',bg:'#8eacbe',hairStyle:0,glasses:true,beard:true,face:0,phrase:'Observe o plano.'},
{id:'daniel',name:'Daniel',gender:'m',style:'Direto e tático',rate:1.02,pitch:1.02,skin:'#e8b58e',shade:'#c58a66',hair:'#593729',shirt:'#754e3f',bg:'#d2b49d',hairStyle:1,face:1,phrase:'Vamos calcular.'},
{id:'hugo',name:'Hugo',gender:'m',style:'Paciente e didático',rate:.89,pitch:.79,skin:'#8d543e',shade:'#653d30',hair:'#22232a',shirt:'#3a665b',bg:'#a6c7b6',hairStyle:2,beard:true,face:2,phrase:'Um passo de cada vez.'},
{id:'andre',name:'André',gender:'m',style:'Analítico e preciso',rate:.96,pitch:.92,skin:'#e3b194',shade:'#b97e66',hair:'#55585e',shirt:'#47516c',bg:'#b2b9d6',hairStyle:3,glasses:true,beard:true,face:1,phrase:'Repare nos detalhes.'},
{id:'caio',name:'Caio',gender:'m',style:'Enérgico e motivador',rate:1.06,pitch:1.09,skin:'#c3926e',shade:'#9b664a',hair:'#262e35',shirt:'#8b573a',bg:'#d8be88',hairStyle:4,face:0,phrase:'Vamos nessa!'},
{id:'alice',name:'Alice',gender:'f',style:'Clara e acolhedora',rate:.94,pitch:1.1,skin:'#f0c4a5',shade:'#c88e70',hair:'#a35e3b',shirt:'#68577e',bg:'#d1bcd9',hairStyle:5,face:0,phrase:'Vamos entender a ideia.'},
{id:'beatriz',name:'Beatriz',gender:'f',style:'Objetiva e tática',rate:1.04,pitch:1.02,skin:'#a36c50',shade:'#7c4838',hair:'#27212e',shirt:'#36706d',bg:'#9fc9bd',hairStyle:6,glasses:true,face:2,phrase:'Procure as ameaças.'},
{id:'laura',name:'Laura',gender:'f',style:'Tranquila e detalhista',rate:.88,pitch:1.17,skin:'#e1ad8c',shade:'#b47d60',hair:'#5d3b31',shirt:'#4d648d',bg:'#b4c5df',hairStyle:7,face:1,phrase:'Veja com calma.'},
{id:'yasmin',name:'Yasmin',gender:'f',style:'Criativa e estratégica',rate:.98,pitch:.98,skin:'#bd825f',shade:'#95583f',hair:'#322331',shirt:'#916149',bg:'#dbc4aa',hairStyle:8,face:0,phrase:'Pense na posição.'},
{id:'isabela',name:'Isabela',gender:'f',style:'Animada e encorajadora',rate:1.07,pitch:1.2,skin:'#e6b69d',shade:'#be856d',hair:'#d2a557',shirt:'#6c5487',bg:'#d6bedc',hairStyle:9,face:1,phrase:'Vamos evoluir juntos!'}
];
for(const c of coaches)c.avatar='/coaches/'+c.id+'.png';
const defaults={id:'marcos',voice:true,volume:80};
function key(){return 'xess-coach-v1:'+String(window.currentProfile?.nickname||'guest').toLowerCase();}
function prefs(){try{const p=JSON.parse(localStorage.getItem(key())||'{}')||{};return {id:coaches.some(c=>c.id===p.id)?p.id:defaults.id,voice:p.voice!==false,volume:Number.isFinite(p.volume)?Math.max(0,Math.min(100,p.volume)):80};}catch{return {...defaults};}}
function current(){return coaches.find(c=>c.id===prefs().id)||coaches[0];}
function save(p){try{localStorage.setItem(key(),JSON.stringify({...prefs(),...p}));}catch{}window.dispatchEvent(new Event('xesscoachchange'));}
const letters={a:'a',b:'bê',c:'cê',d:'dê',e:'ê',f:'efe',g:'gê',h:'agá'},digits=['zero','um','dois','três','quatro','cinco','seis','sete','oito'];
function spoken(text){return String(text).replace(/\b([a-h])([1-8])\b/gi,(_,a,b)=>letters[a.toLowerCase()]+' '+digits[Number(b)]).replace(/\b([NBRQK])(?=[a-h][1-8])/g,(_,p)=>({N:'cavalo ',B:'bispo ',R:'torre ',Q:'dama ',K:'rei '})[p]).replace(/✓/g,'').replace(/\//g,' de ');}
let generation=0,activeAudio=null,activeUrl=null,activeRequest=null,voiceReady=null,audioContext=null,activeSource=null,activeGain=null,prepared=null;const voiceCache=new Map();
function status(text){for(const id of ['coachVoiceStatus','lessonVoiceStatus']){const el=$(id);if(el)el.textContent=text;}}
function speaking(on){for(const e of document.querySelectorAll('.coach-speaking-indicator'))e.hidden=!on;for(const e of document.querySelectorAll('.coach-portrait'))e.classList.toggle('coach-is-speaking',on);}
function stop(){generation++;if(activeSource){try{activeSource.stop();}catch{}activeSource=null;}if(activeGain){try{activeGain.disconnect();}catch{}activeGain=null;}if(activeRequest){activeRequest.abort();activeRequest=null;}if(activeAudio){activeAudio.pause();activeAudio.removeAttribute('src');activeAudio=null;}if(activeUrl){URL.revokeObjectURL(activeUrl);activeUrl=null;}speaking(false);}
function unlockAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audioContext)audioContext=new AC();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});}catch{}}
document.addEventListener('pointerdown',unlockAudio,{capture:true,passive:true});document.addEventListener('keydown',unlockAudio,{capture:true});
function playPreview(){const p=prefs();if(!p.volume){status('Aumente o volume para ouvir.');return;}stop();unlockAudio();const serial=generation,coach=current(),audio=activeAudio=new Audio('/coach-previews/'+coach.id+'.wav?v=studio-3');audio.volume=p.volume/100;status('Carregando a voz de '+coach.name+'…');audio.onplaying=()=>{if(serial===generation){speaking(true);status(coach.name+' está narrando…');}};audio.onended=()=>{if(serial===generation){stop();status('Voz neural pronta.');}};audio.onerror=()=>{if(serial===generation){stop();status('Prévia neural indisponível.');}};audio.play().catch(e=>{if(serial===generation){stop();status('Não foi possível tocar a prévia: '+e.message);}});}
function voiceKey(coach,text){return coach.id+'\n'+spoken(text).slice(0,800);}
function cancelPrepared(){if(prepared){prepared.controller.abort();prepared=null;}}
async function requestVoice(coach,text,controller,prefetch=false){const key=voiceKey(coach,text);if(voiceCache.has(key))return voiceCache.get(key);const response=await fetch('/api/coach-voice',{method:'POST',headers:{'Content-Type':'application/json','X-Account-Token':accountToken},signal:controller.signal,body:JSON.stringify({coach:coach.id,text:spoken(text).slice(0,800),prefetch})});if(!response.ok){let info={};try{info=await response.json();}catch{}throw Error(info.error||'Voz neural indisponível.');}const blob=await response.blob();if(!blob.type.includes('audio'))throw Error('Áudio inválido.');voiceCache.set(key,blob);while(voiceCache.size>12)voiceCache.delete(voiceCache.keys().next().value);return blob;}
function prepare(text){if(!text||!prefs().voice||!prefs().volume||document.hidden)return;const coach=current(),key=voiceKey(coach,text);if(voiceCache.has(key)||prepared?.key===key)return;cancelPrepared();const controller=new AbortController(),job={key,controller};job.promise=requestVoice(coach,text,controller,true).catch(()=>null);prepared=job;}
async function speak(text,manual=false){const p=prefs();if(!p.volume||(!manual&&!p.voice)||(!manual&&document.hidden))return false;stop();unlockAudio();const serial=generation,coach=current(),key=voiceKey(coach,text),job=prepared?.key===key?prepared:null;if(job)prepared=null;else cancelPrepared();const controller=job?.controller||new AbortController();activeRequest=controller;status('Carregando a fala de '+coach.name+'…');
try{let blob=voiceCache.get(key);if(!blob&&job)blob=await job.promise;if(!blob){if(controller.signal.aborted||serial!==generation)return false;blob=await requestVoice(coach,text,controller);}if(serial!==generation)return false;
if(audioContext?.state==='running'){const buffer=await audioContext.decodeAudioData(await blob.arrayBuffer());if(serial!==generation)return false;activeRequest=null;const source=activeSource=audioContext.createBufferSource(),gain=activeGain=audioContext.createGain();gain.gain.value=prefs().volume/100;source.buffer=buffer;source.connect(gain);gain.connect(audioContext.destination);source.onended=()=>{if(serial===generation){activeSource=null;activeGain=null;gain.disconnect();speaking(false);status('Voz neural pronta.');}};source.start();speaking(true);status(coach.name+' está narrando…');return true;}
activeRequest=null;const url=activeUrl=URL.createObjectURL(blob),audio=activeAudio=new Audio(url);audio.volume=prefs().volume/100;audio.onplaying=()=>{if(serial===generation){speaking(true);status(coach.name+' está narrando…');}};audio.onended=()=>{if(serial===generation){stop();status('Voz neural pronta.');}};audio.onerror=()=>{if(serial===generation){stop();status('Não foi possível reproduzir a voz.');}};await audio.play();return true;}catch(e){if(serial!==generation||e.name==='AbortError')return false;stop();status(e.name==='NotAllowedError'?'Clique em Repetir fala para autorizar o áudio.':e.message);return false;}}
async function updateVoiceStatus(){try{const res=await fetch('/api/coach-voice-status',{headers:{'X-Account-Token':accountToken}}),data=await res.json();voiceReady=res.ok&&data.available;status(voiceReady?'Voz neural tratada · português do Brasil':'Voz neural ainda indisponível. As explicações continuam em texto.');}catch{status('Não foi possível verificar a voz neural.');}}
function renderSettings(){
 const p=prefs(),c=current(),grid=$('coachGrid');grid.replaceChildren();
 for(const item of coaches){const b=document.createElement('button');b.type='button';b.className='coach-card bot-picker-card';b.dataset.roleTooltip=item.name+' · '+item.style;b.setAttribute('aria-label',item.name+', '+item.style);b.setAttribute('aria-pressed',String(item.id===c.id));const img=document.createElement('img');img.src=item.avatar;img.alt='';img.draggable=false;const label=document.createElement('span');label.className='coach-card-name';label.textContent=item.name;b.append(img,label);b.onclick=()=>{stop();save({id:item.id});renderSettings();};grid.append(b);}
 $('coachSelectedAvatar').src=c.avatar;$('coachSelectedName').textContent=c.name;$('coachSelectedStyle').textContent=c.style;$('coachVoiceEnabled').checked=p.voice;$('coachVoiceVolume').value=p.volume;$('coachVoiceVolumeValue').textContent=p.volume+'%';updateVoiceStatus();
}
function paint(){const c=current(),p=prefs();if($('lessonCoachAvatar').getAttribute('src')!==c.avatar)$('lessonCoachAvatar').src=c.avatar;$('lessonCoachName').textContent=c.name;$('lessonCoachStyle').textContent=c.style;$('lessonCoachMute').setAttribute('aria-pressed',String(!p.voice));$('lessonCoachMute').textContent=p.voice?'Silenciar':'Ativar voz';}
let lastText='';
function message(text,auto=true){paint();lastText=text;$('lessonCoachSpeech').textContent=text;if(auto&&!$('settingsDialog').open)speak(text);}
function explain(g,k,note){const m=C.legal(g).find(x=>C.key(x)===k);if(!m)return note;const piece=({p:'peão',n:'cavalo',b:'bispo',r:'torre',q:'dama',k:'rei'})[g.b[m[0]].toLowerCase()],from=C.sq(m[0]),to=C.sq(m[1]),who=g.t===1?'As brancas':'As pretas';let line;
 if(m[3]==='castle')line=who+' fazem o roque '+(m[1]>m[0]?'pequeno.':'grande.');
 else if(m[3]==='ep')line=who+' capturam en passant em '+to+'.';
 else if(m[2])line=who+' promovem o peão em '+to+' a '+({q:'dama',r:'torre',b:'bispo',n:'cavalo'})[m[2]]+'.';
 else if(g.b[m[1]]!=='.')line=who+' capturam em '+to+' com '+(['dama','torre'].includes(piece)?'a ':'o ')+piece+' de '+from+'.';
 else line=who+' jogam '+(['dama','torre'].includes(piece)?'a ':'o ')+piece+' de '+from+' para '+to+'.';
 const n=C.apply(g,m);if(!C.legal(n).length&&C.checked(n))line+=' É xeque-mate.';
 return line+' '+note;}
window.XessCoach={current,paint,message,stop,explain,speak,renderSettings,phrase:()=>current().phrase,busy:()=>!!(activeRequest||activeAudio||activeSource),loading:()=>!!activeRequest,prepare,cancelPrepared,enabled:()=>prefs().voice&&prefs().volume>0};
$('coachVoiceEnabled').onchange=e=>{save({voice:e.target.checked});if(!e.target.checked)stop();paint();};$('coachVoiceVolume').oninput=e=>{const volume=Number(e.target.value);save({volume});$('coachVoiceVolumeValue').textContent=volume+'%';if(activeAudio)activeAudio.volume=volume/100;if(activeGain)activeGain.gain.value=volume/100;if(!volume)stop();};
$('coachPreviewVoice').onclick=playPreview;
$('coachStopVoice').onclick=stop;$('lessonCoachRepeat').onclick=()=>{if(lastText)speak(lastText,true);};$('lessonCoachMute').onclick=()=>{save({voice:!prefs().voice});if(!prefs().voice)stop();paint();};$('lessonCoachChange').onclick=()=>{stop();openSettings();selectSettingsCategory('coach');renderSettings();};
window.addEventListener('xesscoachchange',paint);$('settingsDialog').addEventListener('close',()=>{stop();paint();});$('learningDialog').addEventListener('close',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();cancelPrepared();}});
renderSettings();paint();
})();
