
(function(){
'use strict';
const all=window.XessLessons,dialog=$('learningDialog'),board=$('lessonBoard');
const categories=['Todas','Fundamentos','Aberturas','Táticas','Estratégia','Finais'],symbols={Fundamentos:'N',Aberturas:'B',Táticas:'Q',Estratégia:'R',Finais:'K'};
let category='Todas',lesson=null,tab='study',step=0,selected=-1,position=null,shown=false,solved=false,showHint=false,score=0,complete=false,returnPath='/',attempts=0,firstTry=0,lastKey='';
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
function storageKey(){return 'xess-academy-v1:'+String(window.currentProfile?.nickname||'guest').toLowerCase();}
function progress(){try{return JSON.parse(localStorage.getItem(storageKey())||'{}')||{};}catch{return {};}}
function saveCompletion(){const p=progress();p[lesson.id]={done:true,firstTry:Math.max(firstTry,p[lesson.id]?.firstTry||0)};try{localStorage.setItem(storageKey(),JSON.stringify(p));}catch{}}
function catalog(){
 const p=progress(),done=all.filter(l=>p[l.id]?.done).length;
 $('learningProgressText').textContent=done+' de '+all.length+' aulas concluídas';$('learningProgressBar').style.width=100*done/all.length+'%';$('learningContinue').textContent=done?'Continuar aprendendo':'Começar a aprender';
 const list=$('learningCategories');list.replaceChildren();for(const c of categories){const b=node('button','learning-category',c);b.type='button';b.setAttribute('aria-pressed',String(c===category));b.onclick=()=>{category=c;catalog();};list.append(b);}
 const host=$('learningCatalog'),norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),q=norm($('learningSearch').value.trim());host.replaceChildren();
 const matches=l=>(category==='Todas'||category===l.category)&&(!q||norm(l.title+' '+l.subtitle+' '+l.category+' '+l.description).includes(q));
 for(const cat of categories.slice(1)){const lessons=all.filter(l=>l.category===cat&&matches(l));if(!lessons.length)continue;const section=node('section','learning-group'),title=node('h3','',cat),grid=node('div','learning-card-grid');title.append(node('small','',lessons.length+' '+(lessons.length===1?'aula':'aulas')));section.append(title,grid);for(const l of lessons){const b=node('button','learning-card');b.type='button';const pic=node('span','learning-card-art');pic.append(pieceImg(symbols[l.category]||'N'));const copy=node('span','learning-card-copy');copy.append(node('small','learning-card-level',l.level),node('strong','',l.title),node('span','learning-card-subtitle',l.subtitle),node('small','learning-card-count',p[l.id]?.done?'✓ Concluída · '+p[l.id].firstTry+'/10 na primeira tentativa':'Aula + 10 desafios'));b.append(pic,copy,node('span','learning-chevron','›'));b.onclick=()=>openLesson(l);grid.append(b);}host.append(section);}
 if(!host.childElementCount)host.append(node('p','learning-empty','Nenhuma aula encontrada.'));
}
function home(){XessCoach.stop();lesson=null;$('learningHome').hidden=false;$('learningLesson').hidden=true;catalog();dialog.scrollTop=0;}
window.openLearning=function(){if(dialog.open){home();return;}returnPath=location.pathname==='/treinar'?'/'+location.search:location.pathname+location.search;dialog.showModal();if(location.pathname!=='/treinar')history.replaceState(history.state,'','/treinar'+location.search);home();};
function openLesson(l){lesson=l;$('learningHome').hidden=true;$('learningLesson').hidden=false;$('lessonCategory').textContent=l.category+' · '+l.level;$('lessonTitle').textContent=l.title;$('lessonSubtitle').textContent=l.subtitle;$('lessonGoalsList').replaceChildren(...l.goals.map(g=>node('li','',g)));setTab('study');dialog.scrollTop=0;}
function setTab(mode){tab=mode;step=0;score=0;firstTry=0;complete=false;loadStep();}
const current=()=>tab==='study'?lesson.demo[step]:lesson.exercises[step];
function loadStep(){XessCoach.stop();selected=-1;shown=false;solved=false;showHint=false;attempts=0;lastKey='';position=current().g;$('lessonFeedback').textContent='';$('lessonFeedback').className='';$('lessonPromotion').hidden=true;render();const cur=current();const intro=tab==='study'&&step===0?XessCoach.phrase()+' '+lesson.description+' ':'';XessCoach.message(intro+(tab==='study'?XessCoach.explain(cur.g,cur.key,cur.note):cur.prompt+' '+(lesson.opening?'Lembre-se da variante que estudamos.':'Procure o lance que realiza o objetivo.')));}
function moveText(g,k){const m=C.legal(g).find(m=>C.key(m)===k);return m?g.full+(g.t===1?'. ':'... ')+C.san(g,m):k;}
function feedback(text,kind='',speech=text){const el=$('lessonFeedback');el.textContent=text;el.className=kind?'learning-feedback '+kind:'';if(speech)XessCoach.message(speech);}
function render(){
 if(!lesson)return;const cur=current(),studyMode=tab==='study',count=studyMode?lesson.demo.length:10,legal=C.legal(position);
 $('lessonStudyTab').setAttribute('aria-pressed',String(studyMode));$('lessonPracticeTab').setAttribute('aria-pressed',String(!studyMode));$('lessonStep').textContent=studyMode?'Passo '+(step+1)+' de '+count:'Desafio '+(step+1)+' de 10';$('lessonScore').textContent=studyMode?'Demonstração':score+'/10 resolvidos';$('lessonProgress').style.width=(studyMode?(step+(shown?1:0))/count:score/10)*100+'%';
 $('lessonTurn').textContent=complete?'Treino concluído':(position.t===1?'Brancas':'Pretas')+' jogam';
 $('lessonPrompt').textContent=studyMode?moveText(cur.g,cur.key):cur.prompt;
 $('lessonIntro').textContent=studyMode?lesson.description:'';$('lessonIntro').hidden=!studyMode;$('lessonExplanation').textContent=studyMode?cur.note:solved?cur.note:(lesson.opening?'Reproduza a variante ensinada. Outros lances legais podem existir.':'Selecione a peça e faça o lance que atende ao objetivo.');
 $('lessonGoals').hidden=!studyMode;$('lessonFinish').hidden=!complete;
 const key=lastKey||(studyMode?cur.key:cur.keys[0]);
 boardSquares(board,Array.from({length:64},(_,i)=>position.b[(i>>3)*16+(i&7)]),1,click,selected===-1?'':C.sq(selected),legal.map(C.key));decoratePracticeBoard(board,1);
 if(shown||solved){for(const sq of [key.slice(0,2),key.slice(2,4)])board.querySelector('[data-square="'+sq+'"]')?.classList.add('last');}
 else if(studyMode||showHint){board.querySelector('[data-square="'+key.slice(0,2)+'"]')?.classList.add('learning-hint-source');if(studyMode)board.querySelector('[data-square="'+key.slice(2,4)+'"]')?.classList.add('learning-hint-target');}
 $('lessonPrevious').disabled=!studyMode||step===0&&!shown;$('lessonHint').hidden=studyMode||complete;$('lessonHint').disabled=solved;
 $('lessonNext').disabled=complete||!studyMode&&!solved;$('lessonNext').textContent=studyMode?(!shown?'Demonstrar lance':step===count-1?'Começar desafios ›':'Próximo passo ›'):step===9?'Concluir aula':'Próximo desafio ›';
}
function play(key){if(complete||shown&&tab==='study'||solved)return;const cur=current(),m=C.legal(position).find(m=>C.key(m)===key);if(!m)return;$('lessonPromotion').hidden=true;selected=-1;
 if(tab==='study'){if(key!==cur.key){feedback('Experimente o lance indicado na aula.','info');render();return;}position=C.apply(position,m);shown=true;lastKey=key;feedback('Lance demonstrado.','correct',XessCoach.explain(cur.g,key,cur.note));render();return;}
 if(!cur.keys.includes(key)){attempts++;feedback('Esse lance é legal, mas não corresponde ao objetivo. Tente novamente.','incorrect',lesson.opening?'Esse lance é legal, mas não é o movimento da variante que estamos estudando. Lembre-se do plano da abertura e tente novamente.':'O lance é permitido, mas ainda não realiza o objetivo do exercício. Observe a posição e tente outra ideia.');render();return;}
 position=C.apply(position,m);lastKey=key;solved=true;score++;if(attempts===0&&!showHint)firstTry++;feedback('✓ Correto! '+cur.note,'correct','Muito bem! '+XessCoach.explain(cur.g,key,cur.note));render();
}
function click(i){if(complete||solved||shown||!$('lessonPromotion').hidden)return;const sq=(i>>3)*16+(i&7),g=position;if(C.side(g.b[sq])===g.t){selected=selected===sq?-1:sq;render();return;}const choices=C.legal(g).filter(m=>m[0]===selected&&m[1]===sq);if(choices.length===1)play(C.key(choices[0]));else if(choices.length>1){const root=$('lessonPromotion');root.replaceChildren(node('strong','','Escolha a promoção'));for(const m of choices){const b=node('button','secondary');b.type='button';b.setAttribute('aria-label',({q:'Dama',r:'Torre',b:'Bispo',n:'Cavalo'})[m[2]]);b.append(pieceImg(g.t===1?m[2].toUpperCase():m[2]));b.onclick=()=>play(C.key(m));root.append(b);}const cancel=node('button','secondary','Cancelar');cancel.onclick=()=>root.hidden=true;root.append(cancel);root.hidden=false;}else if(selected!==-1){if(tab==='practice')attempts++;feedback('Lance ilegal. Escolha uma das casas disponíveis.','incorrect');}}
$('lessonNext').onclick=()=>{if(tab==='study'){if(!shown){play(current().key);return;}if(step===lesson.demo.length-1){setTab('practice');return;}step++;loadStep();}else if(solved){if(step<9){step++;loadStep();}else{complete=true;saveCompletion();feedback('Parabéns! '+firstTry+' de 10 sem erros ou dicas na primeira tentativa.','correct');render();}}};
$('lessonPrevious').onclick=()=>{if(tab!=='study')return;if(shown){loadStep();return;}if(step>0){step--;loadStep();}};
$('lessonHint').onclick=()=>{if(tab!=='practice'||solved)return;showHint=true;feedback(current().hint,'info');render();};
$('lessonStudyTab').onclick=()=>{if(tab!=='study')setTab('study');};$('lessonPracticeTab').onclick=()=>{if(tab!=='practice')setTab('practice');};
$('learningClose').onclick=()=>dialog.close();$('learningBack').onclick=home;$('lessonAnother').onclick=home;$('learningSearch').oninput=catalog;$('learningContinue').onclick=()=>{const p=progress();const ordered=categories.slice(1).flatMap(cat=>all.filter(l=>l.category===cat));openLesson(ordered.find(l=>!p[l.id]?.done)||ordered[0]);};
$('learnFree').onclick=()=>openPracticeMode('free');$('learnCustom').onclick=()=>openPracticeMode('custom');$('lessonAppearance').onclick=()=>{XessCoach.stop();openBoardSettings();};
$('settingsDialog').addEventListener('close',()=>{if(dialog.open&&lesson)render();});
$('trainingDialog').addEventListener('close',()=>{if(dialog.open&&!lesson)catalog();});
dialog.addEventListener('close',()=>{XessCoach.stop();if(location.pathname==='/treinar')history.replaceState(history.state,'',returnPath);});
addTrainingNavigation(dialog);
$('learningHeroPiece').append(pieceImg('N'));$('learningHeroPiece2').append(pieceImg('q'));
document.addEventListener('DOMContentLoaded',()=>{if(location.pathname==='/treinar')openLearning();});
})();
