# Shared by the newer mats.
from lib import *
pol = lambda a, r: (r*math.cos(a), r*math.sin(a))

def border(c, col, accent, unit):
    c.add(frame(24,9)+frame(40,2.5)+frame(66,4.5), col)
    c.add([unit(k, s) for k in range(4) for s in np.arange(-945, 946, 70)], accent)

