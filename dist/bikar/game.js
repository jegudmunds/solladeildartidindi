import {teams} from './teams.js';
import {ClubSelector} from './selector.js';
import {Match} from './match.js';
import {drawStadium} from './stadium.js';
import {ArcadeAudio} from './sound.js';

const el=id=>document.getElementById(id);
const field=el('field');
const picker=new ClubSelector(prepare);
const audio=new ArcadeAudio();
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const keys=new Set(), touch={x:0,y:0};
const stages=['Átta liða úrslit','Undanúrslit','Úrslitaleikur'];
let game, paused=false, cup=false, opponents=[], round=0, muted=false, callUntil=0;
let lastTime=0, accumulator=0, padPointer=null, audioActivated=false;
let pendingAction=null;
const actionPresses=new Map();
const clockText=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');

function call(text,seconds=1.8) {
  if (el('play-call').textContent!==text)el('play-call').textContent=text;
  callUntil=(game?.now||0)+seconds;
}
function message(title,note='',action='') {
  el('overlay').hidden=!title;
  el('overlay-title').textContent=title;
  el('overlay-note').textContent=note;
  el('overlay-action').textContent=action;
  el('overlay-action').hidden=!action;
  el('overlay-teams').hidden=!action;
}
function mode() {return document.querySelector('input[name="mode"]:checked').value;}
function shuffled(items) {
  const a=[...items];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
function chooseCupOpponents() {
  opponents=shuffled(teams.filter(t=>t!==picker.home)).slice(0,3);
  round=0;picker.away=opponents[0];
}
function board() {
  const [h,a]=game.teams;
  el('home-code').textContent=h.code;el('away-code').textContent=a.code;
  el('color-home').style.backgroundColor=h.kit;el('color-away').style.backgroundColor=a.kit;
  el('score-home').textContent=game.score[0];el('score-away').textContent=game.score[1];
  el('clock').textContent=game.golden?'GM':clockText(Math.ceil(game.clock));
  const fixture=cup ? stages[round] : 'Stakur leikur';
  el('stage').textContent=game.golden ? 'Gullmark' : fixture+' · '+game.half+'. hálfleikur';
  el('special-meter').textContent='Sérskot '+game.specials[0]+'/5';
}
function prepare(redrawDraw) {
  cup=mode()==='cup';
  if(cup && redrawDraw)chooseCupOpponents();
  picker.render(cup);
  el('rules').textContent=cup?'Vinna þarf þrjá leiki til að lyfta bikarnum. Sé staðan jöfn eftir 90 sekúndur vinnur það lið sem skorar næsta mark.':'Hvor hálfleikur er 45 sekúndur.';
  game=new Match(picker.home,picker.away,onEvent);
  board();drawStadium(field,game,0);
}
function clearInput() {
  keys.clear();touch.x=touch.y=0;padPointer=null;
  cancelPending();actionPresses.clear();
  document.querySelectorAll('.touch-controls .on').forEach(b=>b.classList.remove('on'));
}
function setup() {
  paused=false;picker.side='home';el('options').disabled=false;
  document.body.classList.remove('in-match');
  el('start').hidden=false;el('start').textContent='Hefja leik';
  el('pause').disabled=true;el('pause').textContent='Hlé';
  el('overlay').hidden=true;el('overlay-action').hidden=true;
  document.querySelector('.touch-controls').hidden=true;
  audio.pause();prepare(true);clearInput();call('Þú sækir til hægri.');
  if(audioActivated && !document.hidden)audio.start('menu',true);
}
function start() {
  if(game.phase!=='ready')return;
  paused=false;clearInput();board();message('');
  el('options').disabled=true;el('start').hidden=true;
  document.body.classList.add('in-match');
  el('pause').disabled=false;el('pause').textContent='Hlé';
  document.querySelector('.touch-controls').hidden=false;
  lastTime=0;accumulator=0;audioActivated=true;audio.start(cup?'cup':'match',true);game.start(cup);
  showSound();
  call('Þú átt upphafsspyrnuna og sækir til hægri!',2.6);
  field.focus({preventScroll:true});
  if(window.matchMedia('(max-width:800px), (max-height:550px)').matches)
    el('arena-top').scrollIntoView({block:'start'});
}
function togglePause() {
  if(!['playing','goal'].includes(game.phase))return;
  paused=!paused;clearInput();lastTime=0;accumulator=0;
  el('pause').textContent=paused?'Halda áfram':'Hlé';
  if(paused){audio.pause();message('Leikhlé','','Halda áfram');}
  else{
    audio.start();
    if(game.phase==='goal')goalMessage();else message('');
    field.focus({preventScroll:true});
  }
}
function goalMessage() {
  const scoring=1-game.nextSide;
  message('Mark!',game.teams[scoring].name+' · '+game.score.join(' – '));
}
function resultAction() {
  if(paused){togglePause();return;}
  if(game.phase==='halftime'){
    clearInput();lastTime=0;accumulator=0;
    message('');el('pause').disabled=false;
    audio.start(cup?'cup':'match',true);
    game.secondHalf();board();call('Seinni hálfleikur! Mótherjinn á upphafsspyrnuna.',2.6);
    field.focus({preventScroll:true});return;
  }
  if(game.phase!=='ended')return;
  if(cup && game.score[0]>game.score[1] && round<2){
    round++;picker.away=opponents[round];prepare(false);start();
  }else if(cup){
    setup();
  }else{
    prepare(false);start();
  }
}
function onEvent(type,side) {
  if(type==='halftime'){
    clearInput();board();audio.pause();audio.effect('end');
    message('Hálfleikur',game.teams[0].name+' '+game.score.join(' – ')+' '+game.teams[1].name,'Hefja seinni hálfleik');
    el('pause').disabled=true;el('overlay-action').focus({preventScroll:true});return;
  }
  if(type==='end'){
    audio.pause();
    const won=game.score[0]>game.score[1], tied=game.score[0]===game.score[1];
    audio.effect(won?'win':tied?'draw':'loss');
    const title=cup&&won&&round===2?'Bikarinn er þinn!':won?'Sigur!':tied?'Jafntefli':'Leik lokið';
    const next=cup?(won && round<2?'Næsti leikur':'Ný bikarkeppni'):'Spila aftur';
    message(title,game.teams[0].name+' '+game.score.join(' – ')+' '+game.teams[1].name,next);
    call(title,99);board();clearInput();el('pause').disabled=true;
    return;
  }
  if(type==='goal'){clearInput();audio.effect('goal');board();goalMessage();call(side===0?'Þú skorar!':'Mótherjinn skorar!',1.5);return;}
  if(type==='kickoff'){message('');call('Leikur hafinn að nýju.',1);return;}
  if(type==='extra'){audio.start('urgent');audio.effect('whistle');call('Framlenging! Næsta mark ræður úrslitum.',3);board();return;}
  if(type==='steal')return;
  if(type==='empty'){call('Sérskotin eru búin.',1.2);return;}
  audio.effect(type);
  if(type==='power'){
    const t=game.teams[game.players[game.ball.kicker].side];
    board();call(t.shotName+'!',1.25);
  }
}
function vector() {
  let x=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))+touch.x;
  let y=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))+touch.y;
  const d=Math.max(1,Math.hypot(x,y));return {x:x/d,y:y/d};
}
const screenButtons=document.querySelectorAll('[data-fullscreen]');
let expandedInWindow=false, wasNativeFullscreen=false, resizingOnly=false;
function returnToTeams(){
  if(game.phase==='ready')return;
  setup();
  expandedInWindow=false;
  if(document.fullscreenElement)document.exitFullscreen().catch(syncScreen);
  syncScreen();
  el('home-card').querySelector('button').focus();
}

