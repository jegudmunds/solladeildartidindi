import {snapshot} from './squads.js';

const styles = {
  drive: {style:'Beinar sóknir og þung skot', pace:1.01, press:.86, width:.52, passing:.46, power:1.11, bend:.10, lift:.18},
  curve: {style:'Kantspil og skrúfuð skot', pace:1.04, press:.52, width:.94, passing:.74, power:1.01, bend:.92, lift:.35},
  lob: {style:'Skyndisóknir og vippur yfir markvörðinn', pace:1.06, press:.32, width:.76, passing:.60, power:.98, bend:-.18, lift:.85},
  knuckle: {style:'Stuttar sendingar og svífandi skot', pace:.98, press:.62, width:.38, passing:.91, power:1.04, bend:-.78, lift:.46}
};

const clubs = [
  ['Hekla', 'HEK', '#ab63ec', '#302148', '#ffb431', 'drive', 'Gosstrókurinn'],
  ['Team villist', 'VIL', '#ffd442', '#233454', '#f36c39', 'curve', 'Villuskotið'],
  ['Fótakurlarinn', 'FÓT', '#2eaeed', '#203248', '#e96342', 'drive', 'Tannskotið'],
  ['Hjalteyri FC', 'HJA', '#54e3db', '#184666', '#ffcd46', 'lob', 'Síldarstökk'],
  ['Boltavörðuheiði', 'BOL', '#66b572', '#223d43', '#dae7b9', 'knuckle', 'Vörðuskotið'],
  ['Berandi', 'BER', '#f37c94', '#3c2650', '#99e8bc', 'drive', 'Lyftistöngin'],
  ['Folar Jóns', 'FOL', '#f5ebd2', '#624535', '#c56137', 'curve', 'Hófsparkið'],
  ['Fludeskum', 'FLU', '#e46146', '#252e39', '#fff1c8', 'knuckle', 'Reykslæðan'],
  ['Mosi frændi', 'MOS', '#a8cf53', '#314d32', '#e6efb5', 'lob', 'Mosalyftan'],
  ['Tevatnið', 'TEV', '#d28c55', '#493332', '#ffe0a2', 'curve', 'Ketilboginn']
];

// Rank decides who plays. Assign arcade positions within that five only.
function onPitch(ranked) {
  const remaining = [...ranked];
  const keeper = remaining.find(p => p.position === 'G') ?? remaining.at(-1);
  remaining.splice(remaining.indexOf(keeper), 1);
  const forward = remaining.find(p => p.position === 'F') ?? remaining[0];
  remaining.splice(remaining.indexOf(forward), 1);
  const defender = remaining.find(p => p.position === 'D') ?? remaining.at(-1);
  remaining.splice(remaining.indexOf(defender), 1);
  return [keeper, defender, ...remaining, forward].map((player, role) => {
    const rank = ranked.indexOf(player);
    const seed = Array.from(player.name).reduce((v, ch) => (v * 31 + ch.codePointAt(0)) >>> 0, 0);
    return {...player, number:[1,4,7,8,9][role], pace:1.035-rank*.012,
      finish:1.06-rank*.016, face:seed%5, look:((seed>>>5)%96)/100};
  });
}

export const teams = clubs.map(([name,code,kit,shorts,trim,shotType,shotName]) => ({
  name,code,kit,shorts,trim,shotType,shotName,...styles[shotType],
  ranked:snapshot.clubs[name], players:onPitch(snapshot.clubs[name])
}));
export const squadDate = snapshot.date;
