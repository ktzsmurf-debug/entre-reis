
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
const svg=(c)=>{
 const h=c.hair,s=c.skin,d=c.shade,back=[
 'M36 67Q24 30 51 21Q81 8 108 27Q128 41 118 74L112 96H41Z',
 'M32 65Q21 32 49 20Q80 9 111 28Q131 48 116 74L108 88H43Z',
 'M32 69Q23 58 28 42Q22 29 39 23Q45 7 63 16Q78 3 94 16Q114 10 119 27Q137 34 124 62L118 90H38Z',
 'M32 74Q20 36 45 25Q83 7 112 32Q129 53 116 78L111 90H37Z',
 'M32 71Q25 32 53 20Q83 5 108 28Q129 43 121 71L114 93H39Z',
 'M29 83Q14 35 45 19Q80 0 113 23Q136 45 124 92L139 132Q115 151 82 137L24 145Q36 112 29 83Z',
 'M28 89Q9 67 22 49Q13 27 36 19Q47 4 66 12Q87 0 106 15Q135 14 137 39Q149 58 130 77L138 123Q114 147 31 135Z',
 'M38 65Q13 39 40 18Q77 3 108 20Q136 35 117 78L113 92H39Z',
 'M34 72Q15 34 48 18Q77 3 112 23Q133 42 118 78L135 132Q113 149 86 140L25 140Q35 109 34 72Z',
 'M32 69Q15 30 47 18Q76 4 103 17Q129 28 125 58Q141 76 129 112L137 135H23L31 108Z'
 ][c.hairStyle];
 const fringe=[
 'M34 65Q24 25 55 20Q84 10 108 28Q126 41 117 66L110 53Q98 33 80 40Q60 52 40 46Z',
 'M33 59Q22 25 52 19Q74 7 96 18Q126 24 120 61L112 49Q96 37 87 24Q67 48 38 43Z',
 'M32 61Q20 46 35 30Q30 15 48 20Q59 5 73 17Q88 6 102 19Q124 13 125 35Q136 52 116 67L112 47Q96 53 88 38Q75 48 65 38Q51 50 42 43Z',
 'M33 67Q21 33 48 23Q74 14 96 21Q122 29 119 61L109 47Q89 37 76 30Q52 47 40 44Z',
 'M31 63Q22 31 51 21L45 12Q68 14 83 19L82 10Q112 16 120 38Q126 50 118 65L111 49Q93 43 82 30Q62 45 40 45Z',
 'M31 74Q16 32 45 19Q69 4 90 17Q124 20 122 64L112 55Q91 50 80 30Q62 54 40 56L39 83Z',
 'M30 65Q15 40 36 27Q40 11 60 19Q73 7 89 17Q111 9 120 31Q140 38 124 65L114 56Q96 47 90 34Q75 53 62 41Q49 56 39 50Z',
 'M33 69Q16 34 45 19Q83 1 115 29Q125 46 119 66L111 46Q94 32 76 25Q62 44 40 47Z',
 'M32 75Q17 29 48 19Q81 6 108 23Q131 40 121 73L111 56Q88 48 72 29Q59 54 41 58Z',
 'M31 72Q16 29 48 18Q81 3 110 23Q134 47 121 73L111 51Q86 45 82 30Q65 52 40 50Z'
 ][c.hairStyle];
 const eyeY=76+c.face,chin=c.face===1?112:116,eye='#30323a';
 const ear=c.gender==='f'?'<circle cx="38" cy="89" r="3" fill="#f4cf79"/><circle cx="122" cy="89" r="3" fill="#f4cf79"/>':'';
 const frames=c.glasses?'<g fill="none" stroke="#30383f" stroke-width="2.8"><rect x="43" y="'+(eyeY-9)+'" width="29" height="19" rx="7"/><rect x="88" y="'+(eyeY-9)+'" width="29" height="19" rx="7"/><path d="M72 '+(eyeY-2)+'Q80 '+(eyeY-6)+' 88 '+(eyeY-2)+'M43 '+(eyeY-2)+'L35 '+(eyeY-6)+'M117 '+(eyeY-2)+'L125 '+(eyeY-6)+'"/></g>':'';
 const beard=c.beard?'<path d="M43 92Q54 110 80 '+chin+'Q107 110 117 92Q112 120 80 124Q47 120 43 92Z" fill="'+h+'" opacity=".85"/><path d="M66 96Q80 90 94 96" stroke="'+h+'" stroke-width="3" fill="none" stroke-linecap="round"/>':'';
 const shirt=c.id==='andre'||c.id==='marcos'?'<path d="M57 123L80 140L103 123L117 160H43Z" fill="#e2e9ee"/><path d="M76 140L84 140L89 160H71Z" fill="#c49c55"/><path d="M58 123L80 140L61 153L46 131M102 123L80 140L99 153L114 131" fill="'+c.shirt+'" stroke="#243344" stroke-width="1.6"/>':'<path d="M58 124Q80 145 102 124L110 133Q80 158 50 133Z" fill="#ffffff" opacity=".18"/><path d="M31 151L36 160M129 151L124 160" stroke="#202b32" opacity=".3" stroke-width="2"/>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+c.bg+'"/><stop offset="1" stop-color="#e7eaf0" stop-opacity=".48"/></linearGradient><linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+s+'"/><stop offset="1" stop-color="'+d+'"/></linearGradient><linearGradient id="shirt" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+c.shirt+'"/><stop offset="1" stop-color="#25323c"/></linearGradient></defs><rect width="160" height="160" rx="9" fill="url(#bg)"/><circle cx="80" cy="70" r="61" fill="#fff" opacity=".13"/><path d="'+back+'" fill="'+h+'" stroke="#25242c" stroke-opacity=".25" stroke-width="1.6"/><path d="M12 160Q14 135 41 127L62 118H98L119 127Q146 135 148 160Z" fill="url(#shirt)" stroke="#26323b" stroke-opacity=".5" stroke-width="2"/><path d="M63 105H97V124Q80 140 63 124Z" fill="url(#skin)"/><ellipse cx="38" cy="78" rx="9" ry="12" fill="'+d+'"/><ellipse cx="122" cy="78" rx="9" ry="12" fill="'+d+'"/><path d="M40 55Q42 34 80 31Q117 34 120 55L117 90Q110 112 80 '+chin+'Q50 112 43 90Z" fill="url(#skin)" stroke="'+d+'" stroke-width="1.5"/><path d="M46 59Q53 45 65 43" stroke="#fff" stroke-opacity=".22" stroke-width="3" fill="none" stroke-linecap="round"/><path d="'+fringe+'" fill="'+h+'"/><path d="M47 31Q67 18 89 23M54 27Q68 20 78 21" stroke="#fff" stroke-opacity=".13" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M48 '+(eyeY-9)+'Q59 '+(eyeY-15)+' 70 '+(eyeY-10)+'M90 '+(eyeY-10)+'Q101 '+(eyeY-15)+' 112 '+(eyeY-9)+'" stroke="'+h+'" stroke-width="3.4" stroke-linecap="round" fill="none"/><g fill="#fff8ef"><ellipse cx="59" cy="'+eyeY+'" rx="10" ry="6.5"/><ellipse cx="101" cy="'+eyeY+'" rx="10" ry="6.5"/></g><g fill="'+eye+'"><circle cx="60" cy="'+eyeY+'" r="4.9"/><circle cx="100" cy="'+eyeY+'" r="4.9"/></g><g fill="#fff"><circle cx="61.6" cy="'+(eyeY-1.6)+'" r="1.5"/><circle cx="101.6" cy="'+(eyeY-1.6)+'" r="1.5"/></g><path d="M80 '+(eyeY-1)+'Q76 86 79 88L84 88" stroke="'+d+'" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="49" cy="91" rx="9" ry="4" fill="#cb7267" opacity=".18"/><ellipse cx="111" cy="91" rx="9" ry="4" fill="#cb7267" opacity=".18"/>'+beard+'<path d="M68 97Q80 105 92 97" fill="none" stroke="'+(c.beard?'#f0c0a0':'#874c42')+'" stroke-width="2.5" stroke-linecap="round"/><path d="M73 100Q80 102 87 100" stroke="#fff" stroke-opacity=".65" stroke-width="1.3" fill="none"/>'+frames+ear+shirt+'<circle cx="127" cy="145" r="8" fill="#91b2c5" stroke="#d4dfe5" stroke-width="1.5"/><path d="M124 148H130L129 145L131 142L128 143L126 140L124 143L122 142L124 145Z" fill="#263f52"/></svg>';
};
for(const c of coaches)c.avatar='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(c));
const defaults={id:'marcos',voice:true,volume:80};
function key(){return 'xess-coach-v1:'+String(window.currentProfile?.nickname||'guest').toLowerCase();}
function prefs(){try{const p=JSON.parse(localStorage.getItem(key())||'{}')||{};return {id:coaches.some(c=>c.id===p.id)?p.id:defaults.id,voice:p.voice!==false,volume:Number.isFinite(p.volume)?Math.max(0,Math.min(100,p.volume)):80};}catch{return {...defaults};}}
function current(){return coaches.find(c=>c.id===prefs().id)||coaches[0];}
function save(p){try{localStorage.setItem(key(),JSON.stringify({...prefs(),...p}));}catch{}window.dispatchEvent(new Event('xesscoachchange'));}
const synth=window.speechSynthesis;
const support=!!synth&&typeof window.SpeechSynthesisUtterance==='function';
const ptVoices=()=>support?synth.getVoices().filter(v=>/^pt(?:[-_]|$)/i.test(v.lang)):[];
const names={m:/daniel|antonio|antônio|ricardo|paulo|felipe|jo[aã]o|duarte|rafael|bruno|thiago|male/i,f:/maria|luciana|francisca|helena|joana|vit[oó]ria|camila|fernanda|beatriz|alice|female/i};
function voiceFor(c){const v=ptVoices(),br=v.filter(x=>/^pt[-_]br$/i.test(x.lang));const pool=br.length?br:v;if(!pool.length)return null;const match=pool.filter(x=>names[c.gender].test(x.name));const local=match.filter(x=>x.localService);const chosen=local.length?local:match.length?match:pool.filter(x=>x.localService).length?pool.filter(x=>x.localService):pool;return chosen[coaches.indexOf(c)%chosen.length];}
const letters={a:'a',b:'bê',c:'cê',d:'dê',e:'ê',f:'efe',g:'gê',h:'agá'},digits=['zero','um','dois','três','quatro','cinco','seis','sete','oito'];
function spoken(text){return String(text).replace(/\b([a-h])([1-8])\b/gi,(_,a,b)=>letters[a.toLowerCase()]+' '+digits[Number(b)]).replace(/\b([NBRQK])(?=[a-h][1-8])/g,(_,p)=>({N:'cavalo ',B:'bispo ',R:'torre ',Q:'dama ',K:'rei '})[p]).replace(/✓/g,'').replace(/\//g,' de ');}
let generation=0,lastUtterance=null;
function status(text){const el=$('coachVoiceStatus');if(el)el.textContent=text;}
function speaking(on){for(const e of document.querySelectorAll('.coach-speaking-indicator'))e.hidden=!on;for(const e of document.querySelectorAll('.coach-portrait'))e.classList.toggle('coach-is-speaking',on);}
function stop(){generation++;lastUtterance=null;if(support)try{synth.cancel();}catch{}speaking(false);}
function speak(text,manual=false){const p=prefs();if(!support||!p.volume||(!manual&&!p.voice)){if(manual)status(!support?'Este navegador não oferece narração.':!p.volume?'Aumente o volume para ouvir.':'');return false;}if(!manual&&document.hidden)return false;
 stop();const token=generation,c=current(),utterance=new SpeechSynthesisUtterance(spoken(text));lastUtterance=utterance;const v=voiceFor(c);if(v)utterance.voice=v;utterance.lang=v?.lang||'pt-BR';utterance.rate=c.rate;utterance.pitch=c.pitch;utterance.volume=p.volume/100;
 utterance.onstart=()=>{if(token===generation){speaking(true);status('Narrando em português…');}};
 utterance.onend=()=>{if(token===generation){speaking(false);lastUtterance=null;status('Voz pronta.');}};
 utterance.onerror=e=>{if(token===generation){speaking(false);lastUtterance=null;if(!['canceled','interrupted'].includes(e.error))status('A voz não pôde ser reproduzida. Tente ouvir novamente ou habilite uma voz em português no dispositivo.');}};
 try{synth.speak(utterance);return true;}catch{status('Não foi possível iniciar a voz.');return false;}}
function updateVoiceStatus(){if(!support)status('Narração não disponível neste navegador. As explicações escritas continuam disponíveis.');else{const v=voiceFor(current());status(v?'Voz do dispositivo: '+v.name:'O navegador ainda não disponibilizou uma voz em português.');}}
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
window.XessCoach={current,paint,message,stop,explain,speak,renderSettings,phrase:()=>current().phrase};
$('coachVoiceEnabled').onchange=e=>{save({voice:e.target.checked});if(!e.target.checked)stop();paint();};$('coachVoiceVolume').oninput=e=>{const volume=Number(e.target.value);save({volume});$('coachVoiceVolumeValue').textContent=volume+'%';if(!volume)stop();};
$('coachPreviewVoice').onclick=()=>speak('Olá! Eu sou '+current().name+'. '+current().phrase+' Na Academia Xess, vamos aprender não só o que jogar, mas por que cada lance faz sentido.',true);
$('coachStopVoice').onclick=stop;$('lessonCoachRepeat').onclick=()=>{if(lastText)speak(lastText,true);};$('lessonCoachMute').onclick=()=>{save({voice:!prefs().voice});if(!prefs().voice)stop();paint();};$('lessonCoachChange').onclick=()=>{stop();openSettings();selectSettingsCategory('coach');renderSettings();};
window.addEventListener('xesscoachchange',paint);$('settingsDialog').addEventListener('close',()=>{stop();paint();});$('learningDialog').addEventListener('close',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});if(support&&synth.addEventListener)synth.addEventListener('voiceschanged',updateVoiceStatus);
renderSettings();paint();
})();
