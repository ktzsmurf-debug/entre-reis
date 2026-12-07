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
 if(reducedMotion.matches||!image.animate||localStorage.getItem('er-animation')==='off')return;
 const rect=image.getBoundingClientRect(),cell=image.parentElement,box=cell.getBoundingClientRect(),sign=color===1?1:-1;
 const dx=motion.origin?motion.origin.x-(rect.left+rect.width/2):(motion.from.charCodeAt(0)-motion.to.charCodeAt(0))*sign*box.width;
 const dy=motion.origin?motion.origin.y-(rect.top+rect.height/2):(Number(motion.to[1])-Number(motion.from[1]))*sign*box.height;
 const duration=motion.origin?Math.max(170,Math.min(260,Number(localStorage.getItem('er-speed'))||220)):Number(localStorage.getItem('er-speed'))||220;
 const keyframes=[{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}];
 cell.style.zIndex='6';const animation=image.animate(keyframes,{duration,easing:'cubic-bezier(.2,.75,.2,1)'});
 animation.onfinish=animation.oncancel=()=>{cell.style.zIndex='';};
}
function unlockSound(){if(!soundEnabled)return;try{audioContext ||= new (window.AudioContext||window.webkitAudioContext)();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});}catch{}}
document.addEventListener('pointerdown',unlockSound,{passive:true});document.addEventListener('keydown',unlockSound);
function playMoveSound(m){if(!soundEnabled||!audioContext||audioContext.state!=='running')return;const ac=audioContext,t=ac.currentTime;function tap(freq,at,duration,volume){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(freq*.48,at+duration);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.004);g.gain.exponentialRampToValueAtTime(.0001,at+duration);o.connect(g).connect(ac.destination);o.start(at);o.stop(at+duration+.02);}tap(m.capture?220:420,t,.09,.11);if(m.capture)tap(135,t+.035,.10,.085);if(m.check)tap(660,t+.10,.12,.045);if(m.done)tap(520,t+.23,.16,.045);} 
function playErrorSound(){if(!soundEnabled||!audioContext||audioContext.state!=='running')return;const ac=audioContext,t=ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.setValueAtTime(210,t);o.frequency.linearRampToValueAtTime(150,t+.09);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.18);}
function updateExperience(s,motion){$('focusStatus').textContent=!s.ready?'Esperando seu amigo…':s.status.text+(s.turn===s.color&&!s.status.done?' · Sua vez':'');if(motion){playMoveSound(motion);if(motion.capture&&motion.victim&&motion.victim!=='.'&&typeof animateCapture==='function')animateCapture($('board'),motion.victimSquare,motion.victim,motion.origin?80:Number(localStorage.getItem('er-speed'))||220);}}
function soundLabel(){$('soundToggle').textContent=soundEnabled?'♪ Som ligado':'♪ Som desligado';$('soundToggle').setAttribute('aria-pressed',String(soundEnabled));}soundLabel();$('soundToggle').onclick=()=>{soundEnabled=!soundEnabled;localStorage.setItem('er-sound',soundEnabled?'on':'off');soundLabel();if(soundEnabled){unlockSound();}};
function setFocus(enabled){focusActive=enabled;document.body.classList.toggle('focus-mode',enabled);$('focusToggle').setAttribute('aria-pressed',String(enabled));$('focusExit').hidden=!enabled;}
async function enterFocus(){if(!state||focusActive)return;setFocus(true);requestedFullscreen=false;try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement){await document.documentElement.requestFullscreen();requestedFullscreen=true;}}catch{/* CSS mode works without fullscreen permissions. */}}
function exitFocus(){setFocus(false);if(requestedFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});requestedFullscreen=false;}
$('focusToggle').onclick=()=>focusActive?exitFocus():enterFocus();$('focusExit').onclick=exitFocus;
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&requestedFullscreen){requestedFullscreen=false;setFocus(false);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&focusActive&&!document.querySelector('dialog[open]'))exitFocus();});