function syncScreen(){
  const full=Boolean(document.fullscreenElement) || expandedInWindow;
  document.body.classList.toggle('screen-mode',full);
  for(const button of screenButtons){
    button.textContent=full?'Minnka skjá':'Heilskjár';
    button.setAttribute('aria-pressed',String(full));
  }
}
async function toggleScreen(){
  if(document.fullscreenElement) {
    resizingOnly=true;
    try { await document.exitFullscreen(); }
    catch { resizingOnly=false; }
  } else if(expandedInWindow){
    expandedInWindow=false;
  } else {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // Embedded frames and some mobile browsers only support a viewport-sized arena.
      expandedInWindow=true;
    }
  }
  syncScreen();
  if(live()) field.focus({preventScroll:true});
}
screenButtons.forEach(button=>button.addEventListener('click',toggleScreen));
document.addEventListener('fullscreenchange',()=>{
  const native=Boolean(document.fullscreenElement);
  if(wasNativeFullscreen && !native && !resizingOnly) returnToTeams();
  wasNativeFullscreen=native;
  resizingOnly=false;
  syncScreen();
});

function live(){return !paused && game.phase==='playing';}
function fieldStatus(){
  const owner=game.players[game.ball.owner];
  const homeBall=owner?.side===0;
  const incoming=game.ball.receiver===game.active && game.ball.z>1;
  const a=homeBall?'Jarðsending':'Skipta';
  const q=homeBall || incoming?'Há sending':'Öxl í öxl';
  const s=homeBall?'Skot':'Rennitækling';
  if(el('touch-q-label').textContent!==q)el('touch-q-label').textContent=q;
  if(el('touch-a-label').textContent!==a)el('touch-a-label').textContent=a;
  if(el('touch-s-label').textContent!==s)el('touch-s-label').textContent=s;
  if(game.now>callUntil){
    const player=game.players[game.active].name;
    const text=homeBall ? player+' er með boltann.' : player+' · A til að skipta um leikmann.';
    call(text,.4);
  }
}
let prevClock;
function frame(time){
  if(!paused && (game.phase==='playing'||game.phase==='goal')){
    accumulator+=lastTime?Math.min(.10,(time-lastTime)/1000):0;
    while(accumulator>=1/60){game.tick(1/60,vector(),reducedMotion.matches);accumulator-=1/60;}
    drawStadium(field,game,game.now);
    if(live())fieldStatus();
    const clock=game.golden?'GM':clockText(Math.ceil(game.clock));
    if(prevClock!==clock){
      el('clock').textContent=clock;prevClock=clock;
      if(live() && game.half===2 && !game.golden && clock==='0:15') audio.start('urgent');
    }
  }
  lastTime=time;requestAnimationFrame(frame);
}
document.querySelectorAll('[name=mode]').forEach(b=>b.addEventListener('change',()=>prepare(true)));
el('start').addEventListener('click',start);
el('pause').addEventListener('click',togglePause);
el('overlay-action').addEventListener('click',resultAction);
for(const id of ['new-game','overlay-teams']) el(id).addEventListener('click',returnToTeams);
function showSound(){
  audio.setMuted(muted);el('sound').textContent=muted?'Hljóð af':'Hljóð á';
  el('menu-sound').textContent=muted||!audioActivated?'Spila tónlist':'Slökkva á hljóði';
  el('sound').setAttribute('aria-pressed',String(!muted));
}
try{muted=localStorage.getItem('sollubikar-mute')==='1';}catch{}
function toggleSound(){
  if(game.phase==='ready' && !audioActivated){audioActivated=true;muted=false;}
  else muted=!muted;
  showSound();
  try{localStorage.setItem('sollubikar-mute',muted?'1':'0');}catch{}
  if(!muted && game.phase==='ready')audio.start('menu');
  else if(!muted && !paused && ['goal','playing'].includes(game.phase))audio.start();
}
el('sound').addEventListener('click',toggleSound);
el('menu-sound').addEventListener('click',toggleSound);
el('options').addEventListener('click',()=>{
  if(game.phase==='ready' && !muted){
    audioActivated=true;audio.start('menu');showSound();
  }
});
function cancelPending(){
  if(pendingAction)window.clearTimeout(pendingAction.timer);
  pendingAction=null;
}
function flushAction(){
  if(!pendingAction)return;
  const {action}=pendingAction;
  cancelPending();
  if(live())game.action(action,vector());
}
// A brief chord window lets either key land first; quick single taps fire on release.
function pressAction(token,action){
  if(!live() || actionPresses.has(token))return;
  actionPresses.set(token,action);
  if(action==='q' || action==='w'){
    flushAction();game.action(action,vector());return;
  }
  if(pendingAction && pendingAction.action!==action){
    cancelPending();game.action('both',vector());return;
  }
  if(pendingAction)return;
  pendingAction={token,action,timer:window.setTimeout(flushAction,85)};
}
function releaseAction(token,cancelled){
  actionPresses.delete(token);
  if(pendingAction?.token===token){
    if(cancelled)cancelPending();else flushAction();
  }
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape' && game.phase!=='ready'){
    e.preventDefault();if(!e.repeat)returnToTeams();return;
  }
  if(e.code==='KeyF' || (e.key==='Escape' && expandedInWindow)){
    e.preventDefault();
    if(!e.repeat) toggleScreen();
    return;
  }
  if(e.code==='KeyP' && ['goal','playing'].includes(game.phase)){
    e.preventDefault();if(!e.repeat)togglePause();return;
  }
  if(!live() || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyS','KeyQ','KeyW'].includes(e.code))return;
  e.preventDefault();keys.add(e.code);
  if(e.repeat)return;
  if(e.code.startsWith('Key'))pressAction(e.code,e.code.slice(3).toLowerCase());
});
window.addEventListener('keyup',e=>{
  keys.delete(e.code);releaseAction(e.code,false);
});
function onLeave(){
  if(!paused && ['playing','goal'].includes(game.phase))togglePause();
  else audio.pause();
}
function resumeMenuMusic(){
  if(game.phase==='ready' && audioActivated && !muted && !document.hidden)audio.start('menu');
}
window.addEventListener('blur',onLeave);
window.addEventListener('focus',resumeMenuMusic);
document.addEventListener('visibilitychange',()=>{if(document.hidden)onLeave();else resumeMenuMusic();});

