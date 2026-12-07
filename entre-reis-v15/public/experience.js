/* Presentation layer: focus, local preferences and short original sounds. */
let moveSnapshot=null, focusActive=false, requestedFullscreen=false, audioContext=null;
let soundEnabled=localStorage.getItem('er-sound')!=='off';
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let dropOrigin=null;
let onlinePremoveMotion=null;
function getMoveMotion(s){
 const previous=moveSnapshot;moveSnapshot={code:s.code,round:s.round,count:s.moves.length,board:s.board.slice()};
 if(!previous||previous.code!==s.code||previous.round!==s.round||s.moves.length!==previous.count+1||!s.last)return null;
 const from=s.last.slice(0,2),to=s.last.slice(2,4),notation=s.moves.at(-1)||'';
 const premove=onlinePremoveMotion?.code===s.code&&onlinePremoveMotion?.round===s.round&&onlinePremoveMotion?.count===s.moves.length-1&&onlinePremoveMotion?.key===s.last;onlinePremoveMotion=null;
 const origin=dropOrigin?.from===from&&dropOrigin?.to===to&&Date.now()-dropOrigin.time<5000?dropOrigin:null;dropOrigin=null;
 const rook=notation.startsWith('O-O')?{from:(notation.startsWith('O-O-O')?'a':'h')+from[1],to:(notation.startsWith('O-O-O')?'d':'f')+from[1]}:null;
 const idx=sq=>(8-Number(sq[1]))*8+'abcdefgh'.indexOf(sq[0]);const victimSquare=previous.board[idx(to)]!=='.'?to:to[0]+from[1];const victim=notation.includes('x')?previous.board[idx(victimSquare)]:null;
 return {from,to,origin,rook,premove,victim,victimSquare,capture:notation.includes('x'),check:notation.includes('+')||notation.includes('#'),done:s.status.done};
}
function animatePiece(image,motion,color){
 if(motion.premove)return; // Already visible at its queued destination; never replay from the original square.
 if(reducedMotion.matches||localStorage.getItem('er-reduce-effects')==='on'||!image.animate||localStorage.getItem('er-animation')==='off')return;
 const rect=image.getBoundingClientRect(),cell=image.parentElement,box=cell.getBoundingClientRect(),sign=color===1?1:-1;
 const dx=motion.origin?motion.origin.x-(rect.left+rect.width/2):(motion.from.charCodeAt(0)-motion.to.charCodeAt(0))*sign*box.width;
 const dy=motion.origin?motion.origin.y-(rect.top+rect.height/2):(Number(motion.to[1])-Number(motion.from[1]))*sign*box.height;
 const setting=Number(localStorage.getItem('er-speed'))||220;const duration=motion.origin?Math.min(100,Math.round(setting*.38)):Math.round(setting*.65);
 const keyframes=[{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}];
 cell.style.zIndex='6';const animation=image.animate(keyframes,{duration,easing:'cubic-bezier(.22,.72,.24,1)'});
 animation.onfinish=animation.oncancel=()=>{cell.style.zIndex='';};
}
/* Preserve an in-flight opposing move across an immediate premove render.
 * Use a separate overlay, independent of cells replaced by boardSquares/render. */
