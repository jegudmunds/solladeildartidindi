const clubNames = {
  "ARS": "Arsenal",
  "AVL": "Aston Villa",
  "BHA": "Brighton & Hove Albion",
  "BOU": "AFC Bournemouth",
  "BRF": "Brentford",
  "BUR": "Burnley",
  "CHE": "Chelsea",
  "COV": "Coventry City",
  "CRY": "Crystal Palace",
  "EVE": "Everton",
  "FUL": "Fulham",
  "HUL": "Hull City",
  "IPS": "Ipswich Town",
  "LEE": "Leeds United",
  "LEI": "Leicester City",
  "LIV": "Liverpool",
  "LUT": "Luton Town",
  "MCI": "Manchester City",
  "MUN": "Manchester United",
  "NEW": "Newcastle United",
  "NOR": "Norwich City",
  "NOT": "Nottingham Forest",
  "SHU": "Sheffield United",
  "SOU": "Southampton",
  "SUN": "Sunderland",
  "TOT": "Tottenham Hotspur",
  "WAT": "Watford",
  "WBA": "West Bromwich Albion",
  "WHU": "West Ham United",
  "WOL": "Wolverhampton Wanderers"
};

function playerLabel(name, code, fullName = name) {
  const label = document.createElement('span');
  label.className = 'epl-player';
  if (Object.hasOwn(clubNames, code)) {
    const crest = document.createElement('img');
    crest.src = '/epl/' + code + '.png';
    crest.alt = clubNames[code];
    crest.title = clubNames[code];
    crest.width = crest.height = 22;
    label.append(crest);
  }
  if (fullName === name) {
    label.append(document.createTextNode(name));
  } else {
    label.title = fullName;
    const short = document.createElement('span');
    short.textContent = name;
    short.setAttribute('aria-hidden', 'true');
    const full = document.createElement('span');
    full.className = 'visually-hidden';
    full.textContent = fullName;
    label.append(short, full);
  }
  return label;
}
