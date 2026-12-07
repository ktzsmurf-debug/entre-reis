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
function previewSound(type){if(!chessSoundTypes.includes(type))type='move';if(soundVolume===0){soundStatus('Aumente o volume acima de 0% para ouvir a prévia.');return Promise.resolve(false);}const a=mediaFor(soundPack,type);if(previewAudio&&previewAudio!==a)previewAudio.pause();previewAudio=a;try{a.currentTime=0;}catch{}a.volume=soundVolume/100;const label=chessSoundPacks[soundPack];soundStatus('Reproduzindo: '+label+'…');try{return Promise.resolve(a.play()).then(()=>{if(previewAudio===a)soundStatus('Prévia: '+label+'.');return true;}).catch(()=>{if(previewAudio===a)soundStatus('O navegador não reproduziu o som. Confira se a aba e a saída de áudio estão ativadas.');return false;});}catch{soundStatus('Não foi possível reproduzir o áudio.');return Promise.resolve(false);}}
function playSound(type){if(!soundEnabled||soundVolume===0||!chessSoundTypes.includes(type))return;const pack=soundPack;const fallback=()=>{if(!soundEnabled)return;const a=mediaFor(pack,type);try{a.currentTime=0;a.volume=soundVolume/100;Promise.resolve(a.play()).catch(()=>{});}catch{}};if(audioContext?.state==='running'){loadSoundBuffer(pack,type).then(buffer=>{if(!buffer){fallback();return;}if(!soundEnabled||!soundVolume)return;try{const s=audioContext.createBufferSource(),g=audioContext.createGain();s.buffer=buffer;g.gain.value=soundVolume/100;s.connect(g).connect(audioContext.destination);s.start();}catch{fallback();}});}else fallback();}
function playMoveSound(m){playSound(m.check?'check':m.capture?'capture':'move');}
function playErrorSound(){playSound('error');}
preloadSounds();
function updateExperience(s,motion){$('focusStatus').textContent=!s.ready?'Esperando seu amigo…':s.status.text+(s.clockPending===s.color&&!s.status.done?' · Aperte o relógio':s.turn===s.color&&!s.status.done?' · Sua vez':'');if(motion){playMoveSound(motion);if(motion.capture&&motion.victim&&motion.victim!=='.'&&typeof animateCapture==='function')animateCapture($('board'),motion.victimSquare,motion.victim,motion.origin?80:Number(localStorage.getItem('er-speed'))||220);}}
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
dragBoard.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||busy||!state?.ready||state.status.done||$('promotion').open)return;const cell=e.target.closest('[data-square]'),from=cell?.dataset.square;suppressClickUntil=0;if(state.clockPending===state.color||!from||!(state.turn===state.color?premoveOwn(state.board[premoveIndex(from)],state.color):localStorage.getItem('er-premoves')!=='off'&&ownsSquare(from)))return;onlineDragTargets(state.turn===state.color?from:null);drag={id:e.pointerId,from,cell,isPremove:state.turn!==state.color,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,active:false,ghost:null};});
dragBoard.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.lastX=e.clientX;drag.lastY=e.clientY;if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;if(!drag.active){const d=drag;if(d.isPremove&&state.turn!==state.color){premoveFrom=d.from;selected=null;onlineDragTargets(null);paintPremove();}else{selected=d.from;onlineDragTargets(d.from);}d.cell=dragBoard.querySelector('[data-square="'+d.from+'"]');const img=d.cell?.querySelector('.premove-preview-piece')||d.cell?.querySelector('.piece');if(!img){cancelDrag();return;}const r=img.getBoundingClientRect();d.ghost=img.cloneNode();d.ghost.className='drag-ghost';d.ghost.style.width=r.width+'px';d.ghost.style.height=r.height+'px';d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';document.body.append(d.ghost);startDragSway(d.ghost);d.cell.classList.add('drag-source');d.active=true;dragBoard.setPointerCapture(e.pointerId);}e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';clearDragHighlights();const target=dragSquare(e);if(target&&(drag.isPremove?premovePossible(drag.from,target.dataset.square):state.legal.some(m=>m.slice(0,4)===drag.from+target.dataset.square)))target.classList.add('drag-hover');});
dragBoard.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;if(!d.active){cancelDrag();return;}const target=dragSquare(e),to=target?.dataset.square;drag=null;suppressClickUntil=performance.now()+350;if(d.isPremove&&state.turn!==state.color){if(to&&queuePremoveMove(d.from,to)){cleanupDragVisual(d);}else{premoveFrom=null;paintPremove();clearDragHighlights();if(dragBoard.hasPointerCapture(d.id))dragBoard.releasePointerCapture(d.id);animateIllegalDrop(d);}return;}if(to&&state.legal.some(m=>m.slice(0,4)===d.from+to)){const choices=state.legal.filter(m=>m.slice(0,4)===d.from+to);if(choices.length===1&&d.ghost){clearPendingDrop();const r=target.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;pendingDropVisual=d;cleanupDragVisual(d,{removeGhost:false,reveal:false});d.ghost.classList.add('drag-ghost-return');d.ghost.style.left=x+'px';d.ghost.style.top=y+'px';dropOrigin={from:d.from,to,x,y,time:Date.now()};selected=d.from;click(to);}else{cleanupDragVisual(d);dropOrigin={from:d.from,to,x:e.clientX,y:e.clientY,time:Date.now()};selected=d.from;click(to);}}else{selected=d.from;clearDragHighlights();if(dragBoard.hasPointerCapture(d.id))dragBoard.releasePointerCapture(d.id);animateIllegalDrop(d);}});
dragBoard.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppressClickUntil){suppressClickUntil=0;e.stopImmediatePropagation();e.preventDefault();}},true);
dragBoard.addEventListener('pointercancel',cancelDrag);dragBoard.addEventListener('lostpointercapture',cancelDrag);window.addEventListener('blur',cancelDrag);window.addEventListener('pointerup',e=>{if(drag&&!drag.active&&e.pointerId===drag.id)cancelDrag();});