const boardMotionOverlays=new WeakMap();
function clearBoardMotion(board){const active=boardMotionOverlays.get(board);if(active){for(const item of active){item.animation?.cancel();item.ghost.remove();if(item.image?.isConnected)item.image.style.opacity='';}boardMotionOverlays.delete(board);}}
function rebindBoardMotion(board){const active=boardMotionOverlays.get(board);if(!active)return;for(const item of active){const image=board.querySelector('[data-square="'+item.to+'"] > .piece');if(image&&image.alt===item.alt){if(!item.ghost.isConnected)board.append(item.ghost);image.style.opacity='0';item.image=image;}else{item.animation?.cancel();item.ghost.remove();active.delete(item);}}}
function animateIndependentMove(board,image,motion,color){
 if(!image||motion.premove||reducedMotion.matches||localStorage.getItem('er-reduce-effects')==='on'||localStorage.getItem('er-animation')==='off'||!image.animate)return;
 const rect=image.getBoundingClientRect(),br=board.getBoundingClientRect(),cell=image.parentElement.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 const sign=color===1?1:-1,dx=motion.origin?motion.origin.x-rect.left-rect.width/2:(motion.from.charCodeAt(0)-motion.to.charCodeAt(0))*sign*cell.width,dy=motion.origin?motion.origin.y-rect.top-rect.height/2:(Number(motion.to[1])-Number(motion.from[1]))*sign*cell.height;
 let items=boardMotionOverlays.get(board);if(!items){items=new Set();boardMotionOverlays.set(board,items);}
 for(const item of [...items])if(item.to===motion.to||item.to===motion.from){item.animation?.cancel();item.ghost.remove();if(item.image?.isConnected)item.image.style.opacity='';items.delete(item);}
 const ghost=image.cloneNode();ghost.className='board-motion-overlay';Object.assign(ghost.style,{left:(rect.left-br.left)+'px',top:(rect.top-br.top)+'px',width:rect.width+'px',height:rect.height+'px'});board.append(ghost);image.style.opacity='0';
 const item={ghost,image,to:motion.to,alt:image.alt,animation:null};items.add(item);
 const duration=Math.max(60,Math.min(200,Math.round((Number(localStorage.getItem('er-speed'))||220)*.65)));
 const animation=item.animation=ghost.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration,easing:'cubic-bezier(.22,.72,.24,1)'});
 const finish=()=>{if(items.has(item)){items.delete(item);ghost.remove();if(item.image?.isConnected)item.image.style.opacity='';}if(!items.size&&boardMotionOverlays.get(board)===items)boardMotionOverlays.delete(board);};
 animation.onfinish=animation.oncancel=finish;
}
const chessSoundPacks={wood:'Madeira clássica',marble:'Mármore',soft:'Madeira suave',digital:'Digital',retro:'Retrô 8-bit',metal:'Metálico',glass:'Cristal',minimal:'Minimalista'};
const chessSoundTypes=['move','capture','check','error','end'];
let soundPack=localStorage.getItem('er-sound-pack')||'wood';if(!Object.hasOwn(chessSoundPacks,soundPack))soundPack='wood';
let soundVolume=Number(localStorage.getItem('er-sound-volume')??80);if(!Number.isFinite(soundVolume))soundVolume=80;soundVolume=Math.max(0,Math.min(100,soundVolume));
const soundMedia=new Map();let soundContextResume=null;const decodedSounds=new Map();let previewAudio=null;
function soundUrl(pack,type){return '/sounds/'+pack+'/'+type+'.wav';}
function mediaFor(pack,type){const key=pack+'/'+type;if(!soundMedia.has(key)){const a=new Audio(soundUrl(pack,type));a.preload='auto';soundMedia.set(key,a);}return soundMedia.get(key);}
function soundStatus(t){const el=$('settingsSoundStatus');if(el)el.textContent=t;}
function loadSoundBuffer(pack,type){const key=pack+'/'+type;if(!audioContext)return Promise.resolve(null);if(!decodedSounds.has(key)){const promise=fetch(soundUrl(pack,type)).then(r=>{if(!r.ok)throw Error('Áudio indisponível');return r.arrayBuffer();}).then(b=>audioContext.decodeAudioData(b)).catch(()=>{decodedSounds.delete(key);return null;});decodedSounds.set(key,promise);}return decodedSounds.get(key);}
function preloadSounds(){for(const type of chessSoundTypes){mediaFor(soundPack,type);if(audioContext)loadSoundBuffer(soundPack,type);}}
function unlockSound(test=false){if(test===true)return previewSound('move');if(!soundEnabled)return Promise.resolve(false);try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return Promise.resolve(false);audioContext ||= new AC();if(audioContext.state==='running')return Promise.resolve(true);if(!soundContextResume){soundContextResume=audioContext.resume().then(()=>audioContext.state==='running').catch(()=>false).finally(()=>soundContextResume=null);}return soundContextResume;}catch{return Promise.resolve(false);}}
for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,()=>{if(soundEnabled)unlockSound().then(ok=>{if(ok)preloadSounds();});},{capture:true,passive:true});
function setSoundPack(pack){if(!Object.hasOwn(chessSoundPacks,pack))return;soundPack=pack;localStorage.setItem('er-sound-pack',pack);preloadSounds();}
function setSoundVolume(value){soundVolume=Math.max(0,Math.min(100,Number(value)||0));localStorage.setItem('er-sound-volume',String(soundVolume));if(previewAudio)previewAudio.volume=soundVolume/100;}
function previewSound(type){if(type==='start')return playMatchStartTick(true);if(!chessSoundTypes.includes(type))type='move';if(soundVolume===0){soundStatus('Aumente o volume acima de 0% para ouvir a prévia.');return Promise.resolve(false);}const a=mediaFor(soundPack,type);if(previewAudio&&previewAudio!==a)previewAudio.pause();previewAudio=a;try{a.currentTime=0;}catch{}a.volume=soundVolume/100;const label=chessSoundPacks[soundPack];soundStatus('Reproduzindo: '+label+'…');try{return Promise.resolve(a.play()).then(()=>{if(previewAudio===a)soundStatus('Prévia: '+label+'.');return true;}).catch(()=>{if(previewAudio===a)soundStatus('O navegador não reproduziu o som. Confira se a aba e a saída de áudio estão ativadas.');return false;});}catch{soundStatus('Não foi possível reproduzir o áudio.');return Promise.resolve(false);}}
function playSound(type){if(!soundEnabled||soundVolume===0||!chessSoundTypes.includes(type))return;const pack=soundPack;const fallback=()=>{if(!soundEnabled)return;const a=mediaFor(pack,type);try{a.currentTime=0;a.volume=soundVolume/100;Promise.resolve(a.play()).catch(()=>{});}catch{}};if(audioContext?.state==='running'){loadSoundBuffer(pack,type).then(buffer=>{if(!buffer){fallback();return;}if(!soundEnabled||!soundVolume)return;try{const s=audioContext.createBufferSource(),g=audioContext.createGain();s.buffer=buffer;g.gain.value=soundVolume/100;s.connect(g).connect(audioContext.destination);s.start();}catch{fallback();}});}else fallback();}
function playMoveSound(m){playSound(m.check?'check':m.capture?'capture':'move');}
function playErrorSound(){playSound('error');}
preloadSounds();
function updateExperience(s,motion){$('focusStatus').textContent=!s.ready?'Esperando seu amigo…':s.status.text+(s.clockPending===s.color&&!s.status.done?' · Aperte o relógio':s.turn===s.color&&!s.status.done?' · Sua vez':'');if(motion){playMoveSound(motion);if(!motion.premove&&motion.capture&&motion.victim&&motion.victim!=='.'&&typeof animateCapture==='function')animateCapture($('board'),motion.victimSquare,motion.victim,motion.origin?80:Number(localStorage.getItem('er-speed'))||220);}}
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
/* Pointer-driven inertia: no looping animation or artificial wobble at rest.
 * Cursor stays attached; only the piece's angular motion has inertia. */
