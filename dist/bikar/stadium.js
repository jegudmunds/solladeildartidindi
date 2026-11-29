import {drawKit} from './kits.js';
import {drawSignature} from './shot-fx.js';
import {drawTackleAttempt,drawTackleFX,drawTackleCaption} from './tackle-fx.js';

// The pitch and terrace are fixed pixel scenery. Only the pennants, ball and
// footballers need to be repainted at game speed.
const renderers = new WeakMap();
const WIDTH = 640, HEIGHT = 360;
// Scale the same pixel grid in both directions for the touchline camera.
const VIEW_WIDTH = 400, VIEW_HEIGHT = 225;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const INK = '#162937';
const CONTROL_COLOR = '#ff66ce';
const CHALK = '#d4edb9';
const faces = [
  ['#ffc690', '#d4805f', '#49333a'],
  ['#dba476', '#a96851', '#382c31'],
  ['#a96948', '#804a41', '#32282c'],
  ['#edb28a', '#ba6e58', '#79482f'],
  ['#b77e58', '#925442', '#382c31'],
  ['#f5c099', '#c58b6a', '#a5753d']
];

function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function slope(c, x1, y1, x2, y2, color, weight = 1) {
  const dx = x2 - x1, dy = y2 - y1;
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 0; i <= n; i++) rect(c, x1 + dx*i/n, y1 + dy*i/n, weight, weight, color);
}

// Ring drawn on an integer grid to keep the same stepped edges as the kits.
function arc(c, x, y, rx, ry, start, end, color) {
  let lastX = x + Math.round(Math.cos(start) * rx);
  let lastY = y + Math.round(Math.sin(start) * ry);
  const steps = Math.ceil((end-start)*Math.max(rx,ry));
  for (let i = 1; i <= steps; i++) {
    const a = start + (end-start)*i/steps;
    const nx = x + Math.round(Math.cos(a)*rx), ny = y + Math.round(Math.sin(a)*ry);
    if (nx !== lastX || ny !== lastY) slope(c,lastX,lastY,nx,ny,color,2);
    lastX = nx; lastY = ny;
  }
}

function net(c, left) {
  c.save();
  if (!left) { c.translate(640,0); c.scale(-1,1); }
  // The tapered net sits entirely behind the line where goals are scored.
  c.fillStyle = '#315a57';
  c.beginPath(); c.moveTo(32,160); c.lineTo(15,165); c.lineTo(15,216);
  c.lineTo(32,222); c.closePath(); c.fill();
  for (let i = 0; i <= 8; i++) {
    slope(c,15,165 + 6*i,31,160 + 7*i,'#84ae9b');
  }
  for (let i = 0; i < 4; i++) {
    const x=15+i*5, top=165-i, bottom=216+i;
    rect(c,x,top,1,bottom-top,'#a7c8ae');
  }
  rect(c,14,164,2,54,'#c5d7be');
  slope(c,14,164,31,159,'#e4ead3',2);
  slope(c,14,216,31,221,'#e4ead3',2);
  rect(c,30,158,3,67,'#253d45');
  rect(c,31,158,2,65,'#fff9d9');
  rect(c,29,158,5,3,'#fffae0');
  rect(c,29,220,5,3,'#fffae0');
  c.restore();
}

