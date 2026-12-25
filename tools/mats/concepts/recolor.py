# Holds each mat to three colours, roughly 60 per cent ground, 30 second, 10 accent.
# The second colour is the reading circle, the border band and the background linework.
import re, sys
MATS = {  # name: ground, second, accent, reading circle radius
    'astrology': ('#1b1640', '#46398a', '#e6deff', 496), 'greenwitch': ('#0f2b24', '#2d6050', '#dcebd2', 470),
    'elements': ('#152534', '#2d5d73', '#e8f0f2', 468), 'crow': ('#1b1d33', '#424884', '#dcdff6', 470),
    'flame': ('#27133a', '#5d3787', '#f2dcef', 505), 'water': ('#0c2a32', '#22616a', '#dff0ea', 470),
    'wind': ('#141d46', '#334a9a', '#e6edfb', 430), 'root': ('#10281f', '#306048', '#e4ecd4', 466),
}
rgb = lambda h: [int(h[i:i+2], 16) for i in (1, 3, 5)]
lum = lambda h: sum(a*b for a, b in zip(rgb(h), (.299, .587, .114)))
mix = lambda a, b, t: '#%02x%02x%02x' % tuple(round(x+(y-x)*t) for x, y in zip(rgb(a), rgb(b)))
def main():
    for name, (g, s, a, R) in MATS.items():
        path = '/tmp/br/mats2/%s.svg' % name; o = open(path).read()
        old = re.search(r'<g clip-path="url\(#c\)"><rect width="2048" height="2048" fill="(#\w+)"', o).group(1)
        head, body = o.split('scale(.1)">', 1); body, tail = body.split('</g><rect', 1)
        def new(m):
            c = m.group(1)
            if c == old: return 'fill="%s"' % g
            if c == '#090a12': return 'fill="%s"' % mix(g, '#000000', .55)   # the crows stay black
            L = lum(c)
            return 'fill="%s"' % (a if L > 165 else mix(s, a, .46) if L > 95 else mix(g, s, .72))
        body = re.sub(r'fill="(#\w+)"', new, body)
        head = head.replace('fill="%s"' % old, 'fill="%s"' % g)
        band = '<path fill="%s" fill-rule="evenodd" d="M0 0H2048V2048H0ZM62 62V1986H1986V62Z"/>' % s
        head = head.replace('<g transform="translate(1024 1024)', band + '<g transform="translate(1024 1024)')
        open(path, 'w').write(head + 'scale(.1)"><circle r="%d" fill="%s"/>' % (R*10, mix(g, s, .74)) + body + '</g><rect' + tail)

if __name__ == '__main__': main(); print('recoloured')
