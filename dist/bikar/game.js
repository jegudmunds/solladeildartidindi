import {teams} from './teams.js';
import {ClubSelector} from './selector.js';
import {Match} from './match.js';
import {drawStadium} from './stadium.js';
import {ArcadeAudio} from './sound.js';

const el=id=>document.getElementById(id);
const field=el('field');
const picker=new ClubSelector(prepare);
const audio=new ArcadeAudio();
const keys=new Set(), touch={x:0,y:0};
const stages=['Átta liða úrslit','Undanúrslit','Úrslitaleikur'];
let game, paused=false, cup=false, opponents=[], round=0, muted=false, callUntil=0;
let lastTime=0, accumulator=0, shotPointer=null, padPointer=null;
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
  el('stage').textContent=game.golden?'Gullmark':cup?stages[round]:'Stakur leikur';
}
function prepare(redrawDraw) {
  cup=mode()==='cup';
  if(cup && redrawDraw)chooseCupOpponents();
  picker.render(cup);
  el('rules').textContent=cup?'Vinna þarf þrjá leiki til að lyfta bikarnum. Sé staðan jöfn eftir 90 sekúndur vinnur það lið sem skorar næsta mark.':'Leikið er í 90 sekúndur.';
  game=new Match(picker.home,picker.away,onEvent);
  board();drawStadium(field,game,0);
}
function clearInput() {
  keys.clear();touch.x=touch.y=0;shotPointer=null;padPointer=null;
  game.charge=null;
  document.querySelectorAll('.touch-controls .on').forEach(b=>b.classList.remove('on'));
}
function setup() {
  paused=false;picker.side='home';el('options').disabled=false;
  document.body.classList.remove('in-match');
  el('start').hidden=false;el('start').textContent='Hefja leik';el('new-game').hidden=true;
  el('pause').disabled=true;el('pause').textContent='Hlé';
  el('overlay').hidden=true;el('overlay-action').hidden=true;
  document.querySelector('.touch-controls').hidden=true;
  audio.pause();prepare(true);clearInput();call('Þú sækir til hægri.');
}
function start() {
  if(game.phase!=='ready')return;
  paused=false;clearInput();board();message('');
  el('options').disabled=true;el('start').hidden=true;el('new-game').hidden=true;
  document.body.classList.add('in-match');
  el('pause').disabled=false;el('pause').textContent='Hlé';
  document.querySelector('.touch-controls').hidden=false;
  lastTime=0;accumulator=0;audio.start();game.start(cup);
  call('Þú átt upphafsspyrnuna og sækir til hægri!',2.6);
  field.focus({preventScroll:true});
  if(window.matchMedia('(max-width:800px), (max-height:550px)').matches)
    el('arena-top').scrollIntoView({block:'start'});
}
function togglePause() {
  if(!['playing','goal'].includes(game.phase))return;
  paused=!paused;clearInput();lastTime=0;accumulator=0;
  el('pause').textContent=paused?'Halda áfram':'Hlé';
  el('new-game').hidden=!paused;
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
  if(type==='end'){
    audio.pause();
    // The whistle can ring out after the music stops.
    audio.effect('end');
    const won=game.score[0]>game.score[1], tied=game.score[0]===game.score[1];
    const title=cup&&won&&round===2?'Bikarinn er þinn!':won?'Sigur!':tied?'Jafntefli':'Leik lokið';
    const next=cup?(won && round<2?'Næsti leikur':'Ný bikarkeppni'):'Spila aftur';
    message(title,game.teams[0].name+' '+game.score.join(' – ')+' '+game.teams[1].name,next);
    call(title,99);board();clearInput();el('pause').disabled=true;el('new-game').hidden=false;
    return;
  }
  if(type==='goal'){audio.effect('goal');board();goalMessage();call(side===0?'Þú skorar!':'Mótherjinn skorar!',1.5);return;}
  if(type==='kickoff'){message('');call('Leikur hafinn að nýju.',1);return;}
  if(type==='extra'){audio.effect('whistle');call('Framlenging! Næsta mark ræður úrslitum.',3);board();return;}
  if(type==='steal')return;
  audio.effect(type);
  if(type==='power'){
    const t=game.teams[game.players[game.ball.kicker].side];
    call(t.shotName+'!',1.25);
  }
}
function vector() {
  let x=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))+touch.x;
  let y=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))+touch.y;
  const d=Math.max(1,Math.hypot(x,y));return {x:x/d,y:y/d};
}
function live(){return !paused && game.phase==='playing';}
function fieldStatus(){
  const attack=game.ball.owner===game.active;
  const a=attack?'Senda':'Skipta', s=attack?'Skjóta':'Tækla';
  if(el('touch-a-label').textContent!==a)el('touch-a-label').textContent=a;
  if(el('touch-s-label').textContent!==s)el('touch-s-label').textContent=s;
  if(game.charge && game.now-game.charge.at>=.36){
    call(game.teams[0].shotName+'! Slepptu S til að skjóta.',.18);
  }else if(game.now>callUntil){
    call(attack?game.players[game.active].name+' er með boltann.':game.ball.owner===null?'Laus bolti!':'Í vörn. Ýttu á A til að skipta um mann.',.3);
  }
}
let prevClock;
function frame(time){
  if(!paused && (game.phase==='playing'||game.phase==='goal')){
    accumulator+=lastTime?Math.min(.10,(time-lastTime)/1000):0;
    while(accumulator>=1/60){game.tick(1/60,vector());accumulator-=1/60;}
    drawStadium(field,game,game.now);
    if(live())fieldStatus();
    const clock=game.golden?'GM':clockText(Math.ceil(game.clock));
    if(prevClock!==clock){el('clock').textContent=clock;prevClock=clock;}
  }
  lastTime=time;requestAnimationFrame(frame);
}
document.querySelectorAll('[name=mode]').forEach(b=>b.addEventListener('change',()=>prepare(true)));
el('start').addEventListener('click',start);
el('pause').addEventListener('click',togglePause);
el('overlay-action').addEventListener('click',resultAction);
el('new-game').addEventListener('click',()=>{setup();el('home-card').querySelector('button').focus();});
function showSound(){
  audio.setMuted(muted);el('sound').textContent=muted?'Hljóð af':'Hljóð á';
  el('sound').setAttribute('aria-pressed',String(!muted));
}
try{muted=localStorage.getItem('sollubikar-mute')==='1';}catch{}
el('sound').addEventListener('click',()=>{
  muted=!muted;showSound();
  try{localStorage.setItem('sollubikar-mute',muted?'1':'0');}catch{}
  if(!muted && !paused && ['goal','playing'].includes(game.phase))audio.start();
});
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if((e.key==='Escape'||e.code==='KeyP') && ['goal','playing'].includes(game.phase)){
    e.preventDefault();if(!e.repeat)togglePause();return;
  }
  if(!live() || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyS'].includes(e.code))return;
  e.preventDefault();keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='KeyA')game.actionA(vector());
  if(e.code==='KeyS')game.pressS();
});
window.addEventListener('keyup',e=>{
  if(keys.delete(e.code) && live() && e.code==='KeyS')game.releaseS(vector());
});
function onLeave(){if(!paused && ['playing','goal'].includes(game.phase))togglePause();}
window.addEventListener('blur',onLeave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)onLeave();});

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
for(const id of ['touch-a','touch-s']){
  const button=el(id);
  button.addEventListener('pointerdown',e=>{
    if(!live())return;
    e.preventDefault();button.setPointerCapture(e.pointerId);button.classList.add('on');
    if(id==='touch-a')game.actionA(vector());
    else if(shotPointer===null){shotPointer=e.pointerId;game.pressS();}
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{
    button.classList.remove('on');
    if(id==='touch-s'&&e.pointerId===shotPointer){
      shotPointer=null;
      if(type==='pointerup'&&live())game.releaseS(vector());else game.charge=null;
    }
  });
  button.addEventListener('click',e=>{
    if(e.detail!==0||!live())return;
    if(id==='touch-a')game.actionA(vector());else{game.pressS();game.releaseS(vector());}
  });
}
showSound();setup();requestAnimationFrame(frame);
