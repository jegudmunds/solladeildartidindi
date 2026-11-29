// Pixel props for the short tackle close-up. All positions are pitch pixels.
const ink = '#162937';
const cream = '#fff2c1';
const colors = {
  k: ink, w: '#fff8dd', y: '#ffc650', r: '#e35d4d',
  a: '#53bdc1', b: '#337e91', s: '#bac8dc', d: '#626a98',
  o: '#a14e39', g: '#bfdaa0'
};

const herring = [
  '       kk       ',
  '      kbakk     ',
  'kk  kkabaabkk   ',
  'kbkkbaaaaaaaskk ',
  ' kbbaabbassakwk ',
  'kakkbssswwwsskk ',
  'kk  kkwwsskkk   ',
  '      kkak      ',
  '        kk      '
];

const boot = [
  '  kkkkk      ',
  '  kwwrk      ',
  '  krrrk      ',
  '  krrrwkk    ',
  '  krrorrwkk  ',
  '  krrorrryykk',
  '  kkkkkkkkkkk',
  '   kwk   kwk '
];

const gullUp = [
  '   kk      ',
  '  kwk  kk  ',
  ' kwsk kwwk ',
  'kwskkkwwkwy',
  ' kkwwwwwkyy',
  'kkkssswwk  ',
  ' kk kkkk   '
];

const gullDown = [
  '       kk  ',
  '      kwwk ',
  'kk  kkwwkwy',
  'kkkwwwwwkyy',
  '  kkswwsk  ',
  '   kwsskk  ',
  '    kwsk   ',
  '     kwk   ',
  '      kk   '
];

function sprite(c, rows, x, y, facing=1) {
  const left = -Math.floor(rows[0].length / 2);
  const top = -Math.floor(rows.length / 2);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(facing, 1);
  rows.forEach((row, j) => {
    for (let i=0; i<row.length; i++) {
      const color=colors[row[i]];
      if (!color) continue;
      c.fillStyle=color;
      c.fillRect(left+i, top+j, 1, 1);
    }
  });
  c.restore();
}

function sparkle(c, x, y, color) {
  x=Math.round(x); y=Math.round(y);
  c.fillStyle=ink;
  c.fillRect(x-3,y-1,7,3); c.fillRect(x-1,y-3,3,7);
  c.fillStyle=color;
  c.fillRect(x-2,y,5,1); c.fillRect(x,y-2,1,5);
}

function fishLeap(c, t, dir) {
  const leap=Math.min(1,t/.86);
  const x=dir*(4+leap*43);
  const y=-11-46*Math.sin(leap*Math.PI)+leap*10;
  c.fillStyle='#d6f6d3';
  for (let i=0; i<4; i++) {
    const drop=t*1.55-i*.09;
    if (drop<=0 || drop>=1) continue;
    const dx=dir*(6+drop*(19+i*5));
    const dy=-5-(15+i*3)*Math.sin(Math.PI*drop);
    c.fillRect(Math.round(dx),Math.round(dy),2,3);
  }
  if (t<.86) {
    c.save();
    c.translate(Math.round(x),Math.round(y));
    c.rotate(dir*(leap-.45)*1.65);
    sprite(c,herring,0,0,dir);
    c.restore();
  } else {
    const puff=(t-.86)/.14;
    c.fillStyle=cream;
    for (const side of [-1,1]) {
      c.fillRect(Math.round(x+side*(5+7*puff)),Math.round(-3-6*Math.sin(puff*Math.PI)),3,2);
    }
  }
}

function flyingBoots(c, t, dir) {
  for (let index=0; index<2; index++) {
    const flight=(t-index*.12)/.85;
    if (flight<0 || flight>1) continue;
    const side=index===0 ? dir : -dir;
    const x=side*(4+flight*(index===0?40:29));
    const y=-4-(index===0?46:34)*Math.sin(Math.PI*flight);
    c.save();
    c.translate(Math.round(x),Math.round(y));
    const turns=Math.round(flight*8)*Math.PI/4;
    c.rotate(side*turns);
    sprite(c,boot,0,0,side);
    c.restore();
    if (flight>.16 && flight<.68) {
      sparkle(c,x-side*8,y+7,index===0?cream:'#8ae4dd');
    }
  }
}

function dizzyGulls(c, t, dir) {
  const radius=11+12*Math.sin(Math.PI*t);
  for (let i=0; i<3; i++) {
    const phase=t*2*Math.PI + i*2*Math.PI/3;
    const x=dir*radius*Math.cos(phase);
    const y=-29+5*Math.sin(phase)-12*Math.sin(Math.PI*t);
    const facing=-dir*(Math.sin(phase)>=0?1:-1);
    if (i===2) {
      sparkle(c,x,y,'#ffd355');
    } else {
      const wingsUp=(Math.floor(t*9)+i)%2===0;
      sprite(c,wingsUp?gullUp:gullDown,x,y,facing);
    }
  }
}

const gags = [
  {draw:fishLeap, caption:'Síld í vasanum?!'},
  {draw:flyingBoots, caption:'Báðir skórnir í rangstöðu!'},
  {draw:dizzyGulls, caption:'Mávurinn heimtar víti!'}
];

export function drawTackleFX(c, x, y, progress, variant, dir=1) {
  if (!(progress>0 && progress<1)) return;
  const gag=gags[variant];
  if (!gag) return;
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.globalAlpha*=Math.min(1,progress*15,(1-progress)*9);
  const inward=x<60?1:x>580?-1:dir<0?-1:1;
  gag.draw(c,progress,inward);
  c.restore();
}

export function drawTackleCaption(c, width, height, progress, variant, lower=true) {
  if (!(progress>.12 && progress<.94)) return;
  const gag=gags[variant];
  if (!gag) return;
  c.save();
  c.font='bold 13px monospace';
  c.textBaseline='middle'; c.textAlign='center';
  const w=Math.ceil(c.measureText(gag.caption).width)+20;
  const x=Math.round((width-w)/2), y=lower?height-34:9;
  c.globalAlpha*=Math.min(1,(progress-.12)*10,(.94-progress)*12);
  // A stepped speech balloon with a little offset ink shadow.
  const balloon=(bx,by,color) => {
    c.fillStyle=color;
    c.fillRect(bx+3,by,w-6,21);
    c.fillRect(bx,by+3,w,15);
    c.fillRect(bx+11,by+19,10,4);
    c.fillRect(bx+11,by+23,5,3);
  };
  balloon(x+2,y+2,ink); balloon(x,y,ink);
  c.fillStyle=cream;
  c.fillRect(x+4,y+2,w-8,17); c.fillRect(x+2,y+4,w-4,13);
  c.fillRect(x+13,y+18,6,3); c.fillRect(x+13,y+21,2,2);
  c.fillStyle=ink;
  c.fillText(gag.caption,x+w/2,y+11);
  c.restore();
}
