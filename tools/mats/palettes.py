"""One palette of its own for each engraved mat, about 60 per cent ground, 30 second, 10 accent.
Run after copying a freshly drawn SVG from tools/mats/concepts into art/:  python3 tools/mats/palettes.py
The keys are the colours the concept scripts draw with, so running it twice changes nothing."""
import pathlib, re
ART = pathlib.Path(__file__).parent / 'art'
P = {
    'astrology': {'#231a48': '#431521', '#5d549e': '#8d4b2b', '#8f88cf': '#d49c45', '#e9e6f8': '#f7e9c6', '#45c2bd': '#69b8a6'},
    'elements': {'#15203f': '#1d2a23', '#e2eef0': '#f2e5c8', '#5a4796': '#973a22', '#a58bdc': '#df672f', '#cdbdf0': '#f5b357',
                 '#24486a': '#34503a', '#3a6d87': '#56764a', '#2f6272': '#46663f', '#5f9fae': '#86a466'},
    'water': {'#101f3a': '#0d2b2c', '#1d3f58': '#17473f', '#2a5d70': '#236354', '#3f8591': '#4a9878', '#e3f1ec': '#f3eacc', '#b6a1ea': '#ee7c45'},
}
for name, colours in P.items():
    f = ART / f'{name}.svg'
    f.write_text(re.sub(r'#[0-9a-fA-F]{6}', lambda m: colours.get(m[0].lower(), m[0]), f.read_text()))
