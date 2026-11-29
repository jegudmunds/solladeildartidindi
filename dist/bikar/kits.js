// Sprite overlays use the footballer's local pixel grid, facing right.
// A dot leaves the underlying shirt, hair or skin visible.
const ink = '#162937';
const light = '#fff5d5';

function sprite(x, y, rows) {
  const runs = [];
  for (const [row, pixels] of rows.entries()) {
    for (let left = 0; left < pixels.length;) {
      let right = left + 1;
      while (pixels[right] === pixels[left]) right++;
      if (pixels[left] !== '.') runs.push([x + left, y + row, right - left, pixels[left]]);
      left = right;
    }
  }
  return runs;
}

// Helmet, hair and face occupy about twelve pixels. Give each silhouette a
// strong edge and keep a few skin pixels clear around the mouth and nose.
const visor = sprite(-7,-24,[
  '.IIIIIIIIIIIIII',
  'IIIkkkkkkkkkkLI',
  '...IkkhkkIkkhLI',
  '....IkkkI.IkkI.'
]);
const aviators = sprite(-7,-24,[
  '....LLLLL.LLLLL',
  '.IIIhhhhIIIhhhI',
  '...IhLLhI.IhLhI',
  '....IhhI...IhI.',
  '.....II.....I..'
]);
const bucket = sprite(-9,-32,[
  '.....IIIIIII......',
  '....IhhhhhhhI.....',
  '....IhhLhhhhI.....',
  '...IhhhhhhhhhI....',
  '...IkkkkkkkkkI....',
  '.IIhhhhhhhhhhhII..',
  'IhhhhhhhhhhLLLLhI.',
  '.IIIIIIIIIIIIIIII.'
]);
const souwester = sprite(-10,-32,[
  '.......IIIII.......',
  '......IhhLLhII.....',
  '.....IhhhLLhhhI....',
  '....IhhhhhhhhhI....',
  '...IhhhhkkkkkkII...',
  '..IhhhhhhhhhhLLLII.',
  '.IhhhhhIIIIIIIIIII.',
  'IhhhhII............',
  '.IhhI..............',
  '..II...............'
]);
const headband = sprite(-9,-27,[
  '....hhhhhhhhhhhhh.',
  '...khhhLLLLhhhhhh.',
  '..IhhIIIIIIIIIIII.',
  '.IhhI.............',
  'IhhI..............',
  '.II...............'
]);
const knitCap = sprite(-7,-33,[
  '......hhh......',
  '.....hhLhh.....',
  '......hhh......',
  '....IIkkkII....',
  '...IhkkLkkhI...',
  '..IhkkhLhkkhI..',
  '.IhhhkhLhkhhhI.',
  'IkkLkkLkkLkkLkI',
  'IhhhhhhhhhhhhhI'
]);
const jockey = sprite(-7,-32,[
  '.....IIIIII........',
  '...IIkkLkkhII......',
  '..IkkkLLLkhhhI.....',
  '.IkkkLLLLkhhhhI....',
  '.IkkkLLLLkhhhhI....',
  'IhhhhhhhhhhhhhhII..',
  '.IIIIIIIIIIIkkkkkII',
  '............IIIIIII'
]);
const workGoggles = sprite(-7,-28,[
  '...IIIII..IIIII..',
  '..IhhhhIIIIhhhI..',
  '.IhhLLhIkkIhLLhI.',
  'IkkIhhIkkkkIhhI..',
  '....II......II...'
]);
const flatCap = sprite(-8,-31,[
  '.......IIIIII.....',
  '....IIIhhhkhhII...',
  '..IIhhhhhhkkhhhI..',
  '.IhhhhhLLhhkhhhhI.',
  'IhhhhhhhhhhkkhhhI.',
  '.IkkkkkkkkkkkIIIII',
  '..IIIIIIII...III..'
]);

