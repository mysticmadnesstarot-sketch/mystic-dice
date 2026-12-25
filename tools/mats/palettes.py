"""One palette of its own for each engraved mat, about 60 per cent ground, 30 second, 10 accent.
Run after copying a freshly drawn SVG from tools/mats/concepts into art/:  python3 tools/mats/palettes.py
The keys are the colours the concept scripts draw with, so running it twice changes nothing."""
import pathlib, re
ART = pathlib.Path(__file__).parent / 'art'
P = {
    'astrology': {'#231a48': '#431521', '#5d549e': '#8d4b2b', '#8f88cf': '#d49c45', '#e9e6f8': '#f7e9c6', '#45c2bd': '#69b8a6'},
    'elements': {'#15203f': '#1d2a23', '#e2eef0': '#f2e5c8', '#5a4796': '#973a22', '#a58bdc': '#df672f', '#cdbdf0': '#f5b357',
                 '#24486a': '#34503a', '#3a6d87': '#56764a', '#2f6272': '#46663f', '#5f9fae': '#86a466'},
    'crow': {'#0c0d18': '#130b0c', '#05060c': '#080404', '#242a50': '#38191b', '#252f5c': '#42191b', '#353f70': '#6c251f',
             '#44569b': '#a03a28', '#53669f': '#ae442d', '#56679f': '#b34730', '#8798c9': '#d5795a', '#a9bde6': '#e39a73', '#d3f0e8': '#f6e3ba'},
    'flame': {'#1d1138': '#260d2c', '#3c2670': '#47164c', '#543694': '#65205f', '#7650c4': '#983583', '#b79bee': '#e58cc0',
              '#f0e6fb': '#ffefd4', '#dd6a9f': '#f4ad33'},
    'water': {'#101f3a': '#0d2b2c', '#1d3f58': '#17473f', '#2a5d70': '#236354', '#3f8591': '#4a9878', '#e3f1ec': '#f3eacc', '#b6a1ea': '#ee7c45'},
}
for name, colours in P.items():
    f = ART / f'{name}.svg'
    f.write_text(re.sub(r'#[0-9a-fA-F]{6}', lambda m: colours.get(m[0].lower(), m[0]), f.read_text()))
