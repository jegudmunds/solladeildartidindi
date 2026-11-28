const teamPhotos = {
  'Boltavörðuheiði': '0.webp', 'Berandi': '1.webp', 'Team villist': '2.webp',
  'Fótakurlarinn': '3.webp', 'Fludeskum': '4.webp', 'Hjalteyri FC': '5.webp',
  'Mosi frændi': '6.jpg', 'Folar Jóns': '7.jpg', 'Hekla': '8.webp', 'Tevatnið': '9.webp'
};
function fantasyTeamLabel(name) {
  const label = document.createElement('span');
  label.className = 'fantasy-team';
  let icon;
  if (Object.hasOwn(teamPhotos, name)) {
    icon = document.createElement('img');
    icon.src = '/myndir/' + teamPhotos[name];
    icon.alt = '';
  } else {
    icon = document.createElement('span');
    const words = name.split(/\s+/);
    icon.textContent = (words.length === 1 ? name.slice(0,2) : words[0][0] + words.at(-1)[0]).toLocaleUpperCase('is');
    icon.setAttribute('aria-hidden', 'true');
  }
  icon.className = 'team-avatar';
  label.append(icon, document.createTextNode(name));
  return label;
}
