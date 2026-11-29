// Four-color match sprites. Each row is one pitch pixel high.
const sprites = {
  HEK: {
    colors:['#532536','#ff652c','#ffcb39','#fffbd3'],
    art:[
      '    xx   x     ',
      '     xax xx    ',
      '  xx  xaaxaaxx ',
      '   xaaxbaabbax ',
      ' xxabbabbccbbax',
      'xaaaabbbcccbcax',
      '  xaaabcccccbax',
      '    xaabcccbax ',
      '  xxaaabbbax   ',
      '     xxxxx     ',
    ]
  },
  VIL: {
    colors:['#38284a','#9576d0','#ffcf42','#fff7c6'],
    art:[
      '      xxx      ',
      '    xxbbaxx    ',
      '   xbbcbbabx   ',
      '  xbbcccbbabx  ',
      ' xbbbcxcbbbaxx ',
      ' xbbbxxxcccbbx ',
      ' xbbaxccxbbbbx ',
      '  xbabbbxbbax  ',
      '   xaaabbbax   ',
      '    xxaaaxx    ',
      '      xxx      ',
    ]
  },
  FÓT: {
    colors:['#2d405b','#7ac9d9','#f5e7c4','#ffffff'],
    art:[
      '   xxx  xxx   ',
      '  xccbxccbcx  ',
      ' xccccccbbbcx ',
      ' xbccccccbbbx ',
      ' xbbccccccbbx ',
      '  xbbbccbbbx  ',
      '   xbbaabax   ',
      '   xbbxxbax   ',
      '   xbax xbax  ',
      '    xx   xx   ',
    ]
  },
  HJA: {
    colors:['#163955','#3fa1bd','#92e1e2','#fff5d3'],
    art:[
      '        xx       ',
      '       xbax      ',
      'xx   xxxbaxxxx   ',
      'xax xccccccbbbx  ',
      'xbbxbbbbbbbcxcax ',
      ' xabbbbbabbcccccx',
      'xbbbxaabbbaaaax  ',
      'xax  xxxxxbbxx   ',
      'xx       xax     ',
      '         xx      ',
    ]
  },
  BOL: {
    colors:['#383d4f','#777788','#d9c49c','#fff2cd'],
    art:[
      '      xxx      ',
      '     xcbax     ',
      '    xbbbax     ',
      '   xxxxxxxx    ',
      '   xcbbbbaax   ',
      '  xbbbbbaax    ',
      '  xxxxxxxxxx   ',
      ' xccbbbbbbaax  ',
      'xbbbbbbaaaaaax ',
      ' xxxxxxxxxxxx  ',
    ]
  },
  BER: {
    colors:['#302138','#a22e58','#ff8191','#ffebb9'],
    art:[
      '  xx           xx  ',
      ' xbbx         xbbx ',
      ' xcbxxx     xxxcbx ',
      ' xcbxaxxxxxxxaxcbx ',
      'xxcbxbcccccccbxcbxx',
      'xaxbxabbaaaaabxbxax',
      'xxabxaxxxxxxxaxabxx',
      ' xabxxx     xxxabx ',
      ' xabx         xabx ',
      '  xx           xx  ',
    ]
  },
  FOL: {
    colors:['#422738','#9e5b3c','#ffc276','#fff4ce'],
    art:[
      '  xxx     xxx  ',
      ' xccbx   xccbx ',
      ' xbbax   xbbax ',
      ' xbcax   xbcax ',
      ' xbbax   xbbax ',
      ' xbcax   xbcax ',
      '  xbbax xbbax  ',
      '  xbcbbxbbbbx  ',
      '   xbbbbcbax   ',
      '    xxaaaxx    ',
      '      xxx      ',
    ]
  },
  FLU: {
    colors:['#372741','#897494','#d4bfcd','#fff1d9'],
    art:[
      '     xxxxx    ',
      '   xxccbbaxx  ',
      '  xccccbbbaax ',
      ' xcccbbbbbbax ',
      ' xcxxbbbxxbbx ',
      ' xxxxxbxxxxax ',
      '  xbbbbxbbax  ',
      '   xacccbaax  ',
      '    xbxbbxx   ',
      '    xx xx     ',
    ]
  },
  MOS: {
    colors:['#263b32','#875439','#8cce43','#f4e89e'],
    art:[
      '       x  xx    ',
      '   xx xbx xbx   ',
      '   xbxxbbxbbx x ',
      ' x xbccbbcbbxbx ',
      ' xbbbcbbcbbcbx  ',
      'xbccbbcbbbbbbbx ',
      ' xbbbbaaabbabx  ',
      '  xabaaaaaabx   ',
      '   xaaxaxaxx    ',
      '   xx xax xx    ',
      '      xx        ',
    ]
  },
  TEV: {
    colors:['#3c3139','#ba6c43','#ffbb72','#fff2cf'],
    art:[
      '     xxxx       ',
      '     xbbx       ',
      '   xxxxxxxx     ',
      '  xcbbbbbbax    ',
      'xxaxcbbbbbbx  xx',
      'x xxxcbbbbax xcx',
      'x x xcbbbbaxbax ',
      ' xaxxbbbbbbaax  ',
      '  xxabbbbaaxx   ',
      '    xaaaaax     ',
      '     xxxxx      ',
    ]
  }
};

