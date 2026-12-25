"""Import a public-domain art series as an oracle deck from a download-page zip.
Usage: python3 tools/decks/build_art_oracle.py <deck-id> /dir/from/the/zip
The zip's manifest.json supplies each image's title, page and licence. The back is drawn by make_art_backs.py.
"""
import json, sys, pathlib
from PIL import Image, ImageFilter, ImageStat
ROOT = pathlib.Path(__file__).resolve().parents[2]
DECKS = {
    'splendor-solis': dict(
        name='Splendor Solis', subtitle='Alchemical paintings · 16th century', creator='Unknown illuminators, after Salomon Trismosin',
        description='An oracle of change, drawn from the painted stages of the alchemists’ Great Work.', size=(500, 730), mm=(70, 102), edge='#6d4b12',
        suits={'work': 'The Work', 'vessels': 'Seven Vessels', 'suns': 'Completion'},
        rights='Public domain 16th-century manuscript painting; reproduction via Wikimedia Commons.',
        credit='Splendor Solis, chiefly British Library Harley MS 3469 (1582). Public domain, via Wikimedia Commons.',
        byline='Splendor Solis · 16th century',
        history=['Splendor Solis is an illuminated alchemical treatise, traditionally ascribed to the legendary Salomon Trismosin. Its best-known copy, British Library Harley MS 3469, is dated 1582; 19 of these cards come from it and three from other copies.',
                 'The paintings picture alchemy, the slow work of turning one thing into another. When used for divination, they suit questions about change: what is breaking down, what is being refined and what is ready. Our readings follow what each painting shows.']),
    'blake-job': dict(
        name='The Book of Job', subtitle='William Blake · 1826', creator='William Blake',
        description='An oracle of loss, argument and repair from Blake’s engravings.', size=(500, 640), mm=(80, 102), edge='#2a2622',
        suits={'blessing': 'Before', 'trial': 'The Trial', 'questioning': 'The Argument', 'answer': 'The Answer'},
        rights='Public domain engraving by William Blake (died 1827); reproduction via Wikimedia Commons.',
        credit='William Blake, Illustrations of the Book of Job, 1826. Public domain, via Wikimedia Commons.',
        byline='William Blake · 1826',
        history=['William Blake engraved Illustrations of the Book of Job late in life: a title page and 21 plates, each framed with lines of scripture and drawn ornament. The set was published in 1826.',
                 'Blake retold the Book of Job in pictures, following one man through loss, doubt and restoration. When used for divination, that arc helps you place where you are in a hard stretch and what might come into view next. Our readings follow what each plate shows.']),
    'yoshitoshi-ghosts': dict(
        name='Thirty-Six Ghosts', subtitle='Yoshitoshi · 1889–1892', creator='Tsukioka Yoshitoshi',
        description='A ghost-story oracle from Yoshitoshi’s last great woodblock series.', size=(500, 740), mm=(70, 104), edge='#1d1a1d',
        suits={'spirits': 'Spirits', 'restless': 'The Restless', 'courage': 'Courage', 'wonders': 'Wonders'},
        rights='Public domain woodblock print by Tsukioka Yoshitoshi (died 1892); reproduction via Wikimedia Commons.',
        credit='Tsukioka Yoshitoshi, New Forms of Thirty-Six Ghosts, 1889-1892. Public domain, via Wikimedia Commons.',
        byline='Tsukioka Yoshitoshi · 1889–1892',
        history=['New Forms of Thirty-Six Ghosts was Yoshitoshi’s last great series, published from 1889 and completed around his death in 1892. It draws on ghost stories, legends and theatre.',
                 'When used for divination, each story hands you a charged moment: a visitor, a warning, a debt still unsettled. Our readings follow what the print shows and ask what is haunting your question, and what it wants from you.']),
    'dulac-tales': dict(
        name='Dulac’s Tales', subtitle='Edmund Dulac · 1909 to 1916', creator='Edmund Dulac',
        description='A story oracle from Dulac’s fairy tales and the Rubáiyát.', size=(500, 680), mm=(72, 98), edge='#1f2a55', mat='paper',
        suits={'tale': 'Tales', 'dream': 'Dreams', 'wine': 'The Rubáiyát'},
        rights='Public domain illustration by Edmund Dulac (died 1953), published 1909 to 1916; reproduction via Wikimedia Commons.',
        credit='Edmund Dulac, illustrations published 1909 to 1916. Public domain, via Wikimedia Commons.',
        byline='Edmund Dulac · 1909 to 1916',
        history=['Dulac was born in France and made his name in London illustrating gift books. These plates come from fairy tales of many countries and from the Rubáiyát, verses of the Persian poet Omar Khayyám as Edward FitzGerald rendered them.',
                 'Each picture opens a story. When used for divination, ask which part of the tale you are in and what usually happens next.']),
    'french-bonne-aventure': dict(
        name='French Fortune Cards', subtitle='Paris style · about 1830', creator='Unknown French maker',
        description='Thirty picture cards for telling fortunes, each with a playing-card suit and a French word.', size=(500, 850), mm=(62, 105), edge='#1f5b55', mat=(238, 228, 204),
        suits={'diamonds': 'Diamonds', 'spades': 'Spades', 'hearts': 'Hearts', 'clubs': 'Clubs'},
        rights='Public domain French cards, about 1830; scans via Wikimedia Commons.',
        credit='Cartes d’un jeu de bonne aventure, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='French cartomancy · about 1830',
        history=['After the Revolution, card reading became a popular trade and pastime in Paris, and publishers sold packs made for it. Each of these joins a playing card to a small scene and a French word.',
                 'This set has thirty of the cards; the queen and ten of hearts are not in it. When used for divination, lay a few side by side and read the people, news and troubles as one little story.']),
    'falconnier-1896': dict(
        name='Falconnier’s Egyptian Arcana', subtitle='Paris · 1896', creator='R. Falconnier, drawn by M. O. Wegener',
        description='The twenty-two arcana redrawn in an Egyptian style by a French occult circle.', size=(500, 920), mm=(62, 114), edge='#2b2b2b', mat=(240, 230, 202),
        suits={'major': 'Arcana'},
        rights='Public domain drawings, 1896; scans via Wikimedia Commons.',
        credit='R. Falconnier, Les XXII lames hermétiques du tarot divinatoire, 1896. Public domain, via Wikimedia Commons.',
        byline='Paris · 1896',
        history=['In 1896 R. Falconnier, an actor at the Comédie-Française, published 22 arcana drawn by M. O. Wegener. They follow descriptions by the occult writer Paul Christian.',
                 'French occultists of the time believed tarot came from Egypt. History does not bear that out, but the idea shaped many later decks. When used for divination, each card gives one strong theme to weigh against your question.']),
    'sibylle-salons': dict(
        name='The Parlor Sibyl', subtitle='Paris · about 1830', creator='Published by Mansion, Paris',
        description='A French parlor fortune deck: everyday people, each with one plain word.', size=(500, 740), mm=(68, 101), edge='#6b2f3a', mat=(238, 228, 204),
        suits={'clubs': 'Clubs', 'diamonds': 'Diamonds', 'spades': 'Spades', 'hearts': 'Hearts'},
        rights='Public domain French prints, about 1830; scans via Wikimedia Commons.',
        credit='La Sibylle des salons, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='La Sibylle des salons · Paris',
        history=['La Sibylle des salons, the parlor sibyl, was made in Paris for fortune telling as an evening entertainment. A sibyl was a prophetess of the ancient world, and the name lent a game some mystery.',
                 'Each card shows a person or scene from the life of the day with a word beneath. This set has 47 of the cards. When used for divination, start with the card for the person asking and read what falls around it.']),
    'grand-lenormand': dict(
        name='Grand Jeu Lenormand', subtitle='Paris · 19th century', creator='Published in Paris under the name of Mlle Lenormand',
        description='Myths, alchemy, flowers and star charts, several stories on every card.', size=(500, 708), mm=(70, 99), edge='#1f3a5f', mat=(238, 228, 204),
        suits={'diamonds': 'Diamonds', 'clubs': 'Clubs', 'hearts': 'Hearts', 'spades': 'Spades', 'significators': 'The Askers'},
        rights='Public domain French prints, 19th century; scans via Wikimedia Commons.',
        credit='Grand jeu de Mlle Lenormand, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Grand Jeu Lenormand · Paris',
        history=['Marie-Anne Lenormand (1772 to 1843) was the most talked-about card reader in Paris. Publishers put her name on packs after her death, and this large one is among them.',
                 'Each card stacks a playing card, a star chart, a scene from myth or the alchemist’s workshop, and small pictures with flowers. This set has 53 of the 54 cards; the queen of diamonds is missing. When used for divination, read the large scene first, then let the small ones add detail.']),
    'etteilla': dict(
        name='Etteilla', subtitle='Paris · 19th century', creator='After Etteilla (Jean-Baptiste Alliette)',
        description='The first tarot redesigned for fortune telling, with a meaning printed at each end.', size=(500, 876), mm=(62, 109), edge='#2f5d50', mat=(238, 228, 204),
        suits={'trumps': 'Trumps', 'batons': 'Batons', 'cups': 'Cups', 'swords': 'Swords', 'coins': 'Coins'},
        rights='Public domain French prints, 19th century; scans via Wikimedia Commons.',
        credit='Etteilla tarot, Bibliothèque nationale de France and other collections. Public domain, via Wikimedia Commons.',
        byline='Etteilla · Paris',
        history=['Jean-Baptiste Alliette (1738 to 1791), who spelled his surname backwards as Etteilla, was a Paris teacher of card reading. In the late 1780s he reshaped the tarot around fortune telling and linked it to ancient Egypt, a story popular at the time.',
                 'His pack stayed in print long after him. Each card has one word at the top and another, upside down, at the bottom. This set has 76 of the 78 cards; the ace of cups and ace of swords are missing. When used for divination, read whichever word comes up on top.']),
    'minchiate': dict(
        name='Minchiate', subtitle='Florence · 19th century', creator='Florentine card makers',
        description='The big tarot of Florence: 97 cards with virtues, elements and the whole zodiac.', size=(500, 828), mm=(58, 96), edge='#8e2f22', mat=(238, 228, 204),
        suits={'trumps': 'Trumps', 'batons': 'Batons', 'coins': 'Coins', 'cups': 'Cups', 'swords': 'Swords'},
        rights='Public domain Italian woodcuts, 19th century; scans via Wikimedia Commons.',
        credit='Minchiate, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Minchiate · Florence',
        history=['Minchiate grew out of the tarot in Florence in the 1500s and was played there for centuries. Its makers swelled the pack to 97 cards, adding the zodiac signs, the four elements and more virtues.',
                 'It was made for a trick-taking game, and this hand-colored printing comes from the game’s later years. When used for divination, the extra trumps give you a wide vocabulary of signs, seasons and temperaments.']),
    'ladies-oracle': dict(
        name='The Ladies’ Little Oracle', subtitle='Paris · 1807', creator='Published by the widow Gueffier, Paris',
        description='Hand-colored cards with one meaning upright and another upside down.', size=(500, 773), mm=(62, 96), edge='#4b5c7a', mat=(238, 236, 228),
        suits={'oracle': 'Oracle'},
        rights='Public domain French engravings, 1807; scans via Wikimedia Commons.',
        credit='Le Petit Oracle des dames, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Le Petit Oracle des dames · Paris, 1807',
        history=['Le Petit Oracle des dames was sold in Paris in 1807 as a pastime for the curious, with a booklet explaining each picture. Many of its figures borrow from Etteilla’s fortune tarot.',
                 'Most cards are two pictures joined head to foot, each with a small playing card. This set has 25 of the cards. When used for divination, read the end that lands upright.']),
    'petit-sorcier': dict(
        name='The Little Sorcerer', subtitle='Paris · 1880s', creator='Published by Lequart et Mignot, Paris',
        description='A small French fortune pack with its titles printed on every card.', size=(500, 766), mm=(54, 83), edge='#6d2f2a', mat=(238, 232, 216),
        suits={'hearts': 'Hearts', 'diamonds': 'Diamonds', 'clubs': 'Clubs', 'spades': 'Spades'},
        rights='Public domain historical cards; scans via Wikimedia Commons.',
        credit='Jeu du Petit Sorcier, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Jeu du Petit Sorcier · Paris, 1880s',
        history=['Card makers in Paris sold the Petit Sorcier in the 1880s as a parlor fortune game, boxed with an instruction booklet.', 'Each card pairs a playing card with a hand-colored scene and a French title. When used for divination, it gives short, direct answers about home, money and the heart.']),
    'livre-du-destin': dict(
        name='The Book of Fate', subtitle='Paris · about 1870', creator='Published by B. P. Grimaud, Paris',
        description='Thirty-two fortune cards with French and English titles.', size=(500, 757), mm=(54, 82), edge='#2f4a5c', mat=(238, 232, 216),
        suits={'hearts': 'Hearts', 'diamonds': 'Diamonds', 'clubs': 'Clubs', 'spades': 'Spades'},
        rights='Public domain historical cards; scans via Wikimedia Commons.',
        credit='Le Livre du destin, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Le Livre du destin · Grimaud, Paris',
        history=['Grimaud, one of the great French card makers, printed this pack with titles in French and English so it could travel.', 'Its people, houses and journeys follow the 32-card piquet deck French fortune tellers already knew. When used for divination, it reads like a small novel of daily life.']),
    'lenormand-reutlingen': dict(
        name='Reutlingen Lenormand', subtitle='Germany · late 1800s', creator='Ensslin & Laiblin, Reutlingen',
        description='A German Lenormand with a letter sign above each picture.', size=(500, 750), mm=(58, 87), edge='#4f6b45', mat=(238, 232, 216),
        suits={'lenormand': 'Lenormand'},
        rights='Public domain historical cards; scans via Wikimedia Commons.',
        credit='Die achten Wahrsagekarten der Mlle Lenormand, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Ensslin & Laiblin · Reutlingen',
        history=['Marie-Anne Lenormand was a famous Paris fortune teller. These cards borrowed her name after her death, as many publishers did.', 'This printing from Reutlingen calls itself the genuine article. When used for divination, its 36 plain pictures are read in pairs and rows.']),
    'lenormand-dondorf': dict(
        name='Frankfurt Lenormand', subtitle='Frankfurt · mid 1800s', creator='B. Dondorf, Frankfurt',
        description='Finely printed Lenormand cards from a celebrated Frankfurt card house.', size=(500, 795), mm=(58, 92), edge='#7a3b32', mat=(238, 232, 216),
        suits={'lenormand': 'Lenormand'},
        rights='Public domain historical cards; scans via Wikimedia Commons.',
        credit='Jeu de cartomancie, B. Dondorf, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='B. Dondorf · Frankfurt',
        history=['B. Dondorf of Frankfurt was known for some of the finest color printing on any playing cards in the nineteenth century.', 'This is their Lenormand, with a small playing card above each scene. The scan we have is missing card 32, the Moon. When used for divination, read the cards together as a sentence.']),
    'oracle-des-dames': dict(
        name='The Ladies’ Grand Oracle', subtitle='France · 1867', creator='Mlle Lemarchand',
        description='A full 78-card French fortune tarot in crisp black and white.', size=(500, 1030), mm=(57, 117), edge='#1f1f22', mat=(238, 232, 216),
        suits={'major': 'Major Arcana', 'wands': 'Sceptres', 'cups': 'Cups', 'swords': 'Swords', 'coins': 'Coins'},
        rights='Public domain historical cards; scans via Wikimedia Commons.',
        credit='Récréations de la cartomancie, Mlle Lemarchand, 1867, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Mlle Lemarchand · 1867',
        history=['Mlle Lemarchand printed these cards in 1867 in a book on the pastimes of card reading.', 'The pictures rework the Etteilla tradition, starting with Chaos and the days of creation before moving through virtues and fortunes to four full suits. When used for divination, it reads as a complete tarot.']),
    'petit-oracle': dict(
        name='The Little Oracle', subtitle='Paris · 1790s', creator='Unknown French printmaker',
        description='Hand-colored oracle cards with a scene at each end, printed just after the Revolution.', size=(500, 776), mm=(56, 87), edge='#5a4a2a', mat=(238, 232, 216),
        suits={'oracle': 'Oracle'},
        rights='Public domain historical cards; scans via Wikimedia Commons.',
        credit='Jeu du Petit Oracle, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Jeu du Petit Oracle · Paris, 1795 to 1799',
        history=['This little pack was etched and colored in the years just after the French Revolution.', 'Gods, virtues and street scenes share the cards, many with a second meaning at the other end. This set has most of the numbered cards. When used for divination, read the end that lands upright.']),
    'petit-etteilla': dict(
        name='The Little Etteilla', subtitle='Paris · 1800s', creator='French cartomancy publisher',
        description='Playing cards ringed with fortunes, in the tradition of Etteilla.', size=(500, 762), mm=(56, 85), edge='#2c3f7c', mat=(238, 232, 216),
        suits={'hearts': 'Hearts', 'diamonds': 'Diamonds', 'clubs': 'Clubs', 'spades': 'Spades', 'key': 'The Asker'},
        rights='Public domain historical cards; scans via Wikimedia Commons.',
        credit='Petit Etteilla, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Petit Etteilla · Paris',
        history=['Etteilla, a Paris seed seller turned card reader, was among the first people to publish a method for telling fortunes with cards.', 'This later pack prints meanings for both ends right on each card, with notes for pairs, threes and fours. This set has 29 cards. When used for divination, the card teaches you as you read.']),
    'jeu-de-la-main': dict(
        name='Great Game of the Hand', subtitle='Paris · 1890', creator='Ideas of A. de Para d’Hermes and Adèle Moreau',
        description='Fortune cards that teach palmistry, one planet to a suit.', size=(500, 892), mm=(60, 107), edge='#6a4a3a', mat=(238, 232, 216),
        suits={'moon': 'Moon', 'mars': 'Mars', 'mercury': 'Mercury', 'jupiter': 'Jupiter', 'venus': 'Venus', 'saturn': 'Saturn', 'sun': 'Sun'},
        rights='Public domain historical cards; scans via Wikimedia Commons.',
        credit='Grand jeu de la main, 1890, Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Grand Jeu de la main · Paris, 1890',
        history=['In 1890s Paris, palm reading was in vogue, and this pack put it on cards. Its seven suits follow the seven classical planets palmists name on the hand.', 'Every card carries one meaning at the top and another at the bottom. This set has 50 of the cards. When used for divination, read the end that lands upright.']),
    'borbonicus': dict(
        name='Codex Borbonicus',
        subtitle='Central Mexico · early 1500s · 20 cards',
        creator='Nahua painter-scribes of central Mexico',
        description='The gods who rule the Aztec sacred calendar, from one of the finest divination books to survive.',
        size=(600, 636),
        mm=(85, 90),
        edge='#8f2f27',
        mat=(238, 232, 216),
        suits={'east': 'East', 'north': 'North', 'west': 'West', 'south': 'South', 'origins': 'Origins'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Codex Borbonicus, Bibliothèque de l’Assemblée nationale, Paris. Scans of the 1899 Loubat facsimile, public domain, via Wikimedia Commons. Cropped to the deity panels, with scan color corrected.',
        byline='Codex Borbonicus · Central Mexico, early 1500s',
        history=['Before you named a child or set out on a journey in the Aztec world, you could ask a reader of days. The reader unfolded a painted book of the tonalpohualli, a sacred count of 260 days, and weighed the gods who ruled the moment. The Codex Borbonicus is one of the grandest of these books, painted by Nahua artists on a strip of bark paper about 14 meters long, close to the time of the Spanish invasion. It takes its name from the Palais Bourbon in Paris, where it is kept.', 'The count runs in twenty periods of thirteen days, each named for its first day and each given a page. The first two, One Crocodile and One Jaguar, were lost with the opening pages. The other eighteen survive, from One Deer to One Rabbit, and all of them are here. Two more cards come from the pages that follow: the old couple who cast maize for answers, and the two rival gods of the world’s ages.', 'Someone in the 1500s added short Spanish notes about the fate of people born in each period, and many of our card stories pass those along. The upright and reversed readings are ours, written for a card draw instead of a birthday. Nahua people and their language are very much alive, and in some Indigenous communities of Mexico daykeepers still count the 260 days.']),
    'tsakli': dict(
        name='Tibetan Tsakli Cards',
        subtitle='Tibet · early 1400s · 25 cards',
        creator='Probably a Nepali painter, for a Tibetan patron',
        description='Twenty-five small paintings used by Tibetan Buddhist teachers to introduce students to the deities.',
        size=(500, 555),
        mm=(100, 111),
        edge='#a5442f',
        mat=(238, 232, 216),
        suits={'buddhas': 'Buddhas', 'bodhisattvas': 'Bodhisattvas', 'guardians': 'Guardians', 'primordial': 'Primordial', 'realms': 'Six Realms'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Initiation Cards (Tsakalis), Tibet, early 15th century. The Metropolitan Museum of Art, New York, Rogers Fund, 2000 (2000.282.1–.25). CC0 and public domain images via Wikimedia Commons.',
        byline='Tsakli initiation cards · Tibet, early 1400s',
        history=['A tsakli (say “tsa-klee”) is a painting small enough to hold in one hand. Tibetan Buddhist teachers used cards like these in initiations, laying them out or holding them up so a student could see a deity, hear its mantra, and learn to picture it in meditation. This set was painted in opaque watercolor in the early 1400s, probably by a Nepali artist for a patron of the Nyingma, Tibet’s oldest Buddhist school. All 25 cards are here, in their original order.', 'Laid out together, they build a mandala, a sacred palace seen from above. Vajrasattva sits at the center, with Buddhas and bodhisattvas, beings devoted to everyone’s awakening, in a square around him. Fierce guardians hold the four gates, and the six realms of rebirth line the base. Notes on the backs of most cards pair each figure with a sense, a feeling or a delusion, and end in mantra. The couples in embrace picture compassion and wisdom as inseparable.', 'These are sacred images of a living religion, and they were never fortune cards. Drawing one here is not an initiation, which only a qualified teacher can give. The upright and reversed readings are ours, offered with respect as something to reflect on: a quality to borrow for the day, or a habit of mind to notice.']),
    'ravi-varma': dict(
        name='Ravi Varma Press',
        subtitle='Bombay and Malavli, India · c. 1895–1945',
        creator='Ravi Varma Press and its Bombay publishers, India',
        description='Forty-eight color prints of Hindu gods, goddesses, epic stories and saints from the presses that brought them to the walls of ordinary homes.',
        size=(500, 700),
        mm=(63, 88),
        edge='#8a2f1f',
        mat=(238, 232, 216),
        suits={'gods': 'Gods', 'goddesses': 'Goddesses', 'avatars': 'Avatars of Vishnu', 'epics': 'The Epics', 'saints': 'Saints and Sages'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Chromolithographs of the Ravi Varma Press and associated Bombay publishers. Public domain, via Wikimedia Commons.',
        byline='Ravi Varma Press · India, c. 1895–1945',
        history=['In 1894 the painter Raja Ravi Varma and his brother Raja Raja Varma opened a printing press in Bombay, with machines and printers from Germany. Until then, fine images of the gods were mostly found in temples and wealthy houses, and many people were barred from the temples because of caste. Now a family could buy Lakshmi in full color, take her home and pray to her there. The prints sold across India and shaped how millions picture the gods today.', 'The brothers sold the press to one of its German printers, Fritz Schleicher, in the early 1900s, and it carried on near Lonavla for decades after Ravi Varma died in 1906. Some of these 48 pictures follow his paintings; others are by artists such as M. V. Dhurandhar, or by hands nobody recorded. A few came from a related press at Ghatkopar. Each color was printed from its own stone, one layer over another.', 'These are images of a living religion, and many Hindus pray before pictures like them every day. The prints were made for devotion and storytelling. The card readings are ours, drawn from the stories, and they are not Hindu teaching. When used for divination, the deck offers good company: a god who clears the road, a mother with a full bowl, heroes who had to choose. Handle it with respect, and let the stories speak first.']),
    'book-of-wonders': dict(
        name='The Book of Wonders',
        subtitle='Baghdad · about 1390–1410 · 24 cards',
        creator='Compiled by Abd al-Hasan al-Isfahani; painter unknown',
        description='Jinn kings, star figures, marvels and omens from an Arabic manuscript made in Baghdad around 1400.',
        size=(500, 781),
        mm=(70, 109),
        edge='#8a3b2a',
        mat=(238, 232, 216),
        suits={'jinn': 'Jinn', 'stars': 'Stars', 'wonders': 'Wonders', 'omens': 'Omens'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Kitab al-Bulhan, Baghdad, about 1390–1410. Bodleian Library, Oxford, MS. Bodl. Or. 133. Public domain, images via Wikimedia Commons.',
        byline='Kitab al-Bulhan · Baghdad, about 1400',
        history=['Around the year 1400, a scholar named Abd al-Hasan al-Isfahani gathered a shelf’s worth of hidden knowledge into one painted book. The Kitab al-Bulhan, usually called the Book of Wonders, was probably made in Baghdad under the Jalayirid sultans. Astrology, geomancy, omens and jinn sit side by side in it, much of the star lore going back to the astrologer Abu Ma‘shar. A man named Husayn al-Irbili seems to have ordered it, and he sold it on around 1409. It has been in Oxford since the 1700s, with its pages out of order and some of them lost.', 'The cards come in four groups. Jinn are beings made of fire, and the painter gives some of them the faces of nightmares and fevers. Stars shows the constellations as the astronomer al-Sufi charted them. Wonders visits cities under their planets and valleys no one could enter. Omens holds three pages that readers once consulted for an answer, each under the name of a prophet honored in Islam.', 'Readings for the three Omens draw on what is written on the pages themselves. All the others are ours, taken from the picture and the stories around it. The prophets here are sacred to a living faith, so meet those cards with respect. When you draw a jinni, think of it as people did when they gave their fears a face, because a fear with a name is easier to talk to.']),
    'tres-riches-heures': dict(
        name='Les Très Riches Heures',
        subtitle='France · about 1411–1486 · 43 cards',
        creator='The Limbourg brothers, Jean Colombe and others',
        description='The months, heavens and Bible stories of the most famous prayer book of the Middle Ages.',
        size=(800, 1176),
        mm=(70, 103),
        edge='#1f3f9e',
        mat=(238, 232, 216),
        suits={'months': 'Months', 'heavens': 'Heavens', 'devotion': 'Devotion', 'trials': 'Trials'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Les Très Riches Heures du Duc de Berry, France, about 1411–1486. Musée Condé, Chantilly, MS 65. Public domain, images via Wikimedia Commons.',
        byline='Limbourg brothers, Jean Colombe and others · France, about 1411–1486',
        history=['A book of hours was a prayer book for people who weren’t monks, with prayers for set times of the day. John, Duke of Berry, a son and brother of French kings, collected them the way others collect jewels. Around 1411 he set three brothers from Nijmegen, Herman, Paul and Jean de Limbourg, to work on the richest one yet. In 1416 the duke and all three brothers died, possibly of plague, and the sheets lay unfinished.', 'Another painter, often identified as Barthélemy d’Eyck, worked on some of the calendar in the 1440s. In the 1480s the Duke of Savoy hired Jean Colombe of Bourges to complete the book. So three generations painted it, and you can sometimes see two of them on a single page. The Duke of Aumale bought it in 1856 and left it with his castle at Chantilly, where it still is.', 'The pictures follow the turning year, the sky, the life of Jesus and the trials people pass through. The book was made for prayer, and its scenes are still sacred to many Christians. The readings here are ours, offered in the spirit of its first use: open to a page, look for a long moment, and let the picture speak to the hour you are in.']),
    'aztec-daysigns': dict(
        name='Aztec Day Signs',
        subtitle='Central Mexico · before 1521 · 20 cards',
        creator='Unnamed painter-scribes of central or southern Mexico',
        description='The twenty signs that name the days in Mexico’s sacred 260-day calendar, from a painted divination book.',
        size=(500, 500),
        mm=(80, 80),
        edge='#8c2b22',
        mat=(238, 232, 216),
        suits={'east': 'East', 'north': 'North', 'west': 'West', 'south': 'South'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Day signs from the Codex Laud (Bodleian Library, Oxford, MS. Laud Misc. 678), painted before the Spanish conquest. Public domain reproductions via Wikimedia Commons. Each sign was cut from its page and set on a plain ground by MMTC.',
        byline='Codex Laud · central or southern Mexico, before 1521',
        history=['When a child was born in the Aztec world, the family went to a daykeeper, and the first question was the date. The tonalpohualli, the count of days, pairs twenty signs with the numbers one to thirteen, and 260 days go by before a pair repeats. A child was often named for that day. The keeper, a tonalpouhqui, unfolded a painted book and talked through the day’s gods, its dangers and its promise.', 'These signs come from one of those books. The Codex Laud was painted on hide before the Spanish conquest, and belongs to a small family of ritual books called the Borgia Group. Scholars still debate where it was made and what language its painters spoke. We use the Aztec names, in Nahuatl and English, because the count was shared across central and southern Mexico. By 1636 the book belonged to William Laud, Archbishop of Canterbury, who gave it to Oxford.', 'The gods and directions follow the old painted lists. The birthday omens come mostly from the Florentine Codex, made in the 1500s by Nahua scholars and elders with the friar Bernardino de Sahagún, who wrote them down while calling the practice the devil’s work. Many omens belong to one numbered day, so we name it. The upright and reversed readings are ours. Some Indigenous communities in Mexico and Guatemala keep a 260-day count to this day.']),
    'prophets-sibyls': dict(
        name='Prophets and Sibyls',
        subtitle='Florence · 1470s–1480s · 30 cards',
        creator='Baccio Baldini and Francesco Rosselli',
        description='Seers of the ancient world and the Hebrew Bible, engraved in Renaissance Florence with their prophecies beneath them.',
        size=(700, 1162),
        mm=(66, 110),
        edge='#5a4a3a',
        mat=(238, 232, 216),
        suits={'sibyls': 'Sibyls', 'prophets': 'Prophets'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Engravings by Baccio Baldini, after Baldini, and by Francesco Rosselli after Baldini. National Gallery of Art, Washington (Rosenwald Collection), and The Metropolitan Museum of Art, New York (Harris Brisbane Dick Fund, 1929). CC0, via Wikimedia Commons. Cropped to the plate, with tone evened.',
        byline='Baccio Baldini and Francesco Rosselli · Florence, 1470s–1480s',
        history=['If you wanted to know the future in the ancient world, you might look for a sibyl. She was a woman through whom a god spoke, and Greeks and Romans told of sibyls from Persia to Libya to the cave at Cumae. Rome kept books of sibylline verse and opened them in times of crisis. Later Christians decided that these women had foreseen Christ, and gave them a place beside the prophets.', 'In Florence in the 1470s, the goldsmith Baccio Baldini engraved twenty-four prophets and twelve sibyls, each with an Italian verse below. Francesco Rosselli soon cut his own versions in a broader, bolder line. Several verses run close to a sacred play about the Annunciation by the Florentine poet Feo Belcari, so some buyers may have heard these seers speak on a stage. Seven sibyls and twenty-three prophets are gathered here.', 'The prophets belong first to the Hebrew Bible, and Jewish readers have never needed these Christian verses to understand them. Our card stories give both, the life and the verse. The prints were not made as fortune cards, so the readings are ours. When used for divination, the deck asks what they were all asked: what do you see coming, and what will you do about it?']),
    'lenormand-daveluy': dict(
        name='The Bruges Lenormand',
        subtitle='Bruges · 1873 · 36 cards',
        creator='Published by Daveluy, Bruges',
        description='A Belgian Lenormand that prints its fortunes, in French, right on the cards.',
        size=(500, 760),
        mm=(57, 87),
        edge='#c98b86',
        mat=(238, 232, 216),
        suits={'lenormand': 'Lenormand'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Jeu de cartomancie, Daveluy (Bruges), Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Daveluy · Bruges, registered 1873',
        history=['Édouard Daveluy opened his press in Bruges in 1835 and later took out a patent for printing playing cards in color lithography. His packs, full of knights and ladies in medieval dress, sold across Europe. In November 1873 he registered this one for telling fortunes.', 'It is a Lenormand, one of the 36-card packs named after Marie-Anne Lenormand, the most famous fortune-teller in Paris, though she had died thirty years earlier. Each card has a picture, a small playing card and a few lines of French that tell you what to expect, so nobody needed a booklet.', 'Those lines care about distance. A dog lying near you is a faithful friend, and far away he is a false one. Our upright readings draw on the kinder half of each printed text and our reversed readings on the harder half. Where the old words threaten illness or death, we have written something gentler.']),
    'pairraud': dict(
        name='The Bordeaux Fortune Cards',
        subtitle='Bordeaux · 1890s · 54 cards',
        creator='Published by Pairraud, Bordeaux',
        description='A French fortune pack with one prediction at the top and another when you turn the card over.',
        size=(500, 765),
        mm=(57, 87),
        edge='#6f97a8',
        mat=(238, 232, 216),
        suits={'hearts': 'Hearts', 'clubs': 'Clubs', 'diamonds': 'Diamonds', 'spades': 'Spades', 'asker': 'The One Asking'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Jeu de cartes divinatoire, Pairraud (Bordeaux), Bibliothèque nationale de France. Public domain, via Wikimedia Commons.',
        byline='Pairraud · Bordeaux, 1890s',
        history=['This pack answers whichever way up it lands. Every playing card carries a scene and a caption at the top, and turning it over brings up a second scene and a second caption. Marriage for love becomes a visit from friends. A smiling sun becomes a fortune from abroad.', 'It was published in Bordeaux by a firm called Pairraud, whose name is printed under the court cards. We have found little else about the firm. The Bibliothèque nationale de France dates it to the 1890s, though the bustles and the pedal bicycle belong to fashions a little older. Hearts mostly speak of love, clubs of money, diamonds of business and travel, spades of trouble.', 'Our upright and reversed readings follow the two printed captions. The old captions also judged people by hair color and were hard on women; we kept the characters and let the sneering go.']),
    'dore-bible': dict(
        name='Doré’s Bible',
        subtitle='Tours and London · 1866 · 71 cards',
        creator='Gustave Doré',
        description='Floods, dreams, queens and prophets from Gustave Doré’s great illustrated Bible.',
        size=(500, 628),
        mm=(78, 98),
        edge='#24211e',
        mat=(238, 232, 216),
        suits={'beginnings': 'Beginnings', 'families': 'Families', 'journeys': 'Journeys', 'kings': 'Judges, Kings and Queens', 'prophets': 'Prophets', 'trials': 'Trials'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Gustave Doré, wood engravings for La Grande Bible de Tours, 1866, cut by Héliodore Pisan and others. Public domain, via Wikimedia Commons. Edges trimmed, proportions evened very slightly, and contrast and ink tone gently corrected on pale scans.',
        byline='Gustave Doré · Tours and London, 1866',
        history=['Gustave Doré was already famous for his Dante when he took on the biggest book of all. He started in 1862, drawing straight onto blocks of wood that a team of engravers then cut, line by line. The two huge volumes came out from Mame in Tours and Cassell in London. The first printing sold out, London opened a gallery of Doré’s work soon after, and for generations of families these were the pictures the Bible stories came with.', 'He never saw the Near East. He studied the Egyptian and Babylonian rooms at the Louvre and made up the rest, weather included. This deck holds 71 of his plates, about a third of the set. All of them come from the Hebrew Bible and from Tobit, Maccabees and the Greek part of Daniel, books that Catholic and Orthodox Bibles include and Jewish and most Protestant Bibles leave out. The New Testament plates are not here.', 'These stories belonged first to the Jewish people, who still read and argue over them every week, and they are shared by Christians and, in their own tellings, by Muslims. The card stories try to honor all three. The engravings were made for reading, so the divination meanings are ours. When used for divination, the deck asks what the stories ask: who are you traveling with, what are you being called to, and what will you do now?']),
    'leiden-aratea': dict(
        name='The Leiden Aratea',
        subtitle='Lotharingia · about 816–840 · 23 cards',
        creator='Unknown court painters of Lotharingia',
        description='Ancient star figures painted on deep blue in a Carolingian book of the sky.',
        size=(500, 575),
        mm=(78, 90),
        edge='#c4532a',
        mat=(238, 232, 216),
        suits={'guides': 'Guides', 'heroes': 'Heroes', 'zodiac': 'Zodiac', 'creatures': 'Creatures'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Leiden Aratea, Lotharingia, about 816–840. Leiden University Library, Voss. lat. Q 79. Public domain, images via Wikimedia Commons.',
        byline='Unknown Carolingian painters · Lotharingia, about 816–840',
        history=['Around 276 BC a poet named Aratus, a guest of the king of Macedon, turned the night sky into verse: which stars rise with which, when to plow, when to stay in port. Romans loved the poem and kept translating it. The Latin in this book is mostly by Germanicus, a prince of the first imperial family.', 'Some eight hundred years after Germanicus, painters in Lotharingia, the borderland between today’s France and Germany, copied an ancient picture book of the poem, now lost. The work is linked to the court of Emperor Louis the Pious and his wife, Judith. They kept the Roman faces and sandals, set the stars in gold, and gave each figure a square of night framed in orange. The stars don’t match their real places. This was a book for wonder and learning, and it reached Leiden’s library in 1690.', 'A few pages have been lost over the centuries, including the Virgin and the Centaur. The figures gathered here still do what they did for farmers and sailors: mark a season, warn of weather, point the way. When used for divination, ask what time it is in your own year and which figure is rising. The readings are ours; the stories are theirs.']),
    'bamberg-apocalypse': dict(
        name='The Bamberg Apocalypse',
        subtitle='Reichenau · about 1000–1020 · 43 cards',
        creator='Monastic painters of Reichenau Abbey',
        description='The visions of John, painted on gold a thousand years ago as a book of endurance and hope.',
        size=(500, 635),
        mm=(75, 95),
        edge='#7c2f2f',
        mat=(238, 232, 216),
        suits={'letters': 'Letters', 'throne': 'The Throne', 'trials': 'Trials', 'promise': 'The Promise'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Bamberg Apocalypse, Reichenau, about 1000–1020. Staatsbibliothek Bamberg, Msc. Bibl. 140. Public domain, images via Wikimedia Commons.',
        byline='Painters of Reichenau Abbey · Lake Constance, about 1000–1020',
        history=['On an island in Lake Constance, the monks of Reichenau ran one of the great painting workshops of their age. Around the year 1000 they made this copy of the Book of Revelation, probably for Emperor Otto III, who died young in 1002. His successor, Henry II, and Henry’s wife, Cunigunde, gave it to the church of St. Stephen in Bamberg in 1020. It is still in that city, and UNESCO lists it among the memory of the world.', 'Revelation is a letter in pictures, sent by a man named John, in exile on the island of Patmos, to seven small Christian communities. An apocalypse is an uncovering. His visions of beasts and trumpets told people under pressure to see power for what it was, to hold on, and to trust that the story ends in a city with open gates. The painters set those scenes against sheets of gold, with huge eyes and hands that do most of the talking.', 'The book is still sacred scripture to Christians, read in worship and at funerals. John wrote it for people who needed courage, and the cards follow his order from the first letter to the river of life. The readings are ours. They leave prediction aside and ask what the book asked: what are you seeing clearly, what can you endure, and what are you hoping for?']),
    'infernal-dictionary': dict(
        name='The Infernal Dictionary',
        subtitle='Paris · 1863 · 61 cards',
        creator='Louis Le Breton and fellow illustrators, for Jacques Collin de Plancy',
        description='The strange, funny demons of an 1863 French dictionary, read as human habits you can notice and handle.',
        size=(500, 600),
        mm=(70, 84),
        edge='#5a1f1c',
        mat=(238, 232, 216),
        suits={'gods': 'Old Gods and Scripture', 'grimoire': 'Spirits of the Grimoires', 'folk': 'Sprites and Folk'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Illustrations from J. Collin de Plancy, Dictionnaire infernal, sixth edition, Paris, 1863. Public domain, via Wikimedia Commons.',
        byline='Dictionnaire infernal · Paris, 1863',
        history=['Jacques Collin de Plancy first published his Infernal Dictionary in 1818 as a young skeptic amused by superstition. Over the years he became a devout Catholic, and the famous edition of 1863 speaks of demons as real. Its pictures, most of them by Louis Le Breton, kept the sense of humor.', 'Many of these “demons” began as something else. Baal, Astarte and Milcom were gods with temples and families who loved them, until rival faiths turned their names into monsters. Others come from magicians’ handbooks, and a few are household sprites. The cards tell you which is which. We left out living Hindu and Buddhist figures the book had filed under demons, because they don’t belong there.', 'When used for divination, each one stands for a very human tendency: the grudge, the bluster, the hoarding, the 3 a.m. thinking. The readings are ours, written for this deck. Upright, the figure lends you its better talent. Reversed, it is getting the upper hand. Greet it by name, laugh if you can, and choose what to do next.']),
    'dance-of-death': dict(
        name='The Dance of Death',
        subtitle='Basel and Lyon · cut about 1524–1526, published 1538 · 30 cards',
        creator='Hans Holbein the Younger; blocks cut by Hans Lützelburger',
        description='Holbein’s tiny woodcuts of Death calling on everyone alike, read as cards about living well.',
        size=(500, 700),
        mm=(70, 98),
        edge='#2b2622',
        mat=(238, 232, 216),
        suits={'first': 'First Things', 'church': 'The Church', 'power': 'Rank and Power', 'work': 'Trade and Labor', 'life': 'Life and Last Things'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Hans Holbein the Younger, The Dance of Death. Cleveland Museum of Art, The Metropolitan Museum of Art and National Gallery of Art, Washington. CC0, via Wikimedia Commons.',
        byline='Les simulachres et historiées faces de la mort · Lyon, 1538',
        history=['These cards never predict a death, yours or anyone’s. They are about living well: how you spend your time, what you hold on to, and how alike we all are under our hats.', 'Hans Holbein was in his twenties in Basel when he drew these scenes, around 1524. Hans Lützelburger cut them into wooden blocks a little larger than a few postage stamps, and died before the work was complete. The Trechsel brothers printed 41 of them as a book in Lyon in 1538. We have 30, most from early proofs. Painted dances of death already covered church and cemetery walls; Holbein sent Death out to find people at work, at dinner and in bed.', 'The joke is that Death respects nobody’s rank, and the mercy is the same. He mocks the greedy and lends the ploughman a hand. When used for divination, each person here stands for a part of life. Upright, take the invitation. Reversed, notice what you have been putting off. The readings are ours, written for this deck.']),
    'night-parade': dict(
        name='Night Parade of Yokai',
        subtitle='Edo (Tokyo) · 1776 · 51 cards',
        creator='Toriyama Sekien',
        description='Fifty-one river imps, talking cats, house rattlers and wandering ghosts from a famous printed book of 1776.',
        size=(500, 680),
        mm=(70, 95),
        edge='#2b2522',
        mat=(238, 232, 216),
        suits={'yin': 'Yin', 'yang': 'Yang', 'wind': 'Wind'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Toriyama Sekien, woodblock illustrations for Gazu Hyakki Yagyo, 1776. Public domain, via Wikimedia Commons. Scan shadows evened out, gray and white scans brought to one paper tone, page edges trimmed, and a plain ink border drawn around each picture.',
        byline='Toriyama Sekien · Edo, 1776',
        history=['Everyone in old Japan knew the night parade. On certain nights, people said, demons and spirits filled the streets, and sensible folk stayed indoors. In 1776 an Edo artist named Toriyama Sekien put the marchers into a printed book, one creature to a page, each with its name beside it. He was playing at making an encyclopedia, the serious illustrated kind, about things that slip away when you look at them.', 'Some of these yokai, the strange beings of Japanese folklore, came to him from old tales and painted scrolls. For others he left a name, a picture and no explanation, and storytellers have been filling in the blanks ever since. The book did well enough that three more followed. This deck keeps the three parts he gave this one: Yin, Yang and Wind.', 'The pictures were made for reading by lamplight, so the divination meanings are ours. People who lived with yokai learned what each one wanted: a bow, a bath scrubbed clean, a name remembered, a shout given back. When used for divination, ask which one has turned up at your door, and what good manners would be.']),
    'fearsome-creatures': dict(
        name='Fearsome Creatures',
        subtitle='Washington, D.C. · 1910 · 19 cards',
        creator='William T. Cox, drawings by Coert du Bois',
        description='Nineteen tall-tale animals of the North American logging camps, reported with a perfectly straight face.',
        size=(500, 588),
        mm=(80, 94),
        edge='#3b2f22',
        mat=(238, 232, 216),
        suits={'camp': 'Camp and Tote Road', 'coast': 'The Pacific Side', 'wild': 'Desert and Mountain'},
        rights='Public domain historical artwork; scans via Wikimedia Commons.',
        credit='Drawings by Coert du Bois for William T. Cox, Fearsome Creatures of the Lumberwoods, Washington, D.C., 1910. Public domain, via Wikimedia Commons. Paper tone evened, page edges trimmed, and a plain ink border drawn around each picture.',
        byline='William T. Cox and Coert du Bois · Washington, D.C., 1910',
        history=['After supper in a logging camp there was a long evening, a hot stove and, if everyone was lucky, a new man who had not heard about the hugag. One logger would mention a strange noise. Another, across the room, would remember hearing it too. By bedtime the new man knew exactly what lived beyond the clearing, and nobody had smiled once.', 'William T. Cox, who would soon be Minnesota’s first State Forester, wrote the creatures down in 1910, because the old camps were closing and he was afraid the animals would go with them. Coert du Bois, a fellow forester, drew them from the best available testimony. George B. Sudworth, the Forest Service’s own tree expert, supplied Latin names. The book has the manners of a field guide, and that is the joke.', 'Cox described twenty creatures and this deck holds nineteen. The divination readings are ours, since the loggers used these stories mainly on each other. When used for divination, the deck is good company for a worry that has grown legs, a tail and a Latin name. Ask what is really making that noise.']),
    'rackham-tales': dict(
        name='Rackham’s Storybook', subtitle='Arthur Rackham · 1901 to 1920', creator='Arthur Rackham',
        description='A story oracle of fables, fairy tales and old northern myths.', size=(500, 700), mm=(72, 101), edge='#22301f', mat=(236, 226, 201),
        suits={'aesop': 'Fables', 'tale': 'Tales and Rhymes', 'faery': 'Faery', 'legend': 'Legends', 'north': 'The North'},
        rights='Public domain illustration by Arthur Rackham (died 1939); reproduction via Wikimedia Commons.',
        credit='Arthur Rackham, book and magazine illustrations. Public domain, via Wikimedia Commons.',
        byline='Arthur Rackham · 1901 to 1920',
        history=['Arthur Rackham was an English illustrator whose gnarled trees and sharp pen line shaped how many readers picture fairy tales. These pictures come from Aesop, Grimm, nursery rhymes, British legend and the Norse myths.',
                 'Every picture belongs to a story. When used for divination, ask who you are in the tale and what that character does next.']),
    'cellarius-harmonia': dict(
        name='The Celestial Atlas', subtitle='Andreas Cellarius · 1660', creator='Andreas Cellarius',
        description='A sky oracle from a great baroque atlas of the heavens.', size=(500, 420), mm=(105, 88), edge='#19233f', mat=(238, 232, 214),
        suits={'court': 'The Court', 'worlds': 'World Systems', 'motions': 'Motions', 'globe': 'Globes', 'skies': 'Constellations'},
        rights='Public domain engraving, Harmonia Macrocosmica (Amsterdam, 1660); reproduction via Wikimedia Commons.',
        credit='Andreas Cellarius, Harmonia Macrocosmica, 1660. Public domain, via Wikimedia Commons.',
        byline='Andreas Cellarius · 1660',
        history=['Andreas Cellarius, a schoolmaster in the Netherlands, compiled this atlas for the Amsterdam publisher Johannes Janssonius. It sets rival plans of the universe side by side, those of Ptolemy, Tycho Brahe and Copernicus, with lavish constellation charts.',
                 'Each plate is one way of arranging the heavens. When used for divination, ask what sits at the center of your question.']),
    'atalanta-fugiens': dict(
        name='Atalanta Fleeing', subtitle='Michael Maier · alchemical emblems', creator='Michael Maier; engravings by Matthäus Merian',
        description='A small oracle of alchemical riddles.', size=(500, 500), mm=(90, 90), edge='#4a2a1c', mat=(226, 208, 166),
        suits={'nature': 'Nature', 'work': 'The Work', 'beast': 'Beasts', 'myth': 'Myth'},
        rights='Public domain engraving, Atalanta Fugiens (1617 to 1618); reproduction via Wikimedia Commons.',
        credit='Michael Maier, Atalanta Fugiens, engravings by Matthäus Merian. Public domain, via Wikimedia Commons.',
        byline='Michael Maier · 1617 to 1618',
        history=['Michael Maier, a German physician and alchemist, made a book that could be looked at, read and sung: each emblem comes with a motto, a poem, an essay and a short fugue. Its title recalls Atalanta, the runner of Greek myth.',
                 'Each picture is a riddle about change. When used for divination, ask which ingredient or step your situation is missing.']),
    'grandville-flowers': dict(
        name='Flowers Come to Life', subtitle='J. J. Grandville · 1847', creator='J. J. Grandville',
        description='A small oracle of flowers who took human form.', size=(500, 750), mm=(70, 105), edge='#7a4a55', mat=(238, 228, 205),
        suits={'queen': 'The Court', 'hearth': 'Hearth', 'meadow': 'Meadow'},
        rights='Public domain engraving after J. J. Grandville (died 1847); reproduction via Wikimedia Commons.',
        credit='J. J. Grandville, Les Fleurs animées, 1847. Public domain, via Wikimedia Commons.',
        byline='J. J. Grandville · 1847',
        history=['Les Fleurs animées imagines that the flowers, tired of being used as symbols, ask to live as women and find out what people are like. Grandville, a French caricaturist, drew them; the book appeared the year he died.',
                 'Each one carries the temper of her plant. When used for divination, ask which flower’s manners the moment calls for.']),
    'lambspring': dict(
        name='The Book of Lambspring', subtitle='Alchemical emblems · 1678', creator='Lambspring; engravings from the Musaeum Hermeticum',
        description='Fifteen alchemical emblems of soul, spirit and body.', size=(500, 690), mm=(72, 99), edge='#5a4326', mat=(226, 210, 176),
        suits={'sea': 'The Sea', 'forest': 'The Forest', 'court': 'The Court'},
        rights='Public domain engraving, Musaeum Hermeticum (Frankfurt, 1678); reproduction via Wikimedia Commons.',
        credit='The Book of Lambspring, from the Musaeum Hermeticum, Frankfurt, 1678. Public domain, via Wikimedia Commons.',
        byline='Lambspring · printed 1678',
        history=['Lambspring is the name on a small German book of alchemy, told as fifteen pictures with verses. Alchemists sought the philosophers’ stone, and many also read their work as a change in the person doing it.',
                 'The pictures move from two fish to a throne and a family reunited. When used for divination, ask which two things in your question want to become one.']),
    'temple-flora': dict(
        name='The Temple of Flora', subtitle='Thornton · 1799 to 1807', creator='Robert John Thornton and his artists',
        description='A flower oracle from Thornton’s dramatic botanical plates.', size=(500, 680), mm=(72, 98), edge='#2f4038', mat=(228, 214, 188),
        suits={'water': 'Water', 'warm': 'Warm Lands', 'night': 'Night', 'hill': 'Hills', 'vine': 'Vines', 'home': 'Garden', 'winter': 'Cold Months'},
        rights='Public domain plate from The Temple of Flora; reproduction via Wikimedia Commons.',
        credit='Plates from Robert John Thornton’s The Temple of Flora, 1799 to 1807. Public domain, via Wikimedia Commons.',
        byline='Robert John Thornton · 1799 to 1807',
        history=['Thornton, a London doctor, set out to make the grandest flower book ever printed, with each plant posed in its own dramatic landscape. The project ruined him.',
                 'The flowers stand like characters in a play. When used for divination, ask what is blooming for you and what conditions it needs.']),
    'beardsley-line': dict(
        name='Beardsley’s Masquerade', subtitle='Aubrey Beardsley · the 1890s', creator='Aubrey Beardsley',
        description='A black and white oracle of masks, legends and print from Beardsley.', size=(500, 750), mm=(70, 105), edge='#111111', mat=(236, 229, 212),
        suits={'story': 'Tales', 'stage': 'The Stage', 'garden': 'The Garden', 'print': 'In Print', 'fancy': 'Fancies'},
        rights='Public domain drawing by Aubrey Beardsley (died 1898); reproduction via Wikimedia Commons.',
        credit='Aubrey Beardsley, drawings, posters and covers of the 1890s. Public domain, via Wikimedia Commons.',
        byline='Aubrey Beardsley · the 1890s',
        history=['Beardsley worked for only about six years before dying of tuberculosis at twenty five. With black ink and very fine line he drew legends, theater posters and magazine covers that shocked and delighted 1890s London.',
                 'His figures love masks and performance. When used for divination, ask what is being shown and what is being kept back.']),
    'mucha-panels': dict(
        name='Mucha’s Muses', subtitle='Alphonse Mucha · 1894 to 1914', creator='Alphonse Mucha',
        description='An art nouveau oracle from Mucha’s posters and panels.', size=(500, 900), mm=(70, 126), edge='#6b5530', mat='paper',
        suits={'stage': 'The Stage', 'street': 'The Street', 'panel': 'The Panels'},
        rights='Public domain lithograph by Alphonse Mucha (died 1939), published before 1931; reproduction via Wikimedia Commons.',
        credit='Alphonse Mucha, posters and decorative panels, 1894 to 1914. Public domain, via Wikimedia Commons.',
        byline='Alphonse Mucha · 1894 to 1914',
        history=['Mucha was a Czech artist working in Paris when a poster for the actress Sarah Bernhardt made his name. His flowing lines and haloed women came to stand for art nouveau, on theaters, biscuit tins and calendars.',
                 'He wanted art to live on ordinary walls. When used for divination, ask which figure you would hang where you could see it today.']),
    'hevelius-sky': dict(
        name='Hevelius’s Sky', subtitle='Johannes Hevelius · 1690', creator='Johannes Hevelius',
        description='A star oracle from the engraved constellations of Hevelius’s atlas.', size=(500, 408), mm=(105, 86), edge='#1c2448',
        suits={'zodiac': 'The Zodiac', 'sky': 'Figures of Myth', 'voyage': 'Waters and Voyages', 'wing': 'Wings and Wyrms', 'beast': 'Beasts', 'hevel': 'Small Lights'},
        rights='Public domain engraving from Johannes Hevelius’s star atlas (1690); reproduction via Wikimedia Commons.',
        credit='Johannes Hevelius, constellation plates from Firmamentum Sobiescianum, 1690. Public domain, via Wikimedia Commons.',
        byline='Johannes Hevelius · published 1690',
        history=['Hevelius was a brewer in Gdańsk who built an observatory across his rooftops. His wife Elisabeth observed beside him, and after his death she saw the atlas into print in 1690. Many figures appear mirrored, as if the sky were a globe seen from outside.',
                 'He drew old myths and added new figures of his own to fill the gaps. When used for divination, ask what story you are standing under and where it points.']),
    'kuniyoshi-heroes': dict(
        name='Heroes of the Water Margin', subtitle='Kuniyoshi · from about 1827', creator='Utagawa Kuniyoshi',
        description='An oracle of courage, wits and loyalty from Kuniyoshi’s outlaw heroes.', size=(500, 737), mm=(70, 103), edge='#5a1d18',
        suits={'champion': 'Champions', 'wit': 'Wits and Arts', 'water': 'The Waters', 'wild': 'Wild Hearts', 'loyal': 'Loyalty'},
        rights='Public domain woodblock print by Utagawa Kuniyoshi (died 1861); reproduction via Wikimedia Commons.',
        credit='Utagawa Kuniyoshi, prints of heroes of the Suikoden, from about 1827. Public domain, via Wikimedia Commons.',
        byline='Utagawa Kuniyoshi · from about 1827',
        history=['The Water Margin is a great Chinese novel about 108 outlaws who gather in a marsh to defy corrupt officials. It was hugely popular in Japan, where it is called the Suikoden. Kuniyoshi’s heroes, begun about 1827, made his name and fed an Edo craze for pictorial tattoos.',
                 'Every hero has a nickname, a talent and a turning point. When used for divination, ask which of them you are being right now, and which one you need beside you.']),
    'hiroshige-provinces': dict(
        name='Famous Places', subtitle='Hiroshige · 1853–1856', creator='Utagawa Hiroshige',
        description='An oracle of journeys and places from Hiroshige’s views of Japan’s old provinces.', size=(500, 750), mm=(70, 105), edge='#244a6b',
        suits={'sea': 'Sea and Shore', 'mountain': 'Mountain', 'river': 'River and Falls', 'shrine': 'Shrine and Story', 'work': 'Work and Festival'},
        rights='Public domain woodblock print by Utagawa Hiroshige (died 1858); reproduction via Wikimedia Commons.',
        credit='Utagawa Hiroshige, Famous Places in the Sixty-odd Provinces, 1853-1856. Public domain, via Wikimedia Commons.',
        byline='Utagawa Hiroshige · 1853–1856',
        history=['Between 1853 and 1856 Hiroshige designed a view for each of Japan’s old provinces. Few people could visit them all, so prints like these let readers travel from home, often working from guidebooks and others’ sketches.',
                 'In Japan a famous place, or meisho, carries poems, legends and pilgrimages with it. When used for divination, ask what kind of place you are in now: a crossing, a shelter, a climb or a festival.']),
    'koson-animals': dict(
        name='Koson’s Creatures', subtitle='Ohara Koson · early 1900s', creator='Ohara Koson',
        description='An oracle of animals, birds and seasons from Koson’s woodblock prints.', size=(360, 690), mm=(62, 118), edge='#3d4650',
        suits={'creatures': 'Creatures', 'water': 'Water', 'sky': 'Moon and Sky', 'snow': 'Snow', 'branch': 'Branch and Bloom'},
        rights='Public domain woodblock print by Ohara Koson (died 1945), published before 1931; reproduction via Wikimedia Commons.',
        credit='Ohara Koson, woodblock prints of the early twentieth century. Public domain, via Wikimedia Commons.',
        byline='Ohara Koson · early 1900s',
        history=['Ohara Koson (1877–1945), who also signed as Shoson, was a master of kacho-e, Japan’s pictures of birds and flowers. Many of his prints were sold to collectors abroad, where they are still loved.',
                 'In Japan an animal often arrives with a story, a pun or a season attached. When used for divination, let the creature’s way of living meet your question: how it waits, moves, gathers or stays warm.']),
    'hokusai-fuji': dict(
        name='Views of Mount Fuji', subtitle='Hokusai · about 1830–1832', creator='Katsushika Hokusai',
        description='An oracle of work, water and roads from Hokusai’s views of Mount Fuji.', size=(740, 500), mm=(104, 70), edge='#1f3a5f',
        suits={'mountain': 'The Mountain', 'water': 'Water', 'road': 'The Road', 'work': 'Work', 'town': 'Town'},
        rights='Public domain woodblock print by Katsushika Hokusai (died 1849); reproduction via Wikimedia Commons.',
        credit='Katsushika Hokusai, Thirty-six Views of Mount Fuji, about 1830-1832. Public domain, via Wikimedia Commons.',
        byline='Katsushika Hokusai · about 1830–1832',
        history=['Hokusai was about seventy when Thirty-six Views of Mount Fuji began to appear around 1830. It was popular enough that ten more designs were added. Its rich blues owe much to Prussian blue, a pigment then newly affordable in Japan.',
                 'Fuji is sacred in Japan, and in these prints it watches over people at work, on the road and at rest. When used for divination, look for where you are in the picture and what the mountain, your steady point, is to you.',
                 'This deck holds 44 of the views. The Great Wave is not among them yet.']),
    'redoute-roses': dict(
        name='Les Roses', subtitle='Redouté · 1817–1824', creator='Pierre-Joseph Redouté',
        description='A rose oracle from Redouté’s botanical plates.', size=(500, 700), mm=(70, 98), edge='#6b2f3d',
        suits={'blush': 'Blush', 'crimson': 'Crimson', 'pale': 'White and Gold'},
        rights='Public domain botanical plate after Pierre-Joseph Redouté (died 1840); reproduction via Wikimedia Commons.',
        credit='Pierre-Joseph Redouté, Les Roses, 1817-1824. Public domain or CC0, via Wikimedia Commons.',
        byline='Pierre-Joseph Redouté · 1817–1824',
        history=['Pierre-Joseph Redouté painted roses for Les Roses, published in Paris between 1817 and 1824 with text by the botanist Claude-Antoine Thory. Engravers turned his watercolors into color plates.',
                 'When used for divination, each rose’s color, form and stage of bloom gives you a way into matters of the heart, care and timing. The English card names are our own, loosely following the roses pictured.']),
    'audubon-birds': dict(
        name='Birds of America', subtitle='Audubon · 1827–1838', creator='John James Audubon',
        description='A bird oracle from Audubon’s plates.', size=(500, 740), mm=(70, 104), edge='#4a5a3a',
        suits={'song': 'Songbirds', 'home': 'Home', 'flock': 'The Flock', 'ground': 'Ground', 'hunt': 'Hunters'},
        rights='Public domain plate after John James Audubon (died 1851); reproduction via Wikimedia Commons.',
        credit='John James Audubon, The Birds of America, 1827-1838. Public domain, via Wikimedia Commons.',
        byline='John James Audubon · 1827–1838',
        history=['The Birds of America was published in Britain between 1827 and 1838: 435 hand-colored plates of birds drawn life size from Audubon’s watercolors, engraved chiefly by Robert Havell.',
                 'Audubon shot many of the birds he painted and held slaves; the plates are admired and his life is debated. When used for divination, each bird offers a behavior to notice, such as how it hunts, nests or keeps watch, and our readings turn that back toward your question.']),
    'merian-insects': dict(
        name='Metamorphosis', subtitle='Maria Sibylla Merian · 1705', creator='Maria Sibylla Merian',
        description='An oracle of change from Merian’s insects of Suriname.', size=(500, 690), mm=(72, 99), edge='#5a4a2a',
        suits={'wings': 'Wings', 'bloom': 'Bloom', 'fruit': 'Fruit', 'crawl': 'Crawlers'},
        rights='Public domain engraving after Maria Sibylla Merian (died 1717); reproduction via Wikimedia Commons.',
        credit='Maria Sibylla Merian, Metamorphosis Insectorum Surinamensium, 1705 and later editions. Public domain, via Wikimedia Commons.',
        byline='Maria Sibylla Merian · 1705',
        history=['Maria Sibylla Merian travelled to Suriname in 1699 to watch insects change, at a time when few had recorded it. Her Metamorphosis of the Insects of Suriname appeared in Amsterdam in 1705.',
                 'She relied on knowledge from enslaved and Indigenous people there, often without naming them. When used for divination, her insects and plants speak to change: feeding, waiting, transforming and emerging. Our readings ask which stage you are in.']),
    'dore-comedy': dict(
        name='The Divine Comedy', subtitle='Gustave Doré · 1860s', creator='Gustave Doré',
        description='An oracle of descent and ascent from Doré’s engravings for Dante.', size=(500, 680), mm=(72, 98), edge='#222222', mat='paper',
        suits={'inferno': 'Inferno', 'paradise': 'Paradiso'},
        rights='Public domain engraving after Gustave Doré (died 1883); reproduction via Wikimedia Commons.',
        credit='Gustave Doré, illustrations to Dante’s Divine Comedy, 1861-1868. Public domain, via Wikimedia Commons.',
        byline='Gustave Doré · 1861–1868',
        history=['Gustave Doré’s illustrations to Dante’s Divine Comedy appeared in the 1860s, the Inferno first. His engravings shaped how many readers picture the poem.',
                 'The pictures follow Dante’s journey from being lost toward the light. When used for divination, each scene marks a stage of that road, showing what holds you, what you are working through or what is opening up. Our readings follow what the scene shows.']),
    'visconti-sforza': dict(
        name='Visconti-Sforza Tarot', subtitle='Milan · about 1450', creator='Attributed to Bonifacio Bembo and workshop',
        description='The surviving painted tarocchi of the dukes of Milan.', size=(500, 990), mm=(87, 173), edge='#8a6a22',
        suits={'major': 'Major Arcana', 'pentacles': 'Coins', 'cups': 'Cups', 'wands': 'Staves', 'swords': 'Swords'},
        rights='Public domain 15th-century painting; reproduction via Wikimedia Commons.',
        credit='Visconti-Sforza tarot, Milan, mid 15th century. Public domain, via Wikimedia Commons.',
        byline='Bonifacio Bembo and workshop · about 1450',
        history=['The Visconti-Sforza cards were painted by hand with gold leaf for the ruling family of Milan around the middle of the 1400s. They are among the oldest tarot cards that survive.',
                 'They were made for a trick-taking game called tarocchi. When used for divination, their trumps and courts give you the familiar tarot journey in one of its earliest surviving forms, with upright and reversed readings from later practice.',
                 'The set here is incomplete: the Devil, the Tower and many suit cards are missing.']),
    'cary-yale': dict(
        name='Cary-Yale Visconti Tarot', subtitle='Milan · 1440s', creator='Attributed to Bonifacio Bembo and workshop',
        description='A painted court tarot with six court cards to a suit and the three virtues among its trumps.', size=(500, 960), mm=(90, 180), edge='#7a5a1c', mat=(24, 18, 14),
        suits={'major': 'Trumps and virtues', 'pentacles': 'Coins', 'cups': 'Cups', 'wands': 'Arrows and Staves', 'swords': 'Swords'},
        rights='Public domain 15th-century painting; reproduction via Wikimedia Commons.',
        credit='Cary-Yale Visconti tarot, Milan, mid 15th century. Public domain, via Wikimedia Commons.',
        byline='Painted for the Visconti court · 1440s',
        history=['These cards were painted by hand for the Visconti, dukes of Milan, and are among the oldest tarot cards that survive. The set takes its name from a later collector and from Yale, which holds it.',
                 'It is unusual: each suit had six court cards, and Faith, Hope and Charity join the trumps.',
                 'The set here is incomplete. It was made for a card game, and the upright and reversed readings come from later practice.']),
}


def precrop(im, how):
    if how == 'right':  # scanned spread: keep the plate on the right-hand page
        return im.crop((int(im.width * .53), int(im.height * .07), int(im.width * .96), int(im.height * .93)))
    if how == 'nocaption':
        return im.crop((0, 0, im.width, int(im.height * .875)))
    if how == 'unwhite':  # white scanner margin around a whole card
        box = im.convert('L').point(lambda v: 255 if v < 225 else 0).filter(ImageFilter.MedianFilter(5)).getbbox()
        return im.crop(box) if box else im
    if how == 'trim':  # small figure on a big sheet: close in on the plate
        from PIL import ImageChops
        inner = im.crop((int(im.width * .1), int(im.height * .1), int(im.width * .9), int(im.height * .84)))  # leaves out plate numbers and captions
        paper = Image.new('RGB', inner.size, inner.getpixel((8, 8)))
        box = ImageChops.difference(inner, paper).convert('L').filter(ImageFilter.MedianFilter(5)).point(lambda v: 255 if v > 50 else 0).getbbox()
        if box[2] - box[0] > inner.width * .93 or box[3] - box[1] > inner.height * .93:
            return im  # already fills the sheet: cropping would cut the bird
        pad = int(inner.width * .04)
        return inner.crop((max(0, box[0] - pad), max(0, box[1] - pad), min(inner.width, box[2] + pad), min(inner.height, box[3] + pad)))
    return im


def face(path, W, H, how=None, fixed_mat=None):
    im = precrop(Image.open(path).convert('RGB'), how)
    edge = Image.new('RGB', (im.width * 2, 2))
    edge.paste(im.crop((0, 1, im.width, 3)), (0, 0)); edge.paste(im.crop((0, im.height - 3, im.width, im.height - 1)), (im.width, 0))
    mat = tuple(ImageStat.Stat(edge).median)
    if max(mat) < 40:  # a black scanner surround, not part of the print
        im = im.crop(im.convert('L').point(lambda v: 255 if v > 60 else 0).getbbox())
        mat = (239, 230, 208)
    if fixed_mat == 'paper':  # carry on each print's own paper so nothing looks cut off
        w, h = im.size
        ring = Image.new('RGB', (2 * (w + h), 1))
        x = 0
        for box in ((0, 1, w, 2), (0, h - 2, w, h - 1), (1, 0, 2, h), (w - 2, 0, w - 1, h)):
            strip = im.crop(box) if box[3] - box[1] == 1 else im.crop(box).transpose(Image.Transpose.ROTATE_90)
            ring.paste(strip, (x, 0)); x += strip.width
        paper = tuple(ImageStat.Stat(ring).median)
        r, g, b = paper
        mat = paper if r > 185 and g > 165 and b > 130 else (240, 229, 200)
    else:
        mat = fixed_mat or mat
    k = min(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
    canvas = Image.new('RGB', (W, H), mat)
    canvas.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    return canvas


def main(did, src):
    d, src = DECKS[did], pathlib.Path(src)
    out = ROOT / 'public/cards/decks' / did
    entries = json.loads((ROOT / 'tools/decks/meanings' / f'{did}-all.json').read_text())
    found = {x['title']: x for x in json.loads((src / 'manifest.json').read_text())['items']}
    (out / 'cards').mkdir(parents=True, exist_ok=True)
    cards, rank = [], {}
    for n, x in enumerate(entries, 1):
        item = found[x['title']]
        face(src / item['file'], *d['size'], x.get('crop'), d.get('mat')).save(out / 'cards' / f"{x['id']}.webp", 'WEBP', quality=82)
        rank[x['suit']] = rank.get(x['suit'], 0) + 1
        cards.append(dict(id=x['id'], name=x['name'], arcana=x.get('arcana', 'oracle'), suit=x['suit'], suitName=d['suits'][x['suit']], rank=x.get('rank', rank[x['suit']]),
                          shortLabel=str(n), image=f"cards/{x['id']}.webp", rights=d['rights'], source=item['page'], meaning=x['meaning']))
    manifest = dict(schemaVersion=1, id=did, name=d['name'], subtitle=f"{d['subtitle']} · {len(cards)} cards", creator=d['creator'],
                    description=d['description'], cardCount=len(cards), dimensionsMm=dict(width=d['mm'][0], height=d['mm'][1], thickness=.5),
                    edgeColor=d['edge'], artworkLicense=d['rights'], credit=d['credit'],
                    back=dict(image='back-v1.webp', rights='Original MMTC design, not an archival back'),
                    about=dict(byline=d['byline'], history=d['history']), cards=cards)
    (out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(did, len(cards))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
