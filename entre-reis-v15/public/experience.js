/* Presentation layer: focus, local preferences and short original sounds. */
let moveSnapshot=null, focusActive=false, requestedFullscreen=false, audioContext=null;
let soundEnabled=localStorage.getItem('er-sound')!=='off';
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let dropOrigin=null;
function getMoveMotion(s){
 const previous=moveSnapshot;moveSnapshot={code:s.code,round:s.round,count:s.moves.length,board:s.board.slice()};
 if(!previous||previous.code!==s.code||previous.round!==s.round||s.moves.length!==previous.count+1||!s.last)return null;
 const from=s.last.slice(0,2),to=s.last.slice(2,4),notation=s.moves.at(-1)||'';
 const origin=dropOrigin?.from===from&&dropOrigin?.to===to&&Date.now()-dropOrigin.time<5000?dropOrigin:null;dropOrigin=null;
 const rook=notation.startsWith('O-O')?{from:(notation.startsWith('O-O-O')?'a':'h')+from[1],to:(notation.startsWith('O-O-O')?'d':'f')+from[1]}:null;
 const idx=sq=>(8-Number(sq[1]))*8+'abcdefgh'.indexOf(sq[0]);const victimSquare=previous.board[idx(to)]!=='.'?to:to[0]+from[1];const victim=notation.includes('x')?previous.board[idx(victimSquare)]:null;
 return {from,to,origin,rook,victim,victimSquare,capture:notation.includes('x'),check:notation.includes('+')||notation.includes('#'),done:s.status.done};
}
function animatePiece(image,motion,color){
 if(reducedMotion.matches||localStorage.getItem('er-reduce-effects')==='on'||!image.animate||localStorage.getItem('er-animation')==='off')return;
 const rect=image.getBoundingClientRect(),cell=image.parentElement,box=cell.getBoundingClientRect(),sign=color===1?1:-1;
 const dx=motion.origin?motion.origin.x-(rect.left+rect.width/2):(motion.from.charCodeAt(0)-motion.to.charCodeAt(0))*sign*box.width;
 const dy=motion.origin?motion.origin.y-(rect.top+rect.height/2):(Number(motion.to[1])-Number(motion.from[1]))*sign*box.height;
 const setting=Number(localStorage.getItem('er-speed'))||220;const duration=motion.origin?Math.min(100,Math.round(setting*.38)):Math.round(setting*.65);
 const keyframes=[{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}];
 cell.style.zIndex='6';const animation=image.animate(keyframes,{duration,easing:'cubic-bezier(.22,.72,.24,1)'});
 animation.onfinish=animation.oncancel=()=>{cell.style.zIndex='';};
}
let audioResume=null,soundFallbacks=new Map();
function soundWav(type){const rate=22050,n=Math.round(rate*.22),buffer=new ArrayBuffer(44+n*2),v=new DataView(buffer);const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);const taps=type==='capture'?[[0,285,.75],[.027,190,.55]]:type==='error'?[[0,160,.4],[.06,112,.32]]:[[0,type==='check'?495:350,.85]];for(let i=0;i<n;i++){const t=i/rate;let x=0;for(const [at,f,vol] of taps){const d=t-at;if(d<0)continue;const e=Math.exp(-d*47),attack=Math.min(1,d*1000);x+=vol*attack*(Math.sin(2*Math.PI*f*d)*e*.65+Math.sin(2*Math.PI*f*2.08*d)*Math.exp(-d*85)*.18+(Math.random()*2-1)*Math.exp(-d*110)*.19);}v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,x))*29000),true);}return URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));}
function fallbackSound(type){try{if(!soundFallbacks.has(type)){const a=new Audio(soundWav(type));a.preload='auto';soundFallbacks.set(type,a);}const a=soundFallbacks.get(type);a.currentTime=0;a.volume=.75;a.play().catch(()=>{});}catch{}}
function unlockSound(test=false){if(!soundEnabled)return Promise.resolve(false);try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC){if(test===true)fallbackSound('move');return Promise.resolve(false);}audioContext ||= new AC();if(audioContext.state!=='running'&&!audioResume){audioResume=audioContext.resume().then(()=>audioContext.state==='running').catch(()=>false).finally(()=>{audioResume=null;});}const ready=audioContext.state==='running'?Promise.resolve(true):audioResume||Promise.resolve(false);if(test===true)ready.then(ok=>ok?woodTap(350,audioContext.currentTime+.006,.32):fallbackSound('move'));return ready;}catch{if(test===true)fallbackSound('move');return Promise.resolve(false);}}
for(const event of ['pointerdown','mousedown','click','keydown','touchend'])document.addEventListener(event,()=>unlockSound(),{capture:true,passive:true});
let woodNoise=null;
function woodTap(freq,at,volume,duration=.075){const ac=audioContext;if(!woodNoise||woodNoise.sampleRate!==ac.sampleRate){woodNoise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.12),ac.sampleRate);const d=woodNoise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}const noise=ac.createBufferSource(),band=ac.createBiquadFilter(),ng=ac.createGain();noise.buffer=woodNoise;band.type='bandpass';band.frequency.value=freq*3.7;band.Q.value=.65;ng.gain.setValueAtTime(volume*.55,at);ng.gain.exponentialRampToValueAtTime(.0001,at+.026);noise.connect(band).connect(ng).connect(ac.destination);noise.start(at);noise.stop(at+.035);for(const [ratio,amp,decay] of [[1,.8,duration],[2.1,.24,.035]]){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(freq*ratio,at);o.frequency.exponentialRampToValueAtTime(freq*ratio*.82,at+decay);g.gain.setValueAtTime(volume*amp,at);g.gain.exponentialRampToValueAtTime(.0001,at+decay);o.connect(g).connect(ac.destination);o.start(at);o.stop(at+decay+.01);}}
function playSound(type){if(!soundEnabled)return;const emit=()=>{if(!soundEnabled)return;try{if(audioContext?.state!=='running'){fallbackSound(type);return;}const t=audioContext.currentTime+.006;if(type==='capture'){woodTap(285,t,.33,.065);woodTap(190,t+.022,.22,.075);}else if(type==='error'){woodTap(155,t,.14,.06);woodTap(115,t+.055,.09,.065);}else if(type==='check'){woodTap(495,t,.24,.07);}else woodTap(350,t,.34,.075);}catch{fallbackSound(type);}};if(audioContext?.state==='running')emit();else Promise.race([unlockSound(),new Promise(r=>setTimeout(r,180))]).then(emit);}
function playMoveSound(m){playSound(m.capture?'capture':m.check?'check':'move');}
function playErrorSound(){playSound('error');}
function updateExperience(s,motion){$('focusStatus').textContent=!s.ready?'Esperando seu amigo…':s.status.text+(s.turn===s.color&&!s.status.done?' · Sua vez':'');if(motion){playMoveSound(motion);if(motion.capture&&motion.victim&&motion.victim!=='.'&&typeof animateCapture==='function')animateCapture($('board'),motion.victimSquare,motion.victim,motion.origin?80:Number(localStorage.getItem('er-speed'))||220);}}
function soundLabel(){for(const b of [$('soundToggle'),...document.querySelectorAll('.practice-sound')]){b.textContent=soundEnabled?'♪ Som ligado':'♪ Som desligado';b.setAttribute('aria-pressed',String(soundEnabled));}if($('settingsSound'))$('settingsSound').checked=soundEnabled;}soundLabel();$('soundToggle').onclick=()=>{soundEnabled=!soundEnabled;localStorage.setItem('er-sound',soundEnabled?'on':'off');soundLabel();if(soundEnabled){unlockSound(true);}};
function setFocus(enabled){focusActive=enabled;document.body.classList.toggle('focus-mode',enabled);$('focusToggle').setAttribute('aria-pressed',String(enabled));$('focusExit').hidden=!enabled;}
async function enterFocus(){if(!state||focusActive)return;setFocus(true);requestedFullscreen=false;try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement){await document.documentElement.requestFullscreen();requestedFullscreen=true;}}catch{/* CSS mode works without fullscreen permissions. */}}
function exitFocus(){setFocus(false);if(requestedFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});requestedFullscreen=false;}
$('focusToggle').onclick=()=>focusActive?exitFocus():enterFocus();$('focusExit').onclick=exitFocus;
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&requestedFullscreen){requestedFullscreen=false;setFocus(false);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&focusActive&&!document.querySelector('dialog[open]'))exitFocus();});

