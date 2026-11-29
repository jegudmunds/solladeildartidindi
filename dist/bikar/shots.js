// Distances are pitch pixels. The two offsets describe lateral bend and height
// at a fraction of the journey, so both can return to zero at the goal line.
const wave = t => Math.sin(Math.PI*t);
const arc = t => 4*t*(1-t);

const flights = {
  HEK: {speed:455, offset:t=>[0, 61*Math.pow(wave(t),3)]},
  VIL: {speed:365, offset:t=>[48*Math.sin(2*Math.PI*t)*wave(t), 8*wave(t)]},
  'FÓT': {speed:410, offset:t=>[20*(2/Math.PI)*Math.asin(Math.sin(6*Math.PI*t))*wave(t), 4*wave(t)]},
  HJA: {speed:368, offset:t=>[13*wave(t), 33*Math.abs(Math.sin(2*Math.PI*t))*(1-.35*t)]},
  BOL: {speed:390, offset:t=>[27*wave(t)*Math.tanh(7*(t-.47)), 11*wave(t)]},
  BER: {speed:355, offset:t=>[0, 45*(1-Math.pow(2*t-1,6))]},
  FOL: {speed:430, offset:t=>[6*Math.sin(2*Math.PI*t), 19*Math.abs(Math.sin(3*Math.PI*t))]},
  FLU: {speed:385, offset:t=>[32*Math.sin(3*Math.PI*t)*wave(t), 9*arc(t)]},
  MOS: {speed:335, offset:t=>[16*wave(t), 55*arc(t)*(1.35-.7*t)]},
  TEV: {speed:388, offset:t=>[44*arc(t)*t*1.8, 19*wave(t)]}
};

export function beginSignature(ball,team,shooter,goalX,goalY) {
  const range=Math.hypot(goalX-ball.x,goalY-ball.y);
  ball.signature=team.code;
  ball.flight={x:ball.x,y:ball.y,goalX,goalY,side:ball.y>191.5?-1:1,
    scale:Math.min(1,range/165),duration:Math.max(.08,range/(flights[team.code].speed*team.power*shooter.finish))};
}

export function advanceSignature(ball,dt) {
  const f=ball.flight, t=Math.min(1,ball.loose/f.duration);
  const [bend,rise]=flights[ball.signature].offset(t);
  const x=f.x+(f.goalX-f.x)*t;
  const y=f.y+(f.goalY-f.y)*t+bend*f.scale*f.side;
  const z=1+rise*f.scale;
  ball.vx=(x-ball.x)/dt; ball.vy=(y-ball.y)/dt; ball.vz=(z-ball.z)/dt;
  ball.x=x; ball.y=y; ball.z=z;
}
