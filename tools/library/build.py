"""Generate the static tarot library (deck + card pages) from the deck manifests.

    python3 tools/library/build.py

Reads public/cards/decks/<id>/manifest.json and writes:
  public/library/tarot/index.html                   library home (/library itself is the astrology chart explorer, library.html)
  public/library/tarot/<deck>/index.html            deck page: history, provenance, card gallery
  public/library/tarot/<deck>/<card-slug>/index.html  card page: art, history, meanings
  public/sitemap.xml                                library URLs between the LIBRARY markers
  public/pinterest.xml                              opt-in historical card images, one item per card
Idempotent: the public/library folder is rebuilt from scratch every run.
Only decks in DECKS are published; a card is published only when it has a complete meaning.
"""
import html, json, os, re, shutil
from xml.etree import ElementTree as ET
from urllib.parse import quote

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PUB = os.path.join(ROOT, 'public')
OUT = os.path.join(PUB, 'library')
BASE = 'https://divinary.app'  # canonical host; cast.mysticmadnesstarot.com still serves the same site (printed QR codes)
SHOP = 'https://www.mysticmadnesstarot.com/shop?utm_source=library&utm_medium=web'

# Published decks, in library order. Remove an id here to unpublish it (pages and sitemap entries go away).
DECKS = ['rws-1909', 'hokusai-fuji', 'koson-animals', 'sascha-schneider', 'halloween-cards', 'thought-forms', 'spirit-photographs', 'fearsome-creatures', 'night-parade', 'dance-of-death', 'infernal-dictionary', 'seals-and-spirits', 'rackham-ink', 'blake-dante', 'hilma-af-klint', 'svyatki-oracle', 'harry-clarke', 'simeon-solomon', 'posada-street', 'aldrovandi-monsters', 'lilac-fairy', 'bloch-fishes', 'redoute-lilies', 'wonder-clock', 'bamberg-apocalypse', 'leiden-aratea', 'dore-bible', 'pairraud', 'lenormand-daveluy', 'prophets-sibyls', 'aztec-daysigns', 'tres-riches-heures', 'book-of-wonders', 'ravi-varma', 'tsakli', 'borbonicus', 'jeu-de-la-main', 'petit-etteilla', 'petit-oracle', 'oracle-des-dames', 'lenormand-dondorf', 'lenormand-reutlingen', 'livre-du-destin', 'petit-sorcier', 'ladies-oracle', 'minchiate', 'etteilla', 'grand-lenormand', 'sibylle-salons', 'falconnier-1896', 'french-bonne-aventure', 'elder-futhark', 'ogham', 'geomancy', 'atalanta-fugiens', 'cellarius-harmonia', 'rackham-tales', 'dulac-tales', 'grandville-flowers', 'temple-flora', 'lambspring', 'mucha-panels', 'hevelius-sky', 'kuniyoshi-heroes', 'hiroshige-provinces', 'sola-busca', 'marseille-dodal', 'wirth-1889', 'papus-1909', 'etteilla-i-1789', 'etteilla-ii-1890', 'etteilla-iii-1865', 'minchiate-baragioli', 'game-of-hope-1799', 'hofamterspiel-1455', 'cloisters-1475', 'haeckel-forms', 'splendor-solis', 'blake-job', 'yoshitoshi-ghosts', 'redoute-roses', 'audubon-birds', 'merian-insects', 'dore-comedy', 'visconti-sforza', 'cary-yale', 'iching', 'urania-mirror', 'mantegna-tarocchi', 'besancon-renault', 'caraglio-gods', 'egyptian-pantheon', 'yoshitoshi-moon', 'aesop-fables', 'bauer-folklore']
NEED = ('context', 'upright', 'reversed', 'keywordsUp', 'keywordsRev')

e = lambda s: html.escape(str(s or ''), quote=True)


def slugify(s):
    s = s.lower().replace('&', 'and')
    s = re.sub(r"[’'().]", '', s)
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s


def clip(s, n=155):
    s = re.sub(r'\s+', ' ', s).strip()
    return s if len(s) <= n else s[:n].rsplit(' ', 1)[0].rstrip(',;:') + '…'