// Body motifs leave the match shirt underneath and use T for its trim. Clubs keep
// their identifying details, and keepers retain their own jerseys and gloves.
const flames = sprite(-5,-17,[
  '.........T.',
  '...T.....TT',
  '...TT...TTT',
  '.T.TT..TTLT',
  'TTTTTTTTLLT',
  'TLTTLTTLLLT',
  'TTTLLTTTTTT'
]);
const expedition = sprite(-5,-16,[
  'kkk...Ihhhh',
  'hhL...IhLhh',
  'kII...Ihhhh',
  'hhh...Ihhhh',
  'kkk...Ikkkk',
  'hhh...Ihhhh'
]);
const teeth = sprite(-5,-17,[
  'LLLLLLLLLLL',
  'LhhLLLhhLLL',
  '.LL.LLL.LL.',
  '.LL..L..LL.',
  '..L.....L..'
]);
const mariner = sprite(-5,-17,[
  'LLLLLLLLLLL',
  '...........',
  '...........',
  'LLLLLLLLLLL',
  '...........',
  '...........',
  'LLLLLLLLLLL'
]);
const sweater = sprite(-5,-17,[
  'TT..TTT..TT',
  '.TT.T.T.TT.',
  '..TT...TT..',
  '...T...T...',
  '....TTT....',
  '...........',
  'T.T.T.T.T.T'
]);
const singlet = sprite(-5,-17,[
  'kTk.....kTk',
  'kTk.....kTk',
  'kTTk...kTTk',
  'kkTTkkkTTkk',
  'kkkTTTTTkkk',
  'kkkkTTTkkkk',
  'kkkkkkkkkkk'
]);
const silks = sprite(-5,-17,[
  '..T....T...',
  '.TTT..TTT..',
  'TTTTTTTTTTT',
  '.TTT..TTT..',
  '..T....T...',
  '...........'
]);
const overalls = sprite(-5,-17,[
  '.kk.....kk.',
  '.kL.....Lk.',
  '.kk.....kk.',
  '.kkkkkkkkk.',
  'kkkhhhkkkkk',
  'kkkhLLkkkkk',
  'kkkkkkkkkkk'
]);
const fieldVest = sprite(-5,-16,[
  'hhkh..Ihhhh',
  'hhhh..IhhLh',
  'ILLh..IkkkI',
  'IhhI..IhhhI',
  'kkkh..Ikkkk',
  'hhhk..Ihhhh'
]);
const waistcoat = sprite(-5,-17,[
  'kkLLLLLLLkk',
  'kkThhThhTkk',
  'kkkLhLhLkkk',
  'kkkLLLLLkkk',
  'kkkkLLLkkkk',
  'kkkkkLkhkkk',
  'kkkkkkkkkkk'
]);

const kits = {
  HEK: {head:visor, shirt:flames, h:'#fe954d', k:'#512e52'},
  VIL: {head:bucket, shirt:expedition, h:'#e0b569', k:'#62513b'},
  'FÓT': {head:headband, shirt:teeth, h:'#f1644e', k:'#95423d'},
  HJA: {head:souwester, shirt:mariner, h:'#ffca3a', k:'#c38227'},
  BOL: {head:knitCap, shirt:sweater, h:'#eb7254', k:'#4d4c55'},
  BER: {head:aviators, shirt:singlet, h:'#84d8db', k:'#5d334c'},
  FOL: {head:jockey, shirt:silks, h:'#c06938', k:'#634537'},
  FLU: {head:workGoggles, shirt:overalls, h:'#80c5da', k:'#354859'},
  MOS: {head:bucket, shirt:fieldVest, h:'#9ab668', k:'#506543'},
  TEV: {head:flatCap, shirt:waistcoat, h:'#b88459', k:'#60423c'}
};

function drawSprite(c,runs,style,trim) {
  for (const [x,y,width,color] of runs) {
    c.fillStyle = color==='I' ? ink : color==='L' ? light : color==='T' ? trim : style[color];
    c.fillRect(x,y,width,1);
  }
}

export function drawKit(c,team,keeper) {
  const style = kits[team.code];
  if (!style) return;
  if (!keeper) drawSprite(c,style.shirt,style,team.trim);
  drawSprite(c,style.head,style,team.trim);
}
