import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Match} from '../dist/bikar/match.js';
import {teams} from '../dist/bikar/teams.js';

test('all ten clubs have distinct flights that reach the goal from either end',()=>{
  const shapes=new Set();
  for(const team of teams){
    for(const side of [0,1]){
      const m=new Match(team,team);
      m.start();
      const shooter=side?9:4;
      for(const p of m.players) Object.assign(p,{x:320,y:67,down:5});
      Object.assign(m.players[shooter],{x:320,y:190,down:0});
      m.claim(shooter);
      m.shoot(shooter,true,1);
      assert.equal(m.ball.signature,team.code);
      assert.equal(m.specials[side],4);
      const y=[],z=[];
      for(let n=0;n<240 && m.phase==='playing';n++){
        m.tick(1/120);
        y.push(m.ball.y);z.push(m.ball.z);
      }
      assert.equal(m.score[side],1,team.code);
      assert(z.every(Number.isFinite) && y.every(Number.isFinite));
      if(side===0) shapes.add([.2,.4,.6,.8].map(t=>Math.round(z[Math.floor(t*z.length)])).join(','));
    }
  }
  assert.equal(shapes.size,10);
});

test('only standout tackles trigger a cut-in and each respects the cooldown',()=>{
  const m=new Match(teams[0],teams[1]);
  m.start();
  const steal=(slide)=>{
    m.claim(8);
    m.players[4].slide=slide;
    m.winChallenge(4);
  };
  steal(0);assert.equal(m.highlight,null);
  steal(.2);const gag=m.highlight.variant;
  assert.equal(m.highlight.victim,8);
  for(let n=0;n<100;n++)m.tick(1/60);
  assert.equal(m.highlight,null);
  steal(.2);assert.equal(m.highlight,null);
  m.now+=11;
  steal(.2);assert.equal(m.highlight.variant,(gag+1)%3);
  m.kickoff(1);assert.equal(m.highlight,null);
});

test('catching or passing clears the special effect immediately',()=>{
  const m=new Match(teams[0],teams[1]);
  m.start();m.action('both');
  assert.equal(m.ball.signature,'HEK');
  m.claim(1);assert.equal(m.ball.flight,null);assert.equal(m.ball.signature,null);
  m.action('a');assert.equal(m.ball.powered,false);assert.equal(m.ball.flight,null);
});