// Pointer events support mouse, pen and touch. A tap keeps the original click workflow.
let drag=null,suppressClickUntil=0,pendingDropVisual=null;
const dragBoard=$('board');
// Update selection markers in place: rebuilding the board during pointer
// pickup can discard the selected cell or leave the old destinations visible.
function paintDragTargets(board,source,moves){const targets=new Set(moves.filter(m=>m.slice(0,2)===source).map(m=>m.slice(2,4)));for(const cell of board.querySelectorAll('[data-square]')){cell.classList.toggle('selected',!!source&&cell.dataset.square===source);cell.classList.toggle('target',targets.has(cell.dataset.square));}}
function startDragSway(ghost){if(!reducedMotion.matches&&localStorage.getItem('er-animation')!=='off'&&localStorage.getItem('er-reduce-effects')!=='on')ghost.classList.add('drag-sway');}
function stopDragSway(ghost){ghost?.classList.remove('drag-sway');}
function onlineDragTargets(from){paintDragTargets(dragBoard,from,state?.turn===state?.color?state.legal:[]);}

function clearDragHighlights(){dragBoard.querySelectorAll('.drag-hover').forEach(x=>x.classList.remove('drag-hover'));}
function cleanupDragVisual(d,{removeGhost=true,reveal=true}={}){if(!d)return;stopDragSway(d.ghost);clearDragHighlights();if(reveal)d.cell?.classList.remove('drag-source');if(removeGhost)d.ghost?.remove();if(dragBoard.hasPointerCapture?.(d.id))dragBoard.releasePointerCapture(d.id);}
function clearPendingDrop(){if(!pendingDropVisual)return;const d=pendingDropVisual;pendingDropVisual=null;d.ghost?.remove();d.cell?.classList.remove('drag-source');}
function cancelDrag(){if(!drag)return;const d=drag;drag=null;cleanupDragVisual(d);if(state){onlineDragTargets(state.turn===state.color?selected:null);if(state.turn!==state.color&&typeof paintPremove==='function')paintPremove();}}
function dragSquare(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('#board [data-square]');}
function animateIllegalDrop(d){if(!d?.ghost||!d.cell){cleanupDragVisual(d);return;}
 playErrorSound();
 const piece=d.cell.querySelector('.premove-preview-piece')||d.cell.querySelector('.piece');
 const rect=(piece||d.cell).getBoundingClientRect();
 const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
 stopDragSway(d.ghost);d.ghost.classList.add('drag-ghost-return');
 d.ghost.style.left=x+'px';
 d.ghost.style.top=y+'px';
 d.ghost.style.opacity='.96';
 window.setTimeout(()=>cleanupDragVisual(d),reducedMotion.matches?0:140);
}
dragBoard.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||busy||!state?.ready||state.status.done||$('promotion').open)return;const cell=e.target.closest('[data-square]'),from=cell?.dataset.square;suppressClickUntil=0;if(!from||!(state.turn===state.color?premoveOwn(state.board[premoveIndex(from)],state.color):localStorage.getItem('er-premoves')!=='off'&&ownsSquare(from)))return;onlineDragTargets(state.turn===state.color?from:null);drag={id:e.pointerId,from,cell,isPremove:state.turn!==state.color,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,active:false,ghost:null};});
dragBoard.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.lastX=e.clientX;drag.lastY=e.clientY;if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;if(!drag.active){const d=drag;if(d.isPremove&&state.turn!==state.color){premoveFrom=d.from;selected=null;onlineDragTargets(null);paintPremove();}else{selected=d.from;onlineDragTargets(d.from);}d.cell=dragBoard.querySelector('[data-square="'+d.from+'"]');const img=d.cell?.querySelector('.premove-preview-piece')||d.cell?.querySelector('.piece');if(!img){cancelDrag();return;}const r=img.getBoundingClientRect();d.ghost=img.cloneNode();d.ghost.className='drag-ghost';d.ghost.style.width=r.width+'px';d.ghost.style.height=r.height+'px';d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';document.body.append(d.ghost);startDragSway(d.ghost);d.cell.classList.add('drag-source');d.active=true;dragBoard.setPointerCapture(e.pointerId);}e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';clearDragHighlights();const target=dragSquare(e);if(target&&(drag.isPremove?premovePossible(drag.from,target.dataset.square):state.legal.some(m=>m.slice(0,4)===drag.from+target.dataset.square)))target.classList.add('drag-hover');});
dragBoard.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;if(!d.active){cancelDrag();return;}const target=dragSquare(e),to=target?.dataset.square;drag=null;suppressClickUntil=performance.now()+350;if(d.isPremove&&state.turn!==state.color){if(to&&queuePremoveMove(d.from,to)){cleanupDragVisual(d);}else{premoveFrom=null;paintPremove();clearDragHighlights();if(dragBoard.hasPointerCapture(d.id))dragBoard.releasePointerCapture(d.id);animateIllegalDrop(d);}return;}if(to&&state.legal.some(m=>m.slice(0,4)===d.from+to)){const choices=state.legal.filter(m=>m.slice(0,4)===d.from+to);if(choices.length===1&&d.ghost){clearPendingDrop();const r=target.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;pendingDropVisual=d;cleanupDragVisual(d,{removeGhost:false,reveal:false});d.ghost.classList.add('drag-ghost-return');d.ghost.style.left=x+'px';d.ghost.style.top=y+'px';dropOrigin={from:d.from,to,x,y,time:Date.now()};selected=d.from;click(to);}else{cleanupDragVisual(d);dropOrigin={from:d.from,to,x:e.clientX,y:e.clientY,time:Date.now()};selected=d.from;click(to);}}else{selected=d.from;clearDragHighlights();if(dragBoard.hasPointerCapture(d.id))dragBoard.releasePointerCapture(d.id);animateIllegalDrop(d);}});
dragBoard.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppressClickUntil){suppressClickUntil=0;e.stopImmediatePropagation();e.preventDefault();}},true);
dragBoard.addEventListener('pointercancel',cancelDrag);dragBoard.addEventListener('lostpointercapture',cancelDrag);window.addEventListener('blur',cancelDrag);window.addEventListener('pointerup',e=>{if(drag&&!drag.active&&e.pointerId===drag.id)cancelDrag();});
