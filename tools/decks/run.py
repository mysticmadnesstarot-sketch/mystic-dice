"""Import public domain decks from Wikimedia Commons into public/cards/decks/<id>/.

Run from the repo root on a normal home connection (Wikimedia throttles shared cloud IPs hard):
    pip install pillow
    python3 tools/decks/run.py            # all decks
    python3 tools/decks/run.py wirth      # one deck
Resumable: files already downloaded are skipped. Only files whose Commons license is
Public domain / CC0 / PD-* are accepted; anything else is listed as "non-PD" at the end, so check that list.
Each card records its Commons page as "source" in manifest.json, like rws-1909.
Then add the deck to cards/data/deck-registry.js and table/tools.js (see rws-1909 for the shape).
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importer as I
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'cards', 'decks')

def dodal():
    SU = {'B': ('wands', 'Batons'), 'C': ('cups', 'Cups'), 'D': ('pentacles', 'Coins'), 'E': ('swords', 'Swords')}
    E = []
    for i in range(22):
        rid = {8: 11, 11: 8}.get(i, i)  # Marseille: VIII Justice, XI Strength. Card id follows the meaning.
        E.append((I.major(rid, label=I.ROM[i]), f'File:Jean Dodal M{i:02d}.jpg'))
    for L, (s, sn) in SU.items():  # 01-10 pips, 11 Page (Valet), 12 Knight, 13 Queen, 14 King
        for r in range(1, 15):
            E.append((I.minor(s, r, suitName=sn), f'File:Jean Dodal {L}{r:02d}.jpg'))
    meta = dict(name='Tarot de Marseille · Jean Dodal', subtitle='Lyon, c. 1701 (Public Domain)', creator='Jean Dodal, Lyon',
                description='Jean Dodal Tarot de Marseille scans from Wikimedia Commons (Category: Tarot de Marseille - Jean Dodal).',
                dimensionsMm=dict(width=62, height=113, thickness=0.36), edgeColor='#e8dcc0',
                artworkLicense='Public domain (early 1700s woodcut deck; verified per file on Wikimedia Commons).')
    I.build('marseille-dodal', meta, E, 'File:Jean Dodal Tarot reverse.jpg', OUT)

WIRTH = ['00 Le Fou', '01 Le Bateleur', '02 La Papesse', "03 L'Imperatrice", "04 L'Empereur", '05 Le Pape', "06 L'Amoureux",
         '07 Le Chariot', '08 La Justice', "09 L'Ermite", '10 La Roue de Fortune', '11 La Force', '12 Le Pendu', '13 La Mort',
         '14 La Temperance', '15 Le Diable', '16 Le Feu du Ciel', '17 Les Etoiles', '18 La Lune', '19 Le Soleil', '20 Le Jugement', '21 Le Monde']
def wirth():
    E = []
    for i, n in enumerate(WIRTH):
        rid = {8: 11, 11: 8}.get(i, i)
        E.append((I.major(rid, label=I.ROM[i]), f'File:{n}, Oswald Wirth Tarot Deck 1889 BnF.jpg'))
    meta = dict(name='Oswald Wirth Tarot', subtitle='1889 · 22 Major Arcana (Public Domain)', creator='Oswald Wirth & Stanislas de Guaita, Paris, 1889',
                description='The 22 trumps of the 1889 Wirth deck, BnF scans via Wikimedia Commons. Majors only, as originally published.',
                dimensionsMm=dict(width=70, height=120, thickness=0.36), edgeColor='#e9dfc6',
                artworkLicense='Public domain (1889; verified per file on Wikimedia Commons).')
    # No original back survives on Commons: reuse the Fool as a stand-in until a plain back is designed.
    I.build('wirth-1889', meta, E, 'File:00 Le Fou, Oswald Wirth Tarot Deck 1889 BnF.jpg', OUT)

PAPUS = ['01-bateleur-magician', '02-papesse-high-priestess', '03-imperatrice-empress', '04-empereur-emperor', '05-pape-pope',
         '06-amoureux-lover', '07-chariot', '08-justice', '09-hermite-hermit', '10-roue-de-fortune-wheel-of-fortune', '11-force-strength',
         '12-pendu-hanged-man', '13-sans-nom-without-a-name', '14-temperance', '15-diable-devil', '16-maison-dieu-tower', '17-etoile-star',
         '18-lune-moon', '19-soleil-sun', '20-jugement-judgement', '21-monde-world', '22-mat-fool']
def papus():
    E = []
    for n in PAPUS:
        num = int(n[:2]); i = 0 if num == 22 else num
        rid = {8: 11, 11: 8}.get(i, i)
        E.append((I.major(rid, label=I.ROM[i]), f'File:Papus Atout {n}.png'))
    meta = dict(name='Papus Tarot', subtitle='1909 · Gabriel Goulinat (Public Domain)', creator='Papus (Gérard Encausse), art by Gabriel Goulinat, 1909',
                description='The 22 trumps from Papus, Le Tarot Divinatoire (1909), via Wikimedia Commons. Majors only.',
                dimensionsMm=dict(width=70, height=110, thickness=0.36), edgeColor='#efe6cf',
                artworkLicense='Public domain (1909; verified per file on Wikimedia Commons).')
    I.build('papus-1909', meta, E, 'File:Papus Atout 22-mat-fool.png', OUT)

# TODO sola-busca: files "Sola Busca tarot card 00..77.jpg". Its trumps are named Roman figures, not the usual
# archetypes, so they need their own meanings. Check visually which suit runs where in 22-77 before mapping.
# TODO etteilla: Category "Etteilla I tarot deck" mixes editions (Grimaud, Pussey). Pick one complete edition.

DECKS = {'dodal': dodal, 'wirth': wirth, 'papus': papus}
if __name__ == '__main__':
    for k in (sys.argv[1:] or DECKS):
        DECKS[k]()