const dragPhysics=new WeakMap();
function dragPhysicsAllowed(){return !reducedMotion.matches&&localStorage.getItem('er-animation')!=='off'&&localStorage.getItem('er-reduce-effects')!=='on';}
function stepDragPhysics(s,now){
 const dt=Math.min(.032,Math.max(.001,(now-s.frame)/1000));s.frame=now;
 // Old pointer velocity fades continuously after the last movement.
 const age=Math.max(0,now-s.sample);
 const drive=age>28?Math.exp(-(age-28)/45):1;
 const target=Math.max(-15,Math.min(15,-s.vx*drive*.022));
 // Damped angular spring; fast reversals retain a little momentum.
 s.omega+=(target-s.angle)*255*dt;
 s.omega*=Math.exp(-25*dt);
 s.angle+=s.omega*dt;
 if(age>150&&Math.abs(s.angle)<.08&&Math.abs(s.omega)<1){s.angle=0;s.omega=0;s.vx=0;return false;}
 return true;
}
function startDragSway(ghost,x,y){
 if(!ghost||!dragPhysicsAllowed())return;
 stopDragSway(ghost);
 const now=performance.now();
 dragPhysics.set(ghost,{x,y,sample:now,frame:now,vx:0,angle:0,omega:0,raf:0});
 ghost.classList.add('drag-sway');
}
function moveDragSway(ghost,x,y){
 if(!ghost)return;
 ghost.style.left=x+'px';ghost.style.top=y+'px';
 const s=dragPhysics.get(ghost);if(!s)return;
 if(!dragPhysicsAllowed()){stopDragSway(ghost);return;}
 const now=performance.now(),dx=x-s.x,dt=Math.max(8,Math.min(80,now-s.sample));
 if(dx!==0||y!==s.y){
  const v=Math.max(-1600,Math.min(1600,dx*1000/dt));
  s.vx=s.vx*Math.exp(-Math.max(0,now-s.sample-22)/40)*.28+v*.72;
  s.x=x;s.y=y;s.sample=now;
 }
 if(!s.raf){
  s.frame=now;
  const tick=t=>{
   if(!ghost.isConnected||!dragPhysicsAllowed()){stopDragSway(ghost);return;}
   const active=stepDragPhysics(s,t);
   ghost.style.setProperty('--drag-angle',s.angle.toFixed(3)+'deg');
   s.raf=active?requestAnimationFrame(tick):0;
  };
  s.raf=requestAnimationFrame(tick);
 }
}
function stopDragSway(ghost){if(!ghost)return;const s=dragPhysics.get(ghost);if(s?.raf)cancelAnimationFrame(s.raf);dragPhysics.delete(ghost);ghost.classList.remove('drag-sway');ghost.style.removeProperty('--drag-angle');}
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
dragBoard.addEventListener('pointerdown',e=>{if(onlineHistoryIsOpen()||!e.isPrimary||e.button!==0||busy||!state?.ready||state.status.done||$('promotion').open)return;const cell=e.target.closest('[data-square]'),from=cell?.dataset.square;suppressClickUntil=0;if(state.clockPending===state.color||!from||!(state.turn===state.color?premoveOwn(state.board[premoveIndex(from)],state.color):localStorage.getItem('er-premoves')!=='off'&&ownsSquare(from)))return;onlineDragTargets(state.turn===state.color?from:null);drag={id:e.pointerId,from,cell,isPremove:state.turn!==state.color,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,active:false,ghost:null};});
dragBoard.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.lastX=e.clientX;drag.lastY=e.clientY;if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;if(!drag.active){const d=drag;if(d.isPremove&&state.turn!==state.color){premoveFrom=d.from;selected=null;onlineDragTargets(null);paintPremove();}else{selected=d.from;onlineDragTargets(d.from);}d.cell=dragBoard.querySelector('[data-square="'+d.from+'"]');const img=d.cell?.querySelector('.premove-preview-piece')||d.cell?.querySelector('.piece');if(!img){cancelDrag();return;}const r=img.getBoundingClientRect();d.ghost=img.cloneNode();d.ghost.className='drag-ghost';d.ghost.style.width=r.width+'px';d.ghost.style.height=r.height+'px';d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';document.body.append(d.ghost);startDragSway(d.ghost,d.x,d.y);d.cell.classList.add('drag-source');d.active=true;dragBoard.setPointerCapture(e.pointerId);}e.preventDefault();moveDragSway(drag.ghost,e.clientX,e.clientY);clearDragHighlights();const target=dragSquare(e);if(target&&(drag.isPremove?premovePossible(drag.from,target.dataset.square):state.legal.some(m=>m.slice(0,4)===drag.from+target.dataset.square)))target.classList.add('drag-hover');});
dragBoard.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;if(!d.active){cancelDrag();return;}const target=dragSquare(e),to=target?.dataset.square;drag=null;suppressClickUntil=performance.now()+350;if(d.isPremove&&state.turn!==state.color){if(to&&queuePremoveMove(d.from,to)){cleanupDragVisual(d);}else{premoveFrom=null;paintPremove();clearDragHighlights();if(dragBoard.hasPointerCapture(d.id))dragBoard.releasePointerCapture(d.id);animateIllegalDrop(d);}return;}if(to&&state.legal.some(m=>m.slice(0,4)===d.from+to)){const choices=state.legal.filter(m=>m.slice(0,4)===d.from+to);if(choices.length===1&&d.ghost){clearPendingDrop();const r=target.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;pendingDropVisual=d;cleanupDragVisual(d,{removeGhost:false,reveal:false});d.ghost.classList.add('drag-ghost-return');d.ghost.style.left=x+'px';d.ghost.style.top=y+'px';dropOrigin={from:d.from,to,x,y,time:Date.now()};selected=d.from;click(to);}else{cleanupDragVisual(d);dropOrigin={from:d.from,to,x:e.clientX,y:e.clientY,time:Date.now()};selected=d.from;click(to);}}else{selected=d.from;clearDragHighlights();if(dragBoard.hasPointerCapture(d.id))dragBoard.releasePointerCapture(d.id);animateIllegalDrop(d);}});
dragBoard.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppressClickUntil){suppressClickUntil=0;e.stopImmediatePropagation();e.preventDefault();}},true);
dragBoard.addEventListener('pointercancel',cancelDrag);dragBoard.addEventListener('lostpointercapture',cancelDrag);window.addEventListener('blur',cancelDrag);window.addEventListener('pointerup',e=>{if(drag&&!drag.active&&e.pointerId===drag.id)cancelDrag();});

