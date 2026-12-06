// Fantrax can include an open round in points-for before it posts the W–D–L record.
export function leagueStandings(official, board, checkedAt) {
  if (!Array.isArray(official) || !official.length) throw Error('Missing standings');
  const ids = new Set();
  const rows = official.map(team => {
    if (!team.teamName || !team.teamId || ids.has(team.teamId) ||
        !Number.isInteger(team.rank) || !/^\d+-\d+-\d+$/.test(team.points)) throw Error('Invalid standing');
    ids.add(team.teamId);
    const [wins, draws, losses] = team.points.split('-').map(Number);
    return {id:team.teamId, name:team.teamName, rank:team.rank, wins, draws, losses,
      played:wins+draws+losses, points:3*wins+draws};
  }).sort((a,b) => a.rank-b.rank);
  const lookup = new Map(rows.map(row => [row.id,row]));
  const sides = board?.matchups?.flatMap(m => [m.home,m.away]) ?? [];
  const matched = Number.isInteger(board?.period) && sides.length===rows.length &&
    new Set(sides.map(t=>t.id)).size===rows.length && sides.every(t=>ids.has(t.id) && Number.isFinite(t.adjusted));
  const projected = matched && rows.every(r=>r.played===board.period-1) &&
    (board.complete || sides.some(t=>t.adjusted!==0 || t.starters.some(p=>p.games>0)));
  if (matched) {
    for (const {home,away} of board.matchups) {
      for (const [team,other] of [[home,away],[away,home]]) {
        const row=lookup.get(team.id);
        row.opponent=other.name;
        row.score=team.adjusted;
        row.opponentScore=other.adjusted;
        if (projected) {
          const started=board.complete || team.adjusted!==0 || other.adjusted!==0 ||
            [...team.starters,...other.starters].some(p=>p.games>0);
          row.projectedPoints=row.points+(started ? (team.adjusted>other.adjusted?3:Number(team.adjusted===other.adjusted)) : 0);
        }
      }
    }
  }
  if (projected) {
    rows.sort((a,b)=>b.projectedPoints-a.projectedPoints || a.rank-b.rank);
    rows.forEach((row,i)=>{
      row.projectedRank=i && row.projectedPoints===rows[i-1].projectedPoints ? rows[i-1].projectedRank : i+1;
    });
  }
  return {checkedAt, period:matched ? board.period : null, scoresAt:matched ? board.updatedAt : null,
    projected:Boolean(projected), through:Math.min(...rows.map(r=>r.played)), rows};
}
