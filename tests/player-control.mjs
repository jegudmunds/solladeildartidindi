import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Match} from '../dist/bikar/match.js';
import {teams} from '../dist/bikar/teams.js';

const up = {x:0,y:-1};
const idle = {x:0,y:0};
function newMatch() {
  const match = new Match(teams[0],teams[1]);
  match.start();
  return match;
}

for (const style of ['ground','lofted']) {
  test(style+' pass hands movement to its receiver immediately', () => {
    const m=newMatch();
    const passer=m.active;
    m.action(style==='lofted'?'q':'a',up);
    const receiver=m.ball.receiver;
    assert.notEqual(receiver,passer);
    assert.equal(m.players[receiver].side,0);
    assert.equal(m.active,receiver);
    assert.equal(m.ball.owner,null);
    assert.equal(m.ball.vz>50,style==='lofted');
    const player=m.players[receiver], y=player.y;
    m.tick(1/60,up);
    assert(player.y<y);
    for(let i=0;i<120 && m.ball.owner===null;i++) m.tick(1/60,idle);
    assert.equal(m.ball.owner,receiver);
    m.action(style==='lofted'?'a':'q');
    assert.equal(m.ball.vz>50,style==='ground');
    assert.notEqual(m.active,receiver);
    assert.equal(m.ball.kicker,receiver);
    assert.equal(m.active,m.ball.receiver);
  });
}

test('a deflection, recovery or save gives control to the actual ball winner', () => {
  const m=newMatch();
  m.action('a',up);
  const selected=m.active;
  m.claim(7);
  m.pass(7);
  assert.equal(m.active,selected);
  for (const index of [0,1,2,3,4]) {
    m.claim(index);
    assert.equal(m.active,index);
    m.action('s');
    assert.equal(m.ball.kicker,index);
  }
});

test('A switches off the ball and only the selected player attempts the tackle', () => {
  const m=newMatch();
  m.claim(8);
  const initial=m.active;
  const nearest=m.nearest(m.ball,0,initial,false);
  m.action('a');
  assert.equal(m.active,nearest);
  assert.notEqual(m.active,initial);
  assert.equal(m.ball.owner,8);
  const target=m.target(m.active,up,false);
  m.action('a',up);
  assert.equal(m.active,target);
  m.action('s',up);
  assert(m.players[target].slide>0);
  assert.equal(m.players.filter(p=>p.slide>0).length,1);
});

test('a missed pass leaves selection available and restarts restore the kickoff player', () => {
  const m=newMatch();
  m.action('a',up);
  const receiver=m.active;
  m.players[receiver].x=500;
  m.tick(1/60,idle);
  assert.equal(m.ball.owner,null);
  assert.equal(m.active,receiver);
  m.action('a');
  assert.notEqual(m.active,receiver);
  m.kickoff(1);
  assert.equal(m.active,4);
  assert.equal(m.ball.owner,9);
  m.kickoff(0);
  assert.equal(m.active,m.ball.owner);
});

test('Q volleys an incoming high pass into another pass without using a special', () => {
  const m=newMatch();
  m.action('q',up);
  const receiver=m.active, p=m.players[receiver];
  Object.assign(m.ball,{z:14,loose:.4});
  m.action('q');
  assert.equal(p.check,0);
  assert.equal(m.ball.receiver,receiver);
  const origin={x:p.x-5,y:p.y+3,z:14};
  Object.assign(m.ball,origin);
  m.action('q',{x:1,y:0});
  assert.equal(m.ball.kicker,receiver);
  assert.notEqual(m.active,receiver);
  assert.equal(m.active,m.ball.receiver);
  for(const [key,value] of Object.entries(origin)) assert.equal(m.ball[key],value);
  assert(m.ball.vz>0 && p.volley>0);
  assert.equal(m.specials[0],5);
});
