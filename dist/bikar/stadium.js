// The pitch and terrace are fixed pixel scenery. Only the pennants, ball and
// footballers need to be repainted at game speed.
const scenery = new WeakMap();
const INK = '#162937';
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

function footballer(c,p,team,t) {
  const x=Math.round(p.x), y=Math.round(p.y);
  const keeper=p.role===0;
  const kit=keeper?(p.side===0?'#ffd759':'#ba96e4'):team.kit;
  const trim=keeper?(p.side===0?'#684331':'#443752'):team.trim;
  const shorts=keeper?'#223540':team.shorts;
  const face=(Math.abs(Math.round(p.face??p.role)) % 5);
  const palette=faces[Math.min(5,Math.floor((p.look??.4)*6))];
  const [skin,shade,hair]=palette;
  const gait=p.moving?Math.sin(t*14 + p.number*1.8):0;
  const bob=(Math.abs(gait)>.70)?-1:0;
  const leftStep=gait>.35?-2:gait<-.35?1:0;
  const rightStep=gait<-.35?-2:gait>.35?1:0;
  c.save(); c.translate(x,y); c.scale(p.dir<0?-1:1,1);
  shadow(c,1,0,19);
  function leg(lx,step) {
    rect(c,lx,-6+step,5,6,INK);
    rect(c,lx+1,-6+step,3,2,skin);
    rect(c,lx+1,-4+step,3,3,kit);
    rect(c,lx,-1+step,7,2,INK);
    rect(c,lx+3,-1+step,3,1,'#e0dcae');
  }
  leg(-6,leftStep); leg(2,rightStep);
  c.translate(0,bob);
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
  c.restore();
}

function drawBall(c,b) {
  const x=Math.round(b.x), y=Math.round(b.y), cy=y-Math.round(b.z||0)-3;
  shadow(c,x,y,9);
  if(b.powered) {
    const speed=Math.hypot(b.vx,b.vy)||1;
    for(let i=5;i>0;i--) {
      const tx=x-b.vx/speed*i*3, ty=cy-b.vy/speed*i*3;
      rect(c,tx-2,ty-1,Math.max(1,7-i),Math.max(2,5-i),i>2?'#fbab43':'#ffe36a');
    }
  }
  rect(c,x-3,cy-4,6,9,INK); rect(c,x-4,cy-2,9,5,INK);
  rect(c,x-2,cy-3,5,7,'#fdf6d8'); rect(c,x-3,cy-2,7,5,'#fdf6d8');
  rect(c,x+1,cy-1,2,3,INK); rect(c,x-3,cy,2,2,'#3f5250');
  rect(c,x-1,cy-3,2,2,'#718079'); rect(c,x-1,cy+3,3,1,'#829292');
}

function indicator(c,p) {
  const y=Math.round(p.y)-32, x=Math.round(p.x);
  const words=String(p.name||'').trim().split(/\s+/);
  const name=words[words.length-1].toLocaleUpperCase('is');
  c.font='bold 9px monospace'; c.textAlign='center'; c.textBaseline='middle';
  const w=Math.ceil(c.measureText(name).width)+8;
  const cx=Math.max(w/2+2, Math.min(638-w/2,x));
  rect(c,cx-w/2,y-14,w,11,'#172d37');
  rect(c,cx-w/2,y-14,w,1,'#f5dd67');
  c.fillStyle='#fff2bf'; c.fillText(name,cx,y-8);
  rect(c,x-4,y-2,9,2,'#193239'); rect(c,x-3,y-2,7,1,'#ffe956');
  rect(c,x-2,y-1,5,2,'#ffe956'); rect(c,x-1,y+1,3,1,'#ffe956');
}

export function drawStadium(canvas,state,timeSeconds=0) {
  const c=canvas.getContext('2d');
  let layer=scenery.get(canvas);
  if(!layer) {layer=background(canvas);scenery.set(canvas,layer);}
  c.save();
  c.setTransform(1,0,0,1,0,0);
  c.imageSmoothingEnabled=false;
  c.drawImage(layer,0,0);
  const t=timeSeconds;
  for(const x of [32,607]) for(const y of [54,328]) pennant(c,x,y,'#ffe071',t*5+x);
  const {players,teams,ball}=state;
  if(players.length) {
    // Sort by feet so two crossing players overlap in the correct order.
    const order=[...players].sort((a,b)=>a.y-b.y);
    const active=players[state.active];
    if(active) {
      rect(c,active.x-8,active.y+2,17,2,'#123c3d');
      rect(c,active.x-6,active.y+2,13,1,'#ffe66c');
    }
    for(const p of order) footballer(c,p,teams[p.side],t);
    if(ball) drawBall(c,ball);
    if(active) indicator(c,active);
  } else if(ball) drawBall(c,ball);
  c.restore();
}
