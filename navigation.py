"""Render the newspaper's primary navigation on every built page."""
from pathlib import Path
import re

SECTIONS = [('/', 'Fréttir'), ('/tolfraedi/', 'Tölfræði'),
            ('/saga/', 'Sögusafn'), ('/nylidaval/', 'Draft')]

def update_navigation(root: Path):
    for page in root.rglob('*.html'):
        section = '/' + page.relative_to(root).parts[0] + '/'
        if section not in dict(SECTIONS):
            section = '/'
        links = []
        for href, title in SECTIONS:
            current = ' aria-current="page"' if href == section else ''
            links.append(f'<a href="{href}"{current}>{title}</a>')
        nav = '<nav aria-label="Aðalvalmynd"><div class="wrap">' + ''.join(links) + '</div></nav>'
        html, count = re.subn(r'<nav\b[^>]*>.*?</nav>', nav, page.read_text(), count=1, flags=re.S)
        if count != 1:
            raise ValueError(f'Navigation missing in {page}')
        page.write_text(html)