function background(canvas) {
  const layer = canvas.ownerDocument.createElement('canvas');
  layer.width=640; layer.height=360;
  const c=layer.getContext('2d');
  c.imageSmoothingEnabled=false;
  rect(c,0,0,640,360,'#173941');
  // One repeatable afternoon crowd with a different scarf in each section.
  let seed=7159;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const coats=['#e6715f','#efa555','#4e9ba9','#d3ce8d','#567b90','#866b99','#78ae85'];
  for(let tier=0;tier<3;tier++) {
    const y=tier*10;
    rect(c,0,y+8,640,2,'#38626a');
    for(let i=0;i<92;i++) {
      const x=i*7+(tier%2)*3;
      if ((x%109)>100) continue;
      const h=y+Math.floor(rand()*3)-1;
      const coat=coats[Math.floor(rand()*coats.length)];
      rect(c,x-1,h+4,6,4,'#182f40');
      rect(c,x,h+4,4,3,coat);
      rect(c,x+1,h+1,3,3,faces[Math.floor(rand()*faces.length)][0]);
      rect(c,x,h,4,1,'#293244');
      if(rand()>.84) rect(c,x-1,h+4,6,1,'#ffe3ad');
    }
  }
  // Terrace boards have a mix of old painted lettering and striped panels.
  rect(c,0,30,640,3,'#0e2e3c');
  for(let i=0;i<12;i++){
    const x=i*54-4;
    const colors=['#ede7b9','#d9a856','#4890a3','#d5756c'];
    const bg=colors[i%4];
    rect(c,x,33,53,11,bg);
    rect(c,x,33,53,1,'#f1e5af');
    if(i%3===0) {
      c.fillStyle=INK; c.textAlign='center'; c.font='bold 8px monospace';
      c.fillText(i%2?'BIKAR':'SÖLLA',x+26,42);
    } else {
      for(let k=5;k<49;k+=11) {
        slope(c,x+k,40,x+k+5,35,INK,2);
        rect(c,x+k+5,35,4,2,INK);
      }
    }
  }
  rect(c,0,44,640,4,'#28454d');
  rect(c,0,48,640,290,'#377854');
  rect(c,0,338,640,22,'#32694f');
  rect(c,0,337,640,1,'#739b65');
  rect(c,0,349,640,1,'#417951');
  for(let i=0;i<10;i++) {
    const from=32+Math.round(576*i/10), to=32+Math.round(576*(i+1)/10);
    rect(c,from,54,to-from,276,i%2?'#4d9963':'#559f68');
  }
  for(let i=0;i<1700;i++){
    const x=Math.floor(rand()*640), y=48+Math.floor(rand()*310);
    if (x<31 || x>608 || y<54 || y>329) {
      rect(c,x,y,2,1,'#53815c');
    } else {
      rect(c,x,y,rand()>.8?3:1,1,rand()>.48?'#8abb762e':'#376f5136');
    }
  }
  rect(c,32,54,577,2,CHALK); rect(c,32,328,577,2,CHALK);
  rect(c,32,54,2,276,CHALK); rect(c,607,54,2,276,CHALK);
  rect(c,319,54,2,276,CHALK);
  arc(c,319,191,40,32,0,2*Math.PI,CHALK);
  rect(c,317,189,5,5,'#edf3cc');
  for(const left of [true,false]) {
    const sign=left?1:-1;
    const end=left?33:607;
    for(const [depth,top,btm] of [[70,112,270],[29,151,231]]) {
      const edge=end+depth*sign;
      rect(c,Math.min(edge,end),top,depth+1,2,CHALK);
      rect(c,Math.min(edge,end),btm,depth+1,2,CHALK);
      rect(c,edge,top,2,btm-top,CHALK);
    }
    const cx=end+sign*54;
    if(left) arc(c,cx,191,31,28,-.99,.99,CHALK);
    else arc(c,cx,191,31,28,Math.PI-.99,Math.PI+.99,CHALK);
    rect(c,cx-1,190,3,3,'#edf3cc');
    for(const top of [true,false]) {
      const y=top?54:328;
      const a=left?(top?0:-Math.PI/2):(top?Math.PI/2:Math.PI);
      arc(c,end,y,9,7,a,a+Math.PI/2,CHALK);
    }
    net(c,left);
  }
  // Trackside paint and camera positions along the front of the terrace.
  for(const x of [72,190,435,550]) {
    rect(c,x,348,18,2,'#668565'); rect(c,x+3,351,12,1,'#426c57');
  }
  return layer;
}

function pennant(c,x,y,color,phase) {
  const sway=Math.sin(phase)>0?1:0;
  rect(c,x,y-9,1,10,'#e4d5a1');
  rect(c,x+1,y-9,6,2,color);
  rect(c,x+1,y-7,4+sway,2,color);
  rect(c,x+1,y-5,2,1,color);
}

