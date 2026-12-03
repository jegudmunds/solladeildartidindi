// Fixture phase belongs to the club. Appearances are counted across the gameweek.
export const statusKinds={
  upcoming:{label:'Leikur fram undan',symbol:'',detail:'Leikur fram undan.'},
  playing:{label:'Leikur í gangi',symbol:'',detail:'Leikur félagsins stendur yfir.'},
  played:{label:'Kom við sögu',symbol:'✓',detail:'Kom við sögu í umferðinni.'},
  unused:{label:'Lék ekki',symbol:'−',detail:'Lék ekkert í umferðinni.'},
  finished:{label:'Leik lokið',symbol:'■',detail:'Þátttaka leikmannsins hefur ekki verið staðfest.'},
  unknown:{label:'Staða óljós',symbol:'?',detail:'Staða leiksins liggur ekki fyrir.'}
};

export function matchMarkers(player) {
  const {phase,games,hasStartedFixture}=player;
  // A named starter can already have a recorded GP before the first kickoff.
  const appeared=games>0 && (hasStartedFixture || phase==='playing' || phase==='finished');
  if(phase==='playing' || phase==='upcoming')return appeared?[phase,'played']:[phase];
  if(appeared)return ['played'];
  if(phase==='finished')return [games===0?'unused':'finished'];
  return ['unknown'];
}