/* Cursor state is independent of move legality and drag animation. */
(function initBoardHandCursor(){let heldPointer=null;const root=document.documentElement;function release(e){if(e&&typeof e.pointerId==='number'&&e.pointerId!==heldPointer)return;heldPointer=null;root.classList.remove('xess-board-grabbing');}window.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||!e.isPrimary||!(e.target instanceof Element)||!e.target.closest('#board,#trainingBoard,#puzzleBoard,#lessonBoard'))return;heldPointer=e.pointerId;root.classList.add('xess-board-grabbing');},true);window.addEventListener('pointerup',e=>{if(e.button===0)release(e);},true);window.addEventListener('pointercancel',release,true);window.addEventListener('pointermove',e=>{if(heldPointer===e.pointerId&&!(e.buttons&1))release(e);},true);window.addEventListener('blur',()=>release());document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});})();


/* Xess motion system. Animations never block moves or alter timers. */
const xessMotionAllowed=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&localStorage.getItem('er-reduce-effects')!=='on';
const xessPanelAnimations=new WeakMap();
function xessReveal(el,{duration=210,distance=7}={}){
 if(!el||!xessMotionAllowed()||!el.animate||!el.getClientRects().length)return;
 xessPanelAnimations.get(el)?.cancel();
 const animation=el.animate([{opacity:.45,translate:'0 '+distance+'px'},{opacity:1,translate:'0 0'}],{duration,easing:'cubic-bezier(.2,.75,.25,1)'});
 xessPanelAnimations.set(el,animation);animation.onfinish=()=>{if(xessPanelAnimations.get(el)===animation)xessPanelAnimations.delete(el);};
}
// A short original, rounded tick (no abrupt click or high-volume alarm).
let xessTickSamples=null,xessTickMedia=null;
function matchTickSamples(){
 if(xessTickSamples)return xessTickSamples;
 const rate=24000,n=Math.round(rate*.14),samples=new Float32Array(n);
 for(let i=0;i<n;i++){const t=i/rate,attack=Math.min(1,t/.004),release=Math.exp(-t/0.031)*Math.min(1,(n-i)/300);samples[i]=attack*release*(.65*Math.sin(2*Math.PI*730*t)+.25*Math.sin(2*Math.PI*1090*t)+.10*Math.sin(2*Math.PI*440*t));}
 return xessTickSamples=samples;
}
function matchTickMedia(){
 if(xessTickMedia)return xessTickMedia;
 const samples=matchTickSamples(),bytes=new Uint8Array(44+samples.length*2),v=new DataView(bytes.buffer);
 const label=(offset,str)=>{for(let i=0;i<str.length;i++)bytes[offset+i]=str.charCodeAt(i);};
 label(0,'RIFF');v.setUint32(4,bytes.length-8,true);label(8,'WAVE');label(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);label(36,'data');v.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(samples[i]*32767),true);
 xessTickMedia=new Audio('data:audio/wav;base64,'+btoa(String.fromCharCode(...bytes)));xessTickMedia.preload='auto';return xessTickMedia;
}
async function playMatchStartTick(preview=false){
 if((!soundEnabled&&!preview)||!soundVolume){if(preview)soundStatus('Aumente o volume acima de 0% para ouvir a prévia.');return false;}
 const volume=.28*soundVolume/100;
 try{if(audioContext?.state==='running'){const samples=matchTickSamples(),buffer=audioContext.createBuffer(1,samples.length,24000);buffer.copyToChannel(samples,0);const source=audioContext.createBufferSource(),gain=audioContext.createGain();source.buffer=buffer;gain.gain.value=volume;source.connect(gain).connect(audioContext.destination);source.start();if(preview)soundStatus('Prévia: aviso de início de partida.');return true;}}catch{}
 try{const audio=matchTickMedia();audio.currentTime=0;audio.volume=volume;await audio.play();if(preview)soundStatus('Prévia: aviso de início de partida.');return true;}catch{if(preview)soundStatus('O navegador bloqueou a reprodução do aviso. Confira as permissões de som.');return false;}
}
function xessMatchEntrance(board,opponent,self){
 if(!board||!xessMotionAllowed()||document.hidden||!board.getClientRects().length)return;
 const column=board.closest('.board-column');if(!column)return;
 column.querySelector('.xess-match-intro')?.remove();
 const overlay=document.createElement('div');overlay.className='xess-match-intro xess-versus-intro';overlay.setAttribute('aria-hidden','true');
 const rect=board.getBoundingClientRect(),parent=column.getBoundingClientRect();
 overlay.style.left=(rect.left-parent.left+column.scrollLeft-column.clientLeft)+'px';overlay.style.top=(rect.top-parent.top+column.scrollTop-column.clientTop)+'px';overlay.style.width=rect.width+'px';overlay.style.height=rect.height+'px';overlay.style.setProperty('--intro-travel',Math.max(34,rect.height*.32-36)+'px');
 function playerCard(player,side){
  const card=document.createElement('div');card.className='xess-versus-player xess-versus-'+side;
  const avatar=document.createElement('span');avatar.className='xess-versus-avatar';
  if(player.avatar){const img=document.createElement('img');img.src=player.avatar;img.alt='';img.onerror=()=>avatar.replaceChildren(pieceImg(player.piece,'xess-intro-piece'));avatar.append(img);}
  else avatar.append(pieceImg(player.piece,'xess-intro-piece'));
  const info=document.createElement('span');info.className='xess-versus-info';const name=document.createElement('strong');name.textContent=player.name||'Jogador';const role=typeof makeRoleBadge==='function'?makeRoleBadge(player.distinctions?.[0]):null;if(role)name.append(role);const details=document.createElement('small');details.textContent=[player.color,Number.isFinite(player.rating)?player.rating+' Elo':''].filter(Boolean).join(' · ');info.append(name,details);card.append(avatar,info);return card;
 }
 const versus=document.createElement('span');versus.className='xess-versus-mark';versus.textContent='VS';
 overlay.append(playerCard(opponent,'opponent'),versus,playerCard(self,'self'));column.append(overlay);
 const remove=()=>overlay.remove();overlay.addEventListener('animationend',e=>{if(e.target===overlay)remove();});setTimeout(remove,2650);
 board.addEventListener('pointerdown',remove,{once:true});setTimeout(()=>board.removeEventListener('pointerdown',remove),2650);
}
let xessLastMatchKey=null,xessWaitingMatchKey=null;
function xessOnlineEntrance(s){
 if(!s)return;const key=s.code+':'+s.round;
 if(!s.ready){xessWaitingMatchKey=key;return;}if(s.status?.done||key===xessLastMatchKey)return;
 xessLastMatchKey=key;const wasWaiting=xessWaitingMatchKey===key;xessWaitingMatchKey=null;
 if(s.moves.length&&!wasWaiting)return;
 try{const seen=JSON.parse(sessionStorage.getItem('xess-started-matches')||'[]');if(seen.includes(key))return;sessionStorage.setItem('xess-started-matches',JSON.stringify([...seen.slice(-39),key]));}catch{}
 playMatchStartTick();
 if(document.hidden)return;
 const player=color=>({name:s.names?.[color]||s.profiles?.[color]?.nickname||'Jogador',avatar:s.profiles?.[color]?.avatar,distinctions:s.profiles?.[color]?.distinctions,rating:s.ratings?.[color]??s.profiles?.[color]?.elo,color:color===1?'Brancas':'Pretas',piece:color===1?'K':'k'});
 requestAnimationFrame(()=>{if(state?.code===s.code&&state.round===s.round&&state.ready&&!state.status.done)xessMatchEntrance($('board'),player(-s.color),player(s.color));});
}
function xessStudyEntrance(mode){
 const board=$('trainingBoard');
 if(mode==='bot')playMatchStartTick();
 requestAnimationFrame(()=>{if(!$('trainingDialog').open||$('trainingMode').value!==mode)return;
 if(mode==='bot'&&study.length===1){const me=window.currentProfile,bot=currentBot();xessMatchEntrance(board,{...bot,color:'Pretas',piece:'n'},{name:me?.nickname||'Você',avatar:me?.avatar,distinctions:me?.distinctions,rating:me?.elo,color:'Brancas',piece:'K'});}else if(mode!=='bot')xessReveal(board,{duration:220,distance:0});
 });
}
$('trainingDialog').addEventListener('close',()=>$('trainingBoard').closest('.board-column')?.querySelector('.xess-match-intro')?.remove());
(function setupXessMotion(){
 const panelSelector='[data-settings-section],[data-appearance-panel],[data-profile-section],[data-club-panel],#lobbyModeMenu,#lobbyMatchSetup,#timePickerPanel,#reviewContent,#puzzleRunResult,#lobby,#profileSettingsEditor';
 const observer=new MutationObserver(records=>{if(!xessMotionAllowed())return;const targets=new Set();for(const record of records){const el=record.target;if(!(el instanceof HTMLElement))continue;if(record.attributeName==='hidden'&&record.oldValue!==null&&!el.hidden&&el.matches(panelSelector))targets.add(el);if(record.attributeName==='open'&&record.oldValue===null&&el instanceof HTMLDialogElement&&el.open){const content=el.querySelector(':scope > .settings-page-inner,:scope > .profile-page-inner,:scope > .club-page-inner,:scope > .training-shell');if(content)targets.add(content);}}for(const el of targets)if(![...targets].some(parent=>parent!==el&&parent.contains(el)))xessReveal(el);});
 observer.observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden','open']});
 const cancelMotion=()=>{if(!xessMotionAllowed()){for(const el of document.querySelectorAll(panelSelector+',.settings-page-inner,.profile-page-inner,.club-page-inner,.training-shell'))xessPanelAnimations.get(el)?.cancel();document.querySelectorAll('.xess-match-intro').forEach(el=>el.remove());}};
 document.addEventListener('change',e=>{if(e.target.id==='reduceEffects')cancelMotion();});matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',cancelMotion);
})();