function shadow(c,x,y,w) {
  rect(c,x-w/2+2,y-2,w-2,4,'#245c4c73');
  rect(c,x-w/2,y-1,w,2,'#245c4c73');
}

function controlRing(c,p) {
  c.save();
  c.beginPath();
  c.ellipse(Math.round(p.x),Math.round(p.y)+1,15,6,0,0,2*Math.PI);
  c.strokeStyle=INK;
  c.lineWidth=6;
  c.stroke();
  c.strokeStyle=CONTROL_COLOR;
  c.lineWidth=3;
  c.stroke();
  c.restore();
}

function footballer(c,p,team,t,kicking) {
  const x=Math.round(p.x), y=Math.round(p.y);
  const keeper=p.role===0;
  const kit=keeper?(p.side===0?'#ffd759':'#ba96e4'):team.kit;
  const trim=keeper?(p.side===0?'#684331':'#443752'):team.trim;
  const shorts=keeper?'#223540':team.shorts;
  const face=(Math.abs(Math.round(p.face??p.role)) % 5);
  const palette=faces[Math.min(5,Math.floor((p.look??.4)*6))];
  const [skin,shade,hair]=palette;
  const gait=p.moving?Math.sin(t*15 + p.number*1.8):0;
  const bob=Math.abs(gait)>.70?-1:0;
  const stride=gait>.35?2:gait<-.35?-2:0;
  c.save(); c.translate(x,y); c.scale(p.dir<0?-1:1,1);
  shadow(c,1,0,p.slide>0 || p.down>0 ? 26 : 19);

  // All rotations happen on the small pixel backing canvas. The final crop
  // is enlarged with nearest-neighbour sampling, including moving silhouettes.
  if (p.down>0) {
    c.translate(4,-4);
    c.rotate(-Math.PI*.48*Math.min(1,p.down/.13));
  } else if (p.volley>0) {
    const u=clamp(1-p.volley/.44,0,1);
    const arcHeight=19*Math.sin(Math.PI*u);
    c.translate(0,-13-arcHeight);
    c.rotate(-2*Math.PI*u);
    c.translate(0,13);
  } else if (p.slide>0) {
    for (let i=0; i<3; i++) {
      const trail=(1-p.slide/.32)*8;
      rect(c,-11-i*4-trail,-(i%2),3,1,'#c8d992');
    }
    c.translate(0,-3);
    c.rotate(-1.05);
  } else if (p.check>0) {
    c.translate(2,-1);
    c.rotate(.32);
  }

  function leg(lx,step,reach) {
    c.save();
    c.translate(lx,-7+step);
    c.rotate(-reach);
    rect(c,-2,0,5,7,INK);
    rect(c,-1,1,3,2,skin);
    rect(c,-1,3,3,3,kit);
    rect(c,-2,6,7,2,INK);
    rect(c,1,6,3,1,'#e0dcae');
    c.restore();
  }
  if (p.volley>0 || p.slide>0 || kicking) {
    leg(-4,0,-.24); leg(4,-1,p.slide>0 ? .33 : 1.25);
  } else {
    leg(-4,Math.min(0,stride),-.13*stride);
    leg(4,Math.min(0,-stride),.13*stride);
  }
  c.translate(0,p.down>0 || p.slide>0 || p.volley>0 ? 0 : bob);
  // Shorts, shirt, badge, sleeve edges, hands and a folded collar.
  rect(c,-6,-10,13,6,INK);
  rect(c,-5,-9,11,4,shorts);
  rect(c,0,-7,1,4,INK);
  rect(c,-6,-19,12,10,INK);
  rect(c,-5,-18,11,8,kit);
  rect(c,-5,-11,11,1,trim);
  rect(c,-2,-18,4,2,trim);
  rect(c,2,-15,2,2,trim);
  for (const side of [-1,1]) {
    const handY=-12+((side===1?gait:-gait)>.45?-2:0);
    const sx=side===-1?-8:6;
    rect(c,sx,-17,3,7,INK);
    rect(c,sx,-16,3,3,kit);
    rect(c,sx,-13,3,1,trim);
    rect(c,sx,handY,3,3,keeper?'#f9efb6':skin);
  }
  // Each player has a characteristic face, fringe or cut. The eyes and the
  // highlight on the nose make the facing direction legible at handheld size.
  rect(c,-5,-27,10,2,INK); rect(c,-6,-25,13,8,INK);
  rect(c,-4,-18,9,2,INK);
  rect(c,-5,-25,11,7,skin); rect(c,-5,-20,3,3,shade);
  rect(c,-2,-18,6,1,shade); rect(c,6,-22,2,3,skin);
  rect(c,-5,-26,10,3,hair); rect(c,-6,-24,3,4,hair);
  if(face===0) {rect(c,-4,-28,7,2,hair);rect(c,1,-26,5,3,hair);}
  if(face===1) {rect(c,-5,-29,3,3,hair);rect(c,-1,-28,4,2,hair);rect(c,3,-27,3,2,hair);}
  if(face===2) {rect(c,-6,-27,11,2,hair);rect(c,-7,-25,3,5,hair);rect(c,3,-27,3,3,hair);}
  if(face===3) {rect(c,-4,-27,6,2,shade);rect(c,-5,-25,10,1,hair);}
  if(face===4) {rect(c,-6,-24,12,2,trim);rect(c,-8,-23,3,2,trim);}
  rect(c,2,-22,4,2,'#fff8e5'); rect(c,4,-22,2,2,INK);
  rect(c,2,-23,4,1,hair); rect(c,3,-18,3,1,'#744841');
  drawKit(c,team,keeper);
  c.restore();
}