// Pointer events support mouse, pen and touch. A tap keeps the original click workflow.
let drag=null,suppressClickUntil=0;
const dragBoard=$('board');
function clearDragHighlights(){dragBoard.querySelectorAll('.drag-hover').forEach(x=>x.classList.remove('drag-hover'));}
function cleanupDragVisual(d,{removeGhost=true,reveal=true}={}){if(!d)return;clearDragHighlights();if(reveal)d.cell?.classList.remove('drag-source');if(removeGhost)d.ghost?.remove();if(dragBoard.hasPointerCapture?.(d.id))dragBoard.releasePointerCapture(d.id);}
function cancelDrag(){if(!drag)return;const d=drag;drag=null;cleanupDragVisual(d);}
function dragSquare(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('#board [data-square]');}
function animateIllegalDrop(d){if(!d?.ghost||!d.cell){cleanupDragVisual(d);return;}
 playErrorSound();
 const piece=d.cell.querySelector('.piece');
 const rect=(piece||d.cell).getBoundingClientRect();
 const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
 d.ghost.classList.add('drag-ghost-return');
 d.ghost.style.left=x+'px';
 d.ghost.style.top=y+'px';
 d.ghost.style.opacity='.96';
 window.setTimeout(()=>cleanupDragVisual(d),190);
}
dragBoard.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||busy||!state?.ready||state.status.done||$('promotion').open)return;const cell=e.target.closest('[data-square]'),from=cell?.dataset.square;if(!from||!(state.turn===state.color?state.legal.some(m=>m.slice(0,2)===from):ownsSquare(from)))return;drag={id:e.pointerId,from,cell,isPremove:state.turn!==state.color,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,active:false,ghost:null};});
dragBoard.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.lastX=e.clientX;drag.lastY=e.clientY;if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;if(!drag.active){const d=drag;drag=null;if(d.isPremove){premoveFrom=d.from;premove=null;selected=null;}else selected=d.from;render();drag=d;d.cell=dragBoard.querySelector('[data-square="'+d.from+'"]');const img=d.cell?.querySelector('.piece');if(!img){cancelDrag();return;}const r=img.getBoundingClientRect();d.ghost=img.cloneNode();d.ghost.className='drag-ghost';d.ghost.style.width=r.width+'px';d.ghost.style.height=r.height+'px';d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';document.body.append(d.ghost);d.cell.classList.add('drag-source');d.active=true;dragBoard.setPointerCapture(e.pointerId);}e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';clearDragHighlights();const target=dragSquare(e);if(target&&(drag.isPremove?premovePossible(drag.from,target.dataset.square):state.legal.some(m=>m.slice(0,4)===drag.from+target.dataset.square)))target.classList.add('drag-hover');});
dragBoard.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;if(!d.active){cancelDrag();return;}const target=dragSquare(e),to=target?.dataset.square;drag=null;suppressClickUntil=performance.now()+350;if(d.isPremove){if(to&&queuePremoveMove(d.from,to)){cleanupDragVisual(d);}else{clearPremove();clearDragHighlights();if(dragBoard.hasPointerCapture(d.id))dragBoard.releasePointerCapture(d.id);animateIllegalDrop(d);}return;}if(to&&state.legal.some(m=>m.slice(0,4)===d.from+to)){cleanupDragVisual(d);dropOrigin={from:d.from,to,x:e.clientX,y:e.clientY,time:Date.now()};selected=d.from;click(to);}else{selected=d.from;clearDragHighlights();if(dragBoard.hasPointerCapture(d.id))dragBoard.releasePointerCapture(d.id);animateIllegalDrop(d);}});
dragBoard.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppressClickUntil){e.stopImmediatePropagation();e.preventDefault();}},true);
dragBoard.addEventListener('pointercancel',cancelDrag);dragBoard.addEventListener('lostpointercapture',cancelDrag);window.addEventListener('blur',cancelDrag);window.addEventListener('pointerup',e=>{if(drag&&!drag.active&&e.pointerId===drag.id)cancelDrag();});