const pad=el('dpad');
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function padAt(e){
  const r=pad.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  touch.x=Math.abs(x)>.14?Math.sign(x):0;touch.y=Math.abs(y)>.14?Math.sign(y):0;
  for(const b of pad.querySelectorAll('button')){
    const [dx,dy]=directions[b.dataset.dir];
    b.classList.toggle('on',dx!==0?dx===touch.x:dy===touch.y);
  }
}
pad.addEventListener('pointerdown',e=>{
  if(!live()||padPointer!==null)return;
  e.preventDefault();padPointer=e.pointerId;pad.setPointerCapture(e.pointerId);padAt(e);
});
pad.addEventListener('pointermove',e=>{if(e.pointerId===padPointer)padAt(e);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,e=>{
  if(e.pointerId!==padPointer)return;
  padPointer=null;touch.x=touch.y=0;pad.querySelectorAll('.on').forEach(b=>b.classList.remove('on'));
});
for(const action of ['a','s','q','w']){
  const button=el('touch-'+action);
  button.addEventListener('pointerdown',e=>{
    if(!live())return;
    e.preventDefault();button.setPointerCapture(e.pointerId);button.classList.add('on');
    pressAction(e.pointerId,action);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{
    button.classList.remove('on');releaseAction(e.pointerId,type!=='pointerup');
  });
  button.addEventListener('click',e=>{
    if(e.detail===0 && live())game.action(action,vector());
  });
}
showSound();setup();requestAnimationFrame(frame);