function drawBall(c,b) {
  if(b.powered && drawSignature(c,b)) return;
  const x=Math.round(b.x), y=Math.round(b.y), cy=y-Math.round(b.z||0)-3;
  shadow(c,x,y,9);
  rect(c,x-3,cy-4,6,9,INK); rect(c,x-4,cy-2,9,5,INK);
  rect(c,x-2,cy-3,5,7,'#fdf6d8'); rect(c,x-3,cy-2,7,5,'#fdf6d8');
  rect(c,x+1,cy-1,2,3,INK); rect(c,x-3,cy,2,2,'#3f5250');
  rect(c,x-1,cy-3,2,2,'#718079'); rect(c,x-1,cy+3,3,1,'#829292');
}

const RADAR_WIDTH=93, RADAR_HEIGHT=44;
function radarLeft(ball,view) {
  const inCorner=ball.y-view.top<46 && ball.x-view.left>view.width-82;
  return inCorner ? 9 : WIDTH-RADAR_WIDTH-9;
}

function drawPlayerNames(c,state,view) {
  const captain=state.players[state.active];
  if(!captain) return;
  const occupied=[];
  if(view.width<WIDTH && state.ball) {
    const scale=view.width/WIDTH;
    occupied.push({
      left:view.left+(radarLeft(state.ball,view)-3)*scale, top:view.top+6*scale,
      width:(RADAR_WIDTH+6)*scale, height:(RADAR_HEIGHT+6)*scale
    });
  }
  const plates=[];
  const lineup=[captain,...state.players.filter(p=>p.side===captain.side && p!==captain)];
  c.font='bold 9px monospace'; c.textAlign='center'; c.textBaseline='middle';
  for(const p of lineup) {
    const x=Math.round(p.x);
    const jump=p.volley>0 ? Math.sin(Math.PI*clamp(p.volley/.44,0,1))*19 : 0;
    const height=p.down>0 ? 14 : p.slide>0 ? 24 : 32;
    const head=Math.round(p.y-height-jump);
    if(x+7<view.left || x-7>view.left+view.width || p.y+2<view.top || head>view.top+view.height) continue;
    const surname=p.name?.trim().split(/\s+/).pop().toLocaleUpperCase('is');
    if(!surname) continue;
    const name=p===captain ? 'ÞÚ · '+surname : surname;
    const width=Math.ceil(c.measureText(name).width)+8;
    const left=clamp(Math.round(x-width/2),view.left+2,view.left+view.width-width-2);
    const first=clamp(head-14,view.top+1,view.top+view.height-12);
    // Give the captain first choice. Move nearby labels one row at a time,
    // keeping every plate inside the camera and clear of the minimap.
    let top=first;
    for(let row=0;row<=Math.ceil(view.height/13)*2;row++) {
      const offset=(row%2 ? -1 : 1)*Math.ceil(row/2)*13;
      const candidate=first+offset;
      if(candidate<view.top+1 || candidate+11>view.top+view.height-1) continue;
      if(occupied.some(b=>left<b.left+b.width+1 && left+width+1>b.left &&
                            candidate<b.top+b.height+1 && candidate+12>b.top)) continue;
      top=candidate;
      break;
    }
    const plate={left,top,width,height:11};
    occupied.push(plate);
    plates.push({...plate,name,x,head,first,controlled:p===captain});
  }
  for(const p of plates) {
    const color=p.controlled ? CONTROL_COLOR : '#d9ecea';
    if(p.top!==p.first) {
      const edge=p.top<p.head ? p.top+10 : p.top;
      slope(c,clamp(p.x,p.left+2,p.left+p.width-2),edge,p.x,p.head,color);
    }
    if(p.controlled) {
      rect(c,p.x-5,p.head-4,11,3,INK);
      rect(c,p.x-4,p.head-4,9,2,color);
      rect(c,p.x-2,p.head-2,5,2,color);
      rect(c,p.x-1,p.head,3,1,color);
    }
  }
  for(const p of plates) {
    rect(c,p.left,p.top,p.width,p.height,'#172d37');
    if(p.controlled) rect(c,p.left+1,p.top+1,p.width-2,p.height-2,CONTROL_COLOR);
    c.fillStyle=p.controlled ? INK : '#e0f2ef';
    c.fillText(p.name,p.left+p.width/2,p.top+6);
  }
}