def page(title, desc, path, body, og_image=None, crumbs=None):
    url = BASE + path
    img = og_image or BASE + '/icon-512.png'
    bc = ''
    if crumbs:
        bc = '<nav class="crumbs" aria-label="Breadcrumb">' + ' / '.join(
            f'<a href="{e(h)}">{e(t)}</a>' if h else f'<span aria-current="page">{e(t)}</span>' for t, h in crumbs) + '</nav>'
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{e(url)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Divinary"><meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{e(url)}"><meta property="og:image" content="{e(img)}">
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/icon-192.png">
<link rel="stylesheet" href="/seo.css"><link rel="stylesheet" href="/library/library.css?v=3"></head><body>
<header><a href="/">Divinary · Mystic Madness Tarot Co.</a><nav aria-label="Site"><a href="/library/tarot/">Tarot library</a><a href="/">Reading table</a><a href="{e(SHOP)}">Shop</a></nav></header>
<main>{bc}{body}
<section class="library-shop" aria-label="From our studio">
  <div id="library-shop-carousel" hidden></div>
  <a class="library-shop-link" href="{e(SHOP)}">Explore our shop →</a>
</section>
</main>
<footer><nav aria-label="Explore more"><a href="/library/tarot/">Tarot library</a><a href="/">Free reading table</a><a href="/tarot-dice">Tarot dice</a><a href="/divination-dice">Divination dice</a><a href="{e(SHOP)}">Mystic Madness shop</a></nav>
<p class="fine">Meanings are modern reflective readings written for Divinary. They are not claims about how these cards were read in their own time.</p></footer>
<script type="module" src="/library/shop-carousel.js?v=1"></script>
</body></html>
'''


def write(path, text):
    full = os.path.join(PUB, path.lstrip('/'), 'index.html') if path.endswith('/') else os.path.join(PUB, path.lstrip('/'))
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w').write(text)


def card_label(c):
    """What is actually printed: Roman number for trumps (Marseille order), rank and suit otherwise."""
    if c['arcana'] == 'major':
        return f"Trump {c['shortLabel']}" if c['shortLabel'] not in ('0', '') else 'Unnumbered / 0'
    if c['arcana'] == 'oracle':
        return f"{c.get('suitName') or 'Oracle'} · No. {c['rank']}"
    return f"{c.get('suitName') or ''}"


def pinterest_item(channel, manifest, card, path, image_path):
    """Fail closed: opt-in alone does not override missing or proprietary rights."""
    rights = card.get('rights', '').lower()
    license_text = manifest.get('artworkLicense', '').lower()
    source = card.get('source') or ''
    if (not re.search(r'public domain|cc0', rights)
            or not re.search(r'public domain|cc0', license_text)
            or re.search(r'mystic madness|proprietary|©|gallica|bnf|confirm|authorization', license_text + ' ' + rights + ' ' + source.lower())
            or not source.startswith('https://')
            or not re.fullmatch(r'cards/[a-zA-Z0-9_-]+\.webp', card['image'])):
        raise ValueError(f"Pinterest rights/image check failed: {manifest['id']}/{card['id']}")
    item = ET.SubElement(channel, 'item')
    ET.SubElement(item, 'title').text = clip(f"{card['name']} · {manifest['name']} | Card meaning", 99)
    ET.SubElement(item, 'description').text = clip(f"{card['meaning']['context']} {card['meaning']['upright']}", 465) + " Explore the card on Divinary."
    ET.SubElement(item, 'link').text = BASE + path + '?utm_source=pinterest&utm_medium=organic&utm_campaign=historical_library'
    ET.SubElement(item, 'guid', isPermaLink='false').text = f"divinary:historical:{manifest['id']}:{card['id']}"
    ET.SubElement(item, '{http://search.yahoo.com/mrss/}content', url=BASE + quote(image_path, safe='/'),
                  type='image/webp', medium='image')


def pinterest_feed():
    ET.register_namespace('media', 'http://search.yahoo.com/mrss/')
    rss = ET.Element('rss', version='2.0')
    channel = ET.SubElement(rss, 'channel')
    ET.SubElement(channel, 'title').text = 'Divinary · Historical Tarot & Divination'
    ET.SubElement(channel, 'link').text = BASE + '/library/tarot/'
    ET.SubElement(channel, 'description').text = 'Historical card artwork, history and meanings from Divinary.'
    return rss, channel


def build():
    if os.path.isdir(OUT):
        for name in os.listdir(OUT):
            p = os.path.join(OUT, name)
            if name not in ('library.css', 'shop-carousel.js'):
                shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    urls, decks = ['/library/tarot/'], []
    rss, channel = pinterest_feed()
    for did in DECKS:
        m = json.load(open(os.path.join(PUB, 'cards', 'decks', did, 'manifest.json')))
        cards = [c for c in m['cards'] if c.get('meaning') and all(c['meaning'].get(k) for k in NEED)]
        if not cards:
            continue
        slugs, seen = {}, set()
        for c in cards:
            s = slugify(c['name'])
            while s in seen:
                s += '-' + c['id'].split('-')[1]
            seen.add(s); slugs[c['id']] = s
        about = m.get('about') or {}
        dpath = f'/library/tarot/{did}/'
        img = lambda c: f"/cards/decks/{did}/{c['image']}"
        cover = next((c for c in cards if not c.get('sideways')), cards[0])
        decks.append((m, dpath, about, cover))

        # card pages
        for i, c in enumerate(cards):
            mm = c['meaning']
            prev_c, next_c = cards[i - 1], cards[(i + 1) % len(cards)]
            path = f'{dpath}{slugs[c["id"]]}/'
            title = f"{c['name']}: {m['name']} card meaning and history"
            desc = clip(f"{c['name']} in the {m['name']}: {mm['context']}")
            body = f'''
<article class="cardpage">
  <div class="cardart"><img src="{e(img(c))}" alt="{e(c['name'])}, from the {e(m['name'])}" loading="eager"></div>
  <div class="cardtext">
    <p class="kicker">{e(m['name'])} · {e(card_label(c))}</p>
    <h1>{e(c['name'])}</h1>
    <p class="byline">{e(about.get('byline', ''))}</p>
    <h2>History and imagery</h2>
    <p>{e(mm['context'])}</p>
    <h2>Upright</h2>
    <p class="kw">{e(' · '.join(mm['keywordsUp']))}</p>
    <p>{e(mm['upright'])}</p>
    <h2>{ "Optional reversed reflection" if c["arcana"] == "oracle" else "Reversed" }</h2>
    <p class="kw">{e(' · '.join(mm['keywordsRev']))}</p>
    <p>{e(mm['reversed'])}</p>
    <a class="button" href="/?deck={e(did)}">Draw from the {e(m['name'])}</a>
    <p class="prov">Artwork: {e(c.get('rights', ''))}{' · <a href="' + e(c['source']) + '">source scan</a>' if c.get('source') else ''}. {e(m.get('artworkLicense', '') if 'gallica' in m.get('artworkLicense', '') else '')}</p>
    <nav class="prevnext" aria-label="More cards"><a rel="prev" href="{dpath}{slugs[prev_c['id']]}/">← {e(prev_c['name'])}</a><a href="{dpath}">All {len(cards)} cards</a><a rel="next" href="{dpath}{slugs[next_c['id']]}/">{e(next_c['name'])} →</a></nav>
  </div>
</article>'''
            write(path, page(title, desc, path, body, BASE + img(c), [('Tarot library', '/library/tarot/'), (m['name'], dpath), (c['name'], None)]))
            urls.append(path)
            if m.get('pinterest') is True:
                pinterest_item(channel, m, c, path, img(c))

        # deck page
        groups = []
        for key, label in (('major', 'Trumps'), ('wands', None), ('cups', None), ('swords', None), ('pentacles', None), ('coins', None)):
            cs = [c for c in cards if (c['arcana'] == 'major') == (key == 'major') and (key == 'major' or c.get('suit') == key)]
            if cs:
                groups.append((label or cs[0].get('suitName') or key.title(), cs))
        if cards[0]['arcana'] == 'oracle':
            groups = [(name, [c for c in cards if c.get('suitName') == name]) for name in dict.fromkeys(c.get('suitName') for c in cards)] if m.get('numbering') == 'mantegna' else [(f'All {len(cards)} cards', cards)]
        gallery = ''.join(
            f'<h2>{e(g)}</h2><ul class="gallery">' + ''.join(
                f'<li><a href="{dpath}{slugs[c["id"]]}/"><img src="{e(img(c))}" alt="{e(c["name"])}" loading="lazy"><span>{e(c["name"])}</span></a></li>' for c in cs) + '</ul>'
            for g, cs in groups)
        hist = ''.join(f'<p>{e(p)}</p>' for p in about.get('history', []))
        body = f'''
<section class="deckhead">
  <img class="deckback" src="/cards/decks/{did}/{e(m['back']['image'])}" alt="" width="160">
  <div><p class="kicker">{ "Historical artwork · modern oracle" if m.get("numbering") == "modern-oracle" else "Historical engravings · modern oracle" if m.get("numbering") == "mantegna" else "Historical Lenormand" if cards[0]["arcana"] == "oracle" else "Historical tarot" }</p><h1>{e(m['name'])}</h1><p class="byline">{e(about.get('byline', ''))} · {len(cards)} cards</p>
  <a class="button" href="/?deck={e(did)}">Shuffle and draw from this deck</a></div>
</section>
<section class="body">{hist}<p class="prov">{e(m.get('artworkLicense', ''))}</p></section>
{gallery}'''
        title = f"{m['name']}: history and card meanings"
        desc = clip(' '.join(about.get('history', [])[:1]) or m.get('description', ''))
        write(dpath, page(title, desc, dpath, body, BASE + img(cover), [('Tarot library', '/library/tarot/'), (m['name'], None)]))
        urls.append(dpath)

    # library home
    tiles = ''.join(
        f'<li><a href="{dp}"><img src="/cards/decks/{m["id"]}/{e(first["image"])}" alt="" loading="lazy"><strong>{e(m["name"])}</strong><span>{e(ab.get("byline", ""))}</span></a></li>'
        for m, dp, ab, first in decks)
    n = len(urls) - 1 - len(decks)
    body = f'''
<section class="body"><p class="kicker">Divinary library</p><h1>Historical tarot and divination decks</h1>
<p>Some of the oldest surviving tarot and divination decks, alongside modern oracles made from historical artwork, card by card: what each image showed in its own time, and how you might read it now. Every deck here is also playable: shuffle it, draw from it and read it on the free table.</p></section>
<ul class="decks">{tiles}</ul>
<p class="fine">{n} cards across {len(decks)} decks, with more added over time.</p>'''
    write('/library/tarot/', page('Historical tarot and divination library: decks, history and card meanings | Divinary',
                            'Explore Rider-Waite-Smith, Sola Busca, Marseille, Wirth, Papus, three Etteilla decks, Minchiate, the Game of Hope, Mantegna Tarocchi and modern oracles from historical mythology, fables and folklore: artwork, history, card meanings and a free reading table.',
                            '/library/tarot/', body, crumbs=None))
    # sitemap
    sm_path = os.path.join(PUB, 'sitemap.xml')
    sm = open(sm_path).read()
    sm = re.sub(r'\s*<!-- LIBRARY START -->.*?<!-- LIBRARY END -->', '', sm, flags=re.S)
    block = '\n  <!-- LIBRARY START -->\n' + ''.join(f'  <url><loc>{BASE}{u}</loc></url>\n' for u in urls) + '  <!-- LIBRARY END -->'
    sm = sm.replace('</urlset>', block + '\n</urlset>')
    open(sm_path, 'w').write(sm)
    ET.indent(rss, space='  ')
    ET.ElementTree(rss).write(os.path.join(PUB, 'pinterest.xml'), encoding='utf-8', xml_declaration=True)
    print(f'Pinterest: {len(channel.findall("item"))} opted-in historical card images')
    print(f'library: {len(decks)} decks, {n} card pages, {len(urls)} urls in sitemap')


if __name__ == '__main__':
    build()