/* Cursor state is independent of move legality and drag animation. */
(function initBoardHandCursor(){let heldPointer=null;const root=document.documentElement;function release(e){if(e&&typeof e.pointerId==='number'&&e.pointerId!==heldPointer)return;heldPointer=null;root.classList.remove('xess-board-grabbing');}window.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||!e.isPrimary||!(e.target instanceof Element)||!e.target.closest('#board,#trainingBoard,#puzzleBoard'))return;heldPointer=e.pointerId;root.classList.add('xess-board-grabbing');},true);window.addEventListener('pointerup',e=>{if(e.button===0)release(e);},true);window.addEventListener('pointercancel',release,true);window.addEventListener('pointermove',e=>{if(heldPointer===e.pointerId&&!(e.buttons&1))release(e);},true);window.addEventListener('blur',()=>release());document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});})();


/* Xess motion system. Animations never block moves or alter timers. */
const xessMotionAllowed=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&localStorage.getItem('er-reduce-effects')!=='on';
const xessPanelAnimations=new WeakMap();
function xessReveal(el,{duration=210,distance=7}={}){
 if(!el||!xessMotionAllowed()||!el.animate||!el.getClientRects().length)return;
 xessPanelAnimations.get(el)?.cancel();
 const animation=el.animate([{opacity:.45,translate:'0 '+distance+'px'},{opacity:1,translate:'0 0'}],{duration,easing:'cubic-bezier(.2,.75,.25,1)'});
 xessPanelAnimations.set(el,animation);animation.onfinish=()=>{if(xessPanelAnimations.get(el)===animation)xessPanelAnimations.delete(el);};
}
function xessMatchEntrance(board,title='Partida iniciada'){
 if(!board||!xessMotionAllowed()||!board.getClientRects().length)return;
 board.querySelector('.xess-match-intro')?.remove();
 const overlay=document.createElement('div');overlay.className='xess-match-intro';overlay.setAttribute('aria-hidden','true');
 const emblem=document.createElement('span');emblem.className='xess-intro-emblem';emblem.textContent='♞';
 const caption=document.createElement('strong');caption.textContent=title;overlay.append(emblem,caption);board.append(overlay);
 overlay.addEventListener('animationend',e=>{if(e.target===overlay)overlay.remove();});
 setTimeout(()=>overlay.remove(),1400);
 const column=board.closest('.board-column');for(const player of column?.querySelectorAll('.player:not([hidden])')||[])xessReveal(player,{duration:300,distance:5});
}
let xessLastMatchKey=null;
function xessOnlineEntrance(s){
 if(!s?.ready||s.status?.done)return;
 const key=s.code+':'+s.round;if(key===xessLastMatchKey)return;xessLastMatchKey=key;
 if(s.moves.length===0)requestAnimationFrame(()=>{if(state?.code===s.code&&state.round===s.round&&state.ready&&!state.status.done&&state.moves.length===0)xessMatchEntrance($('board'));});
}
function xessStudyEntrance(mode){const board=$('trainingBoard');requestAnimationFrame(()=>{if($('trainingDialog').open&&$('trainingMode').value===mode){if(mode==='bot'&&study.length===1)xessMatchEntrance(board);else if(mode!=='bot')xessReveal(board,{duration:220,distance:0});}});}
(function setupXessMotion(){
 const panelSelector='[data-settings-section],[data-appearance-panel],[data-profile-section],[data-club-panel],#lobbyModeMenu,#lobbyMatchSetup,#timePickerPanel,#reviewContent,#puzzleRunResult,#lobby,#profileSettingsEditor';
 const observer=new MutationObserver(records=>{if(!xessMotionAllowed())return;const targets=new Set();for(const record of records){const el=record.target;if(!(el instanceof HTMLElement))continue;if(record.attributeName==='hidden'&&record.oldValue!==null&&!el.hidden&&el.matches(panelSelector))targets.add(el);if(record.attributeName==='open'&&record.oldValue===null&&el instanceof HTMLDialogElement&&el.open){const content=el.querySelector(':scope > .settings-page-inner,:scope > .profile-page-inner,:scope > .club-page-inner,:scope > .training-shell');if(content)targets.add(content);}}for(const el of targets)if(![...targets].some(parent=>parent!==el&&parent.contains(el)))xessReveal(el);});
 observer.observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden','open']});
 const cancelMotion=()=>{if(!xessMotionAllowed()){for(const el of document.querySelectorAll(panelSelector+',.settings-page-inner,.profile-page-inner,.club-page-inner,.training-shell'))xessPanelAnimations.get(el)?.cancel();document.querySelectorAll('.xess-match-intro').forEach(el=>el.remove());}};
 document.addEventListener('change',e=>{if(e.target.id==='reduceEffects')cancelMotion();});matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',cancelMotion);
})();