function camera(renderer,state,t,highlight,progress) {
  const ball=state.ball;
  if (state.phase==='ready' || renderer.reduced?.matches || !ball) {
    renderer.view=null;
    return {left:0,top:0,width:WIDTH,height:HEIGHT};
  }
  const selected=state.players[state.active]||ball;
  const speedAhead=clamp((ball.vx||0)*.1,-24,24);
  let cx=.75*ball.x+.25*selected.x+speedAhead;
  let cy=.75*ball.y+.25*selected.y-19;
  let width=VIEW_WIDTH;
  if(highlight){
    const ease=Math.min(1,progress/.19,(1-progress)/.33);
    const zoom=ease*ease*(3-2*ease);
    const victim=state.players[highlight.victim];
    const centerX=(victim.x+ball.x)/2, centerY=(victim.y+ball.y)/2-14;
    cx+=(centerX-cx)*zoom; cy+=(centerY-cy)*zoom;
    width-=147*zoom;
  }
  const height=width*HEIGHT/WIDTH;
  const left=clamp(cx-width/2,0,WIDTH-width);
  const top=clamp(cy-height/2,0,HEIGHT-height);
  let view=renderer.view;
  if (!view || view.match!==state || t<view.time) {
    view={x:left,y:top,match:state,time:t,width:VIEW_WIDTH,height:VIEW_HEIGHT};
    renderer.view=view;
  }
  const factor=1-Math.exp(-7*Math.max(0,t-view.time));
  // Adjust the origin around the previous centre while the zoom changes.
  view.x+=(view.width-width)/2; view.y+=(view.height-height)/2;
  view.width=width; view.height=height;
  view.x+=factor*(left-view.x);
  view.y+=factor*(top-view.y);
  // Keep a fast clearance or a new kickoff in shot while the view catches up.
  view.x=clamp(view.x, Math.max(0,ball.x+24-width),Math.min(WIDTH-width,ball.x-24));
  view.y=clamp(view.y, Math.max(0,ball.y+14-height),Math.min(HEIGHT-height,ball.y-24));
  view.left=Math.round(view.x); view.top=Math.round(view.y); view.time=t;
  return view;
}

