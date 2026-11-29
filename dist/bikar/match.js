import {beginSignature,advanceSignature} from './shots.js';

// Five-a-side with live boards along the touchlines. All distances are pitch pixels.
const LEFT = 32, RIGHT = 608, TOP = 54, BOTTOM = 329;
const HALF_SECONDS = 45, SPECIALS_PER_HALF = 5;
const GRAVITY = 235, PASS_DRAG = .60;
const MID_X = 320, MID_Y = 191.5, MOUTH = 31;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const length = (x, y) => Math.hypot(x, y);
const distance = (a, b) => length(a.x - b.x, a.y - b.y);
const direction = side => side === 0 ? 1 : -1;

function colorsApart(first, second) {
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i+2), 16));
  const a = rgb(first), b = rgb(second);
  return length(a[0]-b[0], a[1]-b[1]) + .55*Math.abs(a[2]-b[2]);
}

export class Match {
  constructor(home, away, onEvent = () => {}) {
    let visitor = away;
    if (colorsApart(home.kit, away.kit) < 135) {
      const change = ['#feeed2', '#24284a', '#fd982c'].sort((a,b) => colorsApart(home.kit,b)-colorsApart(home.kit,a))[0];
      visitor = {...away, kit:change, trim:away.kit};
    }
    this.teams = [home, visitor];
    this.emit = onEvent;
    this.players = this.teams.flatMap((team,side) => team.players.map((p,role) => ({
      ...p, side, role, dir:direction(side), moving:false, dx:direction(side), dy:0, cooldown:0,
    })));
    this.score = [0,0];
    this.half = 1;
    this.clock = HALF_SECONDS;
    this.specials = [SPECIALS_PER_HALF, SPECIALS_PER_HALF];
    this.phase = 'ready';
    this.golden = false;
    this.cup = false;
    this.now = 0;
    this.nextTackleHighlight = 0;
    this.comicVariant = Math.floor(Math.random()*3);
    this.kickoff(0);
  }
  kickoff(side) {
    this.highlight=null;
    this.active = 4; // The home forward lines up at the centre for each kickoff.
    const spots = [[15,0],[119,0],[194,-76],[204,79],[258,-4]];
    for (const p of this.players) {
      const [up,wide] = spots[p.role], dir = direction(p.side);
      p.x = (p.side === 0 ? LEFT : RIGHT) + dir*up;
      p.y = MID_Y + wide;
      p.dir = dir; p.dx = dir; p.dy = 0; p.moving = false; p.cooldown = 0;
      p.down = p.slide = p.check = p.volley = 0;
    }
    this.ball = {x:MID_X,y:MID_Y,z:0,vx:0,vy:0,vz:0,owner:null,powered:false};
    const taker = side*5+4;
    this.players[taker].x = MID_X - direction(side)*7;
    this.players[taker].y = MID_Y;
    this.claim(taker);
    this.protectedUntil = this.now+.6;
  }
  start(cup = false) {
    this.cup = cup; this.phase = 'playing'; this.emit('whistle');
  }
  claim(index) {
    const b = this.ball, p = this.players[index];
    Object.assign(b,{owner:index, x:p.x+p.dir*6,y:p.y,z:0,vx:0,vy:0,vz:0,powered:false,flight:null,signature:null,loose:0});
    if (p.side===0) this.active=index;
    this.claimTime = this.now;
    this.protectedUntil = this.now+.58;
    b.receiver = null;
  }
  move(p, x, y, speed, dt) {
    const d = length(x,y);
    p.moving = d>.25;
    if (!p.moving) return;
    const step = Math.min(d, speed*dt);
    p.x = clamp(p.x+x/d*step, LEFT+4, RIGHT-4);
    p.y = clamp(p.y+y/d*step, TOP+4, BOTTOM-4);
    p.dx = x/d; p.dy = y/d;
    if (Math.abs(x/d)>.12) p.dir = Math.sign(x);
  }
  nearest(target, side, exclude = -1, outfield = true) {
    let best = -1, dist = Infinity;
    this.players.forEach((p,i) => {
      if (p.side!==side || i===exclude || (outfield && p.role===0) || p.down>0) return;
      const d = distance(p,target);
      if (d<dist) { best=i; dist=d; }
    });
    return best;
  }
  target(index, input, tactical) {
    const p = this.players[index], dir=direction(p.side);
    let choice=-1, highest=-Infinity;
    const inputLength=length(input.x,input.y);
    this.players.forEach((mate,i) => {
      if (i===index || mate.side!==p.side || mate.down>0) return;
      const x=mate.x-p.x, y=mate.y-p.y, d=Math.max(1,length(x,y));
      const ahead=dir*x;
      const marker=this.players[this.nearest(mate,1-p.side)];
      const space=marker ? distance(mate,marker) : 70;
      const aim=inputLength>.15 ? (input.x*x+input.y*y)/(inputLength*d) : 0;
      const rank=aim*220+.35*ahead-.27*Math.abs(d-87)+Math.min(space,70)*(tactical ? .9 : .28)-(mate.role===0?45:0);
      if(rank>highest){highest=rank;choice=i;}
    });
    return choice;
  }
  pass(index,input={x:0,y:0},tactical=false,lofted=false) {
    const dest=this.target(index,input,tactical);
    if(dest<0)return;
    const receiver=this.players[dest], p=this.players[index];
    const dir=direction(p.side);
    const volley=this.ball.owner===null && lofted;
    const origin=volley ? this.ball : p;
    const dx=receiver.x+(receiver.role===0?0:dir*5)-origin.x, dy=receiver.y-origin.y;
    const height=volley ? this.ball.z : 0;
    const range=length(dx,dy);
    let speed=Math.max(clamp(190+range*.35,205,300),range*.86+85), lift=0;
    if (lofted) {
      const flight=clamp(.55+range/600,.6,1.3);
      // Land at the receiver, accounting for gravity and horizontal drag.
      lift=GRAVITY*flight/2-height/flight;
      speed=PASS_DRAG*Math.max(1,range-(volley?0:8))/(1-Math.exp(-PASS_DRAG*flight));
    }
    this.release(index,dx,dy,speed,lift,false,'pass',volley?origin:null);
    this.ball.z=height;
    if(volley) p.volley=.30;
    this.ball.receiver=dest;
    if (p.side===0) this.active=dest;
    this.emit('pass');
  }
  release(index, dx,dy,speed,lift,powered,kind='drive',origin=null) {
    const p=this.players[index], d=Math.max(.01,length(dx,dy));
    Object.assign(this.ball,{owner:null,x:origin?.x ?? p.x+dx/d*8,y:origin?.y ?? p.y+dy/d*8,z:1,vx:dx/d*speed,vy:dy/d*speed,
      vz:lift,powered,flight:null,signature:null,kind,kicker:index,loose:0,receiver:null});
    p.dir=dx<0?-1:1; p.cooldown=.24;
  }
  shoot(index,powered,aimY=0) {
    const p=this.players[index], team=this.teams[p.side], dir=direction(p.side);
    const goalX=p.side===0?RIGHT:LEFT, dx=dir*Math.max(9,Math.abs(goalX-p.x));
    const keeperY=this.players[(1-p.side)*5].y;
    const corner=Math.abs(aimY)>.24 ? Math.sign(aimY) : keeperY>=MID_Y?-1:1;
    const targetY=MID_Y+corner*(powered?25:21);
    const spread=powered ? 0 : (Math.random()-.5)*Math.min(15,Math.abs(dx)*.045);
    const dy=targetY-p.y+spread;
    this.release(index,dx,dy,(powered?382:258)*team.power*p.finish,15,powered);
    if (powered) {
      beginSignature(this.ball,team,p,goalX,targetY);
      this.specials[p.side]--;
      p.volley=.44;
    }
    this.emit(powered?'power':'shot');
  }
  action(key,input={x:0,y:0}) {
    if (this.phase!=='playing') return;
    const ball=this.ball, player=this.players[this.active];
    const hasBall=ball.owner===this.active;
    if (key==='a') {
      if (hasBall) {
        this.pass(this.active,input);
      } else {
        const next=length(input.x,input.y)>.2 ? this.target(this.active,input,false)
          : this.nearest(ball,0,this.active,false);
        if (next>=0) this.active=next;
      }
      return;
    }
    const canVolley=ball.owner===null && ball.z<36 && distance(player,ball)<27 &&
      (ball.kicker!==this.active || ball.loose>.25) && !player.down && !player.slide && !player.volley;
    if (key==='q') {
      if (hasBall) {
        this.pass(this.active,input,false,true);
      } else if (ball.owner===null && ball.receiver===this.active && ball.z>1) {
        if (canVolley) this.pass(this.active,input,false,true);
      } else {
        this.challenge(false,input);
      }
      return;
    }
    if (key==='w' || key==='both') {
      if (player.down || player.slide || player.volley) return;
      if (hasBall || canVolley) {
        if (!this.specials[0]) { this.emit('empty'); return; }
        this.shoot(this.active,true,input.y);
      } else if (key==='both' && ball.owner!==null) {
        this.challenge(false,input);
      }
      return;
    }
    if (key==='s') {
      if (hasBall) this.shoot(this.active,false,input.y);
      else this.challenge(true,input);
    }
  }
  challenge(slide,input) {
    const p=this.players[this.active], ball=this.ball;
    if(p.down || p.cooldown>0 || p.slide || p.volley) return;
    let dx=ball.x-p.x, dy=ball.y-p.y;
    if(length(input.x,input.y)>.2) { dx=input.x; dy=input.y; }
    const magnitude=length(dx,dy);
    p.dx=magnitude ? dx/magnitude : p.dir; p.dy=magnitude ? dy/magnitude : 0;
    if(Math.abs(p.dx)>.12)p.dir=Math.sign(p.dx);
    p.slide=slide ? .32 : 0; p.check=slide ? 0 : .18;
    p.cooldown=slide ? .75 : .39;
    this.emit(slide?'slide':'shoulder');
  }
  winChallenge(winner,downTime=.46) {
    const beaten=this.players[this.ball.owner], p=this.players[winner];
    const kind=p.slide>0?'slide':p.check>0?'shoulder':null;
    const goalLineSave=p.role===0 && Math.abs(p.x-(p.side===0?LEFT:RIGHT))<36;
    if (kind || goalLineSave) {
      const zoom=this.now>=this.nextTackleHighlight;
      this.highlight={start:this.now,duration:zoom?1.05:.58,victim:this.ball.owner,
        dir:p.dir,variant:this.comicVariant,kind:kind||'shoulder',zoom};
      this.comicVariant=(this.comicVariant+1)%3;
      if(zoom) this.nextTackleHighlight=this.now+10;
      this.emit(kind==='slide'?'slideHit':'shoulderHit');
    }
    beaten.down=downTime; beaten.cooldown=downTime+.15; beaten.moving=false;
    beaten.check=0; beaten.slide=0;
    const dx=beaten.x-p.x, dy=beaten.y-p.y, gap=length(dx,dy);
    this.move(beaten,gap>.25?dx:direction(beaten.side)*-1,dy,120,.12);
    p.slide=0; p.check=0;
    this.claim(winner);this.emit('steal');
  }
  secondHalf() {
    if(this.phase!=='halftime') return;
    this.half=2; this.clock=HALF_SECONDS; this.specials.fill(SPECIALS_PER_HALF);
    this.kickoff(1); this.phase='playing'; this.emit('whistle');
  }
  finish() {
    this.phase='ended'; this.emit('end');
  }
  goal(scoring) {
    this.score[scoring]++;
    this.phase='goal'; this.restartIn=1.55; this.nextSide=1-scoring;
    this.emit('goal',scoring);
  }
  tick(dt,input={x:0,y:0},reducedMotion=false) {
    if(this.phase!=='playing' && this.phase!=='goal')return;
    if(this.phase==='playing' && this.highlight && !reducedMotion){
      // Hold the first beat, then ease simulation and the match clock back to full speed.
      const age=this.now-this.highlight.start;
      const ramp=clamp((age-.10)/.22,0,1);
      dt*=.34+.66*ramp;
    }
    this.now+=dt;
    if(this.highlight && this.now>=this.highlight.start+this.highlight.duration) this.highlight=null;
    if(this.phase==='goal'){
      this.restartIn-=dt;
      if(this.restartIn<=0){
        if(this.golden){this.finish();return;}
        this.kickoff(this.nextSide);this.phase='playing';this.emit('kickoff');
      }
      return;
    }
    if(!this.golden){
      this.clock=Math.max(0,this.clock-dt);
      if(this.clock===0){
        if(this.half===1){this.phase='halftime';this.emit('halftime');return;}
        if(!this.cup||this.score[0]!==this.score[1]){this.finish();return;}
        this.golden=true;this.emit('extra');
      }
    }
    const b=this.ball, owner=b.owner===null?null:this.players[b.owner];
    const controlled=this.active;
    const nearest=[this.nearest(b,0,controlled),this.nearest(b,1)];
    this.players.forEach((p,i)=>{
      p.cooldown=Math.max(0,p.cooldown-dt);
      const team=this.teams[p.side], dir=direction(p.side);
      const speed=82*team.pace*p.pace;
      if(p.down>0){p.down=Math.max(0,p.down-dt);p.moving=false;return;}
      p.volley=Math.max(0,p.volley-dt);
      if(p.slide>0 || p.check>0){
        const slide=p.slide>0;
        this.move(p,p.dx*100,p.dy*100,slide?155:92,dt);
        if(b.owner!==null && this.players[b.owner].side!==p.side &&
          this.now>this.protectedUntil && distance(p,this.players[b.owner])<(slide?17:13)){
          this.winChallenge(i,slide?.8:.42);
        }
        p.slide=Math.max(0,p.slide-dt);p.check=Math.max(0,p.check-dt);
        return;
      }
      if(i===controlled){
        const magnitude=Math.min(1,length(input.x,input.y));
        if(!magnitude && b.owner===null && b.receiver===i && b.z<=6 && b.vz<=16){
          this.move(p,b.x+b.vx*.1-p.x,b.y+b.vy*.1-p.y,speed,dt);
        } else {
          this.move(p,input.x*100,input.y*100,speed*magnitude,dt);
        }
        return;
      }
      if(i===b.owner){
        if(p.role===0){p.moving=false;if(this.now-this.claimTime>.42)this.pass(i,undefined,true);return;}
        const target=p.side===0?RIGHT:LEFT, distGoal=Math.abs(p.x-target);
        const marker=this.players[this.nearest(p,1-p.side)];
        const marked=marker ? distance(p,marker) : 100;
        const age=this.now-this.claimTime;
        const shootingRange=95+(team.power-.9)*200+(1-team.passing)*32;
        if(age>.38 && distGoal<shootingRange && Math.abs(p.y-MID_Y)<80){
          this.shoot(i,this.specials[p.side]>0 && Math.random()<.35);return;
        }
        if(age>.52 && (p.side===1 || marked<30) && (marked<43 || distGoal>105) && Math.random()<dt*(.35+team.passing*1.65)*(marked<48?1:.42)){
          this.pass(i,undefined,true);return;
        }
        const lane=MID_Y+(p.role%2?1:-1)*Math.min(35,distGoal*.11);
        this.move(p,target-p.x,lane-p.y,speed*.89,dt);
        return;
      }
      let tx,ty,scale=.8;
      if(p.role===0){
        const goalX=p.side===0?LEFT:RIGHT;
        const close=Math.abs(b.x-goalX)<48 && Math.abs(b.y-MID_Y)<45 && !owner;
        tx=close?b.x:goalX+dir*(9+Math.min(9,Math.abs(b.x-goalX)*.03));
        ty=close?b.y:clamp(MID_Y+(b.y-MID_Y)*.54,MID_Y-26,MID_Y+26);
        scale=.93;
      }else if (b.owner===null && b.receiver===i){
        tx=b.x+b.vx*.1;ty=b.y+b.vy*.1;scale=1;
      }else if ((!owner || owner.side!==p.side) && i===nearest[p.side]){
        tx=b.x;ty=b.y; scale=.87+team.press*.18;
      }else{
        const advance=(b.x-MID_X)*dir;
        const attack=owner?.side===p.side;
        const base=[0,155,263,270,385][p.role];
        const shape=attack ? 26 : -18+(team.press-.5)*55;
        const depth=clamp(base+advance*(p.role===1 ? .48 : .66)+shape,29,548);
        tx=(p.side===0?LEFT:RIGHT)+dir*depth;
        const wide=(p.role===2?-1:p.role===3?1:0)*(49+team.width*61);
        ty=MID_Y+wide+(b.y-MID_Y)*(p.role===4?-.17:.27);
      }
      this.move(p,tx-p.x,ty-p.y,speed*scale,dt);
      if(owner && !p.down && this.players[b.owner]===owner && owner.side!==p.side && i!==b.owner && p.cooldown===0 && this.now>this.protectedUntil &&
        distance(p,owner)<(p.role===0?13:8.5) && Math.random()<dt*(p.role===0?12:2.1+team.press*2)){
        this.winChallenge(i);
      }
    });
    if(b.owner!==null){
      const p=this.players[b.owner];
      const stride=p.moving ? 6+2.3*Math.sin(this.now*18) : 6;
      b.x=clamp(p.x+(p.moving?p.dx:p.dir)*stride,LEFT+1,RIGHT-1);
      b.y=clamp(p.y+(p.moving?p.dy*4:0),TOP,BOTTOM);return;
    }
    b.loose+=dt;
    if(b.flight){
      advanceSignature(b,dt);
    } else {
      b.x+=b.vx*dt; b.y+=b.vy*dt;
      b.z=Math.max(0,b.z+b.vz*dt);b.vz=b.z>0?b.vz-GRAVITY*dt:0;
      const drag=Math.exp(-(b.kind==='pass' ? PASS_DRAG : b.z>1 ? .35 : .94)*dt);
      b.vx*=drag; b.vy*=drag;
    }
    if(b.y<TOP || b.y>BOTTOM){
      b.y=clamp(b.y,TOP,BOTTOM);b.vy*=-.75;
      b.flight=null;b.signature=null;b.powered=false;
    }
    if(b.x<=LEFT || b.x>=RIGHT){
      if(Math.abs(b.y-MID_Y)<MOUTH && b.z<29){this.goal(b.x>=RIGHT?0:1);return;}
      b.x=clamp(b.x,LEFT+.5,RIGHT-.5);b.vx*=-.65;b.flight=null;b.signature=null;b.powered=false;
    }
    let winner=-1, best=Infinity;
    this.players.forEach((p,i)=>{
      if(p.down>0 || p.volley>0 || (i===b.kicker && b.loose<.25))return;
      const gk=p.role===0, reach=gk?(b.powered?8.5:11):7.5, d=distance(p,b);
      if(b.z>(gk?16:6) || d>reach || d>=best)return;
      winner=i;best=d;
    });
    if(winner>=0)this.claim(winner);
  }
}