// Collect horizontal runs once. Live frames just blit the colored runs.
for (const sprite of Object.values(sprites)) {
  const ox=Math.floor(Math.max(...sprite.art.map(row=>row.length))/2);
  const oy=Math.floor(sprite.art.length/2);
  sprite.runs=sprite.colors.map(()=>[]);
  sprite.art.forEach((row,y)=>{
    for (const match of row.matchAll(/(x+|a+|b+|c+)/g)) {
      const ink='xabc'.indexOf(match[0][0]);
      sprite.runs[ink].push([match.index-ox,y-oy,match[0].length]);
    }
  });
}

function box(c,x,y,w,h,ink) {
  c.fillStyle=ink;
  c.fillRect(Math.round(x),Math.round(y),w,h);
}

function shine(c,x,y,ink) {
  box(c,x-2,y,5,1,ink);
  box(c,x,y-2,1,5,ink);
}

// Each mark sits in the slipstream behind the flying sprite.
function trail(c,code,x,y,n,age) {
  const beat=Math.sin(age*17+n*1.8);
  const ink=sprites[code].colors;
  switch (code) {
    case 'HEK': {
      const h=2+(5-n);
      box(c,x,y-h/2+beat*2,7-n,h,n<3?ink[1]:'#a7453f');
      box(c,x+2,y-h/2+beat*2,5-n,2,ink[2]);
      box(c,x-1,y-5-Math.abs(beat)*3,2,2,ink[1]);
      break;
    }
    case 'VIL': {
      const flip=n%2?-1:1;
      const yy=y+flip*(2+2*beat);
      box(c,x-3,yy,5,2,ink[2]);
      box(c,x+1,yy+flip*2,2,2,ink[3]);
      box(c,x-1,yy+flip*4,2,1,ink[1]);
      break;
    }
    case 'FÓT':
      if (n%2) shine(c,x,y+beat*5,ink[3]);
      else {
        box(c,x-2,y-2,5,3,ink[0]);
        box(c,x-1,y-2,3,2,ink[3]);
        box(c,x-1,y+1,1,2,ink[1]);
        box(c,x+1,y+1,1,2,ink[1]);
      }
      break;
    case 'HJA': {
      const yy=y-4-Math.abs(beat)*5;
      box(c,x-1,yy,3,1,ink[2]); box(c,x-2,yy+1,1,2,ink[3]);
      box(c,x+2,yy+1,1,2,ink[1]); box(c,x-1,yy+3,3,1,ink[2]);
      box(c,x-2,y+3+beat*2,4,1,ink[2]); break;
    }
    case 'BOL':
      box(c,x-2,y+beat*4,4,3,ink[0]);
      box(c,x-2,y-1+beat*4,3,2,ink[2]);
      box(c,x+3,y+5+beat*5,2,2,ink[1]);
      break;
    case 'BER': {
      const off=(n%2?1:-1)*4+beat;
      box(c,x-3,y+off,6,2,ink[0]);
      box(c,x-3,y+off,5,1,ink[3]); break;
    }
    case 'FOL': {
      const yy=y+(n%2?4:-4)+beat;
      box(c,x-2,yy-2,1,4,ink[0]); box(c,x+2,yy-2,1,4,ink[0]);
      box(c,x-1,yy+1,3,1,ink[2]); box(c,x-1,yy+2,3,1,ink[0]);
      break;
    }
    case 'FLU': {
      const yy=y-n*1.25+2*beat, w=5+n;
      box(c,x-w/2,yy-2,w,5,ink[1]);
      box(c,x-w/2+2,yy-4,w-3,7,ink[1]);
      box(c,x-w/2+1,yy-2,3,2,ink[2]);
      break;
    }
    case 'MOS': {
      const yy=y+beat*(2+n);
      box(c,x-2,yy,5,2,ink[0]); box(c,x,yy-2,3,3,ink[2]);
      box(c,x-2,yy-1,2,2,ink[3]); box(c,x-1,y+5+n,2,2,ink[1]);
      break;
    }
    case 'TEV': {
      const yy=y-n*1.7+2*beat;
      box(c,x,yy+1,3,1,ink[2]); box(c,x+2,yy-2,2,3,ink[3]);
      box(c,x+1,yy-3,2,1,ink[3]); break;
    }
  }
}

export function drawSignature(c,b) {
  const sprite=sprites[b.signature];
  if (!sprite) return false;
  const age=b.loose||0, altitude=Math.round(b.z||0);
  const x=Math.round(b.x), y=Math.round(b.y);
  box(c,x-6,y-1,13,3,'#20463696');
  box(c,x-3,y-2,7,1,'#20463696');
  const dy=b.vy-(b.vz||0), speed=Math.hypot(b.vx,dy)||1;
  const step=Math.min(6,1+age*45);
  c.save();
  c.translate(x,y-altitude-3);
  c.scale(b.vx<0?-1:1,1);
  for(let n=5;n>=1;n--) {
    const d=n*step;
    trail(c,b.signature,-Math.abs(b.vx)/speed*d,-dy/speed*d,n,age);
  }
  const bob=Math.round(Math.sin(age*25));
  for(const [i,runs] of sprite.runs.entries()) {
    c.fillStyle=sprite.colors[i];
    for(const [left,top,width] of runs) c.fillRect(left,top+bob,width,1);
  }
  c.restore();
  return true;
}