function radar(c,state,view) {
  const w=RADAR_WIDTH,h=RADAR_HEIGHT;
  const left=radarLeft(state.ball,view),top=9;
  rect(c,left-3,top-3,w+6,h+6,'#122c36cf');
  c.save(); c.translate(left,top);
  const x=value=>Math.round((value-32)/576*(w-1));
  const y=value=>Math.round((value-54)/275*(h-1));
  const edge='#9cb59f';
  rect(c,0,0,w,1,edge); rect(c,0,h-1,w,1,edge);
  rect(c,0,0,1,h,edge); rect(c,w-1,0,1,h,edge);
  rect(c,Math.floor(w/2),0,1,h,'#6e8d83');
  rect(c,-2,Math.round(h*.37),2,Math.round(h*.26),edge);
  rect(c,w,Math.round(h*.37),2,Math.round(h*.26),edge);
  for(const p of state.players) {
    const px=x(p.x),py=y(p.y);
    rect(c,px-2,py-2,5,5,INK);
    rect(c,px-1,py-1,3,3,state.teams[p.side].kit);
  }
  const controlled=state.players[state.active];
  if(controlled) {
    const px=x(controlled.x),py=y(controlled.y);
    rect(c,px-4,py-4,9,9,INK);
    rect(c,px-3,py-3,7,7,CONTROL_COLOR);
    rect(c,px-1,py-1,3,3,INK);
  }
  const bx=x(state.ball.x),by=y(state.ball.y);
  rect(c,bx-1,by-1,4,4,INK); rect(c,bx,by,2,2,'#fff9dd');
  c.restore();
}

export function drawStadium(canvas,state,timeSeconds=0) {
  let renderer=renderers.get(canvas);
  if(!renderer) {
    const frame=canvas.ownerDocument.createElement('canvas');
    frame.width=WIDTH;
    frame.height=HEIGHT;
    renderer={frame,background:background(canvas),view:null,
      reduced:canvas.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')};
    renderers.set(canvas,renderer);
  }
  const c=renderer.frame.getContext('2d');
  const t=timeSeconds;
  const highlight=state.phase==='playing' && !renderer.reduced?.matches ? state.highlight : null;
  const progress=highlight ? clamp((t-highlight.start)/highlight.duration,0,1) : 0;
  const view=camera(renderer,state,t,highlight?.zoom?highlight:null,progress);
  c.imageSmoothingEnabled=false;
  c.drawImage(renderer.background,0,0);
  for(const x of [32,607]) for(const y of [54,328]) pennant(c,x,y,'#ffe071',t*5+x);
  const {players,teams,ball}=state;
  const active=players[state.active];
  if(active) controlRing(c,active);
  const kicker=ball?.owner===null && ball.loose<.15 ? players[ball.kicker] : null;
  for(const p of [...players].sort((a,b)=>a.y-b.y)){
    if(!renderer.reduced?.matches && (p.slide>0 || p.check>0)){
      const slide=p.slide>0;
      drawTackleAttempt(c,p.x,p.y,slide?1-p.slide/.32:1-p.check/.18,slide?'slide':'shoulder',p.dir);
    }
    footballer(c,p,teams[p.side],t,p===kicker);
  }
  if(highlight){
    const victim=players[highlight.victim];
    drawTackleFX(c,victim.x,victim.y,progress,highlight.variant,highlight.dir,highlight.kind);
  }
  if(ball) drawBall(c,ball);
  drawPlayerNames(c,state,view);

  const screen=canvas.getContext('2d');
  screen.imageSmoothingEnabled=false;
  screen.drawImage(renderer.frame,view.left,view.top,view.width,view.height,0,0,WIDTH,HEIGHT);
  if(view.width<WIDTH) radar(screen,state,view);
  if(highlight?.zoom){
    const lower=players[highlight.victim].y-view.top<view.height*.67;
    drawTackleCaption(screen,WIDTH,HEIGHT,progress,highlight.variant,lower,highlight.kind);
  }
}
