"""Generates the floor-plan SVG for the Mahagun landing page.
Units are feet; 1 ft = 8 px. Output is printed to stdout."""
S, OX, OY = 8, 44, 44
W, H = 44, 48                      # footprint, feet

def px(v): return round(OX + v * S, 2)
def py(v): return round(OY + v * S, 2)
def L(v): return round(v * S, 2)

out = []
def add(s): out.append(s)

def rect(x, y, w, h, cls='', extra=''):
    x, y, w, h = px(x), py(y), L(w), L(h)
    if w < 0: x, w = x + w, -w
    if h < 0: h = -h
    c = f' class="{cls}"' if cls else ''
    add(f'<rect{c} x="{x}" y="{y}" width="{w}" height="{h}"{extra}/>')

def line(x1, y1, x2, y2, cls=''):
    c = f' class="{cls}"' if cls else ''
    add(f'<line{c} x1="{px(x1)}" y1="{py(y1)}" x2="{px(x2)}" y2="{py(y2)}"/>')

def circle(cx, cy, r, cls=''):
    c = f' class="{cls}"' if cls else ''
    add(f'<circle{c} cx="{px(cx)}" cy="{py(cy)}" r="{L(r)}"/>')

def path(d, cls=''):
    c = f' class="{cls}"' if cls else ''
    add(f'<path{c} d="{d}"/>')

# id, label, x, y, w, h, area label, label centre (ft)
rooms = [
    ('kitchen',  'Kitchen',        1,  1,  9, 12, '108 sq ft', (5.5, 10.5)),
    ('utility',  'Utility',       11,  1,  5, 12, '',          (14.2, 10.6)),
    ('living',   'Living',         1, 14, 15, 15, '225 sq ft', (11.3, 24.4)),
    ('dining',   'Dining',         1, 30, 15,  9, '135 sq ft', (14.0, 31.9)),
    ('balcony',  'Balcony',        1, 40, 15,  7, '105 sq ft', (8.5, 43.2)),
    ('passage',  'Passage',       17,  1,  5, 46, '',          (19.5, 36.0)),
    ('master',   'Master bedroom',23,  1, 13, 13, '169 sq ft', (26.3, 10.5)),
    ('mbath',    'Bath',          37,  1,  6,  7, '',          (39.0, 2.2)),
    ('walkin',   'Walk-in',       37,  9,  6,  5, '',          (40.0, 12.6)),
    ('bed2',     'Bedroom 2',     23, 15, 14, 12, '168 sq ft', (26.4, 24.2)),
    ('bath2',    'Bath 2',        38, 15,  5, 12, '',          (40.5, 22.6)),
    ('bed3',     'Bedroom 3',     23, 28, 14, 12, '168 sq ft', (26.4, 36.9)),
    ('bath3',    'Bath 3',        38, 28,  5, 12, '',          (40.5, 35.0)),
    ('balcony2', 'Balcony 2',     23, 41, 20,  6, '120 sq ft', (35.0, 44.0)),
]

walls = [
    (0, 0, 44, 1), (0, 0, 1, 40), (43, 0, 1, 48), (17, 47, 5, 1),   # outer
    (10, 1, 1, 12), (16, 1, 1, 46), (22, 1, 1, 46),                 # verticals
    (36, 1, 1, 13), (37, 14, 1, 13), (37, 27, 1, 13),
    (0, 13, 17, 1), (0, 29, 17, 1), (0, 39, 17, 1),                 # horizontals
    (22, 14, 21, 1), (37, 8, 6, 1), (22, 27, 21, 1), (22, 40, 21, 1),
]

# orientation, wall centre, span a-b, hinge end, swing direction (+1/-1 along the other axis), kind
doors = [
    ('H', 13.5, 4, 7,     'lo',  1, 'door'),    # kitchen -> living
    ('V', 10.5, 4, 7,     'lo', -1, 'door'),    # utility -> kitchen
    ('V', 16.5, 20, 23,   'hi', -1, 'door'),    # passage -> living
    ('V', 16.5, 33, 36,   'hi', -1, 'door'),    # passage -> dining
    ('V', 22.5, 5, 8,     'lo',  1, 'door'),    # passage -> master
    ('V', 36.5, 3, 5.5,   'lo',  1, 'door'),    # master -> bath
    ('V', 36.5, 10, 13,   None,  0, 'open'),    # master -> walk-in
    ('V', 22.5, 19, 22,   'hi',  1, 'door'),    # passage -> bedroom 2
    ('V', 37.5, 17, 19.5, 'hi',  1, 'door'),    # bedroom 2 -> bath 2
    ('V', 22.5, 32, 35,   'hi',  1, 'door'),    # passage -> bedroom 3
    ('V', 37.5, 30, 32.5, 'lo',  1, 'door'),    # bedroom 3 -> bath 3
    ('H', 39.5, 4, 12,    None,  0, 'slide'),   # dining -> balcony
    ('H', 40.5, 27, 35,   None,  0, 'slide'),   # bedroom 3 -> balcony 2
    ('H', 47.5, 18, 21,   'lo', -1, 'main'),    # entrance
]

windows = [
    ('top', 3, 8), ('top', 26, 34), ('top', 39, 41.5),
    ('left', 18, 25), ('left', 32, 37),
    ('right', 18, 24), ('right', 31, 37),
]

# ---------- structural grid ----------
add('<g class="plan__grid">')
for i, gx in enumerate([0, 16.5, 22.5, 37, 44]):
    add(f'<line x1="{px(gx)}" y1="{py(-1.5)}" x2="{px(gx)}" y2="{py(H + 1.5)}"/>')
    add(f'<circle cx="{px(gx)}" cy="{py(-4.5)}" r="9"/>')
    add(f'<text x="{px(gx)}" y="{py(-4.5) + 3}">{chr(65 + i)}</text>')
for i, gy in enumerate([0, 13.5, 27.5, 40.5, 48]):
    add(f'<line x1="{px(-1.5)}" y1="{py(gy)}" x2="{px(W + 1.5)}" y2="{py(gy)}"/>')
    add(f'<circle cx="{px(-4.5)}" cy="{py(gy)}" r="9"/>')
    add(f'<text x="{px(-4.5)}" y="{py(gy) + 3}">{i + 1}</text>')
add('</g>')

# ---------- walls ----------
add('<g class="plan__walls">')
for x, y, w, h in walls:
    rect(x, y, w, h)
line(0.5, 40, 0.5, 47.5, 'rail'); line(0.5, 47.5, 17, 47.5, 'rail')   # balcony railings
line(22, 47.5, 43.5, 47.5, 'rail')
add('</g>')

# ---------- openings ----------
add('<g class="plan__cut">')
for o, c, a, b, hinge, sw, kind in doors:
    if o == 'V': rect(c - 0.75, a, 1.5, b - a)
    else:        rect(a, c - 0.75, b - a, 1.5)
for side, a, b in windows:
    if side == 'top':    rect(a, -0.25, b - a, 1.5)
    elif side == 'left': rect(-0.25, a, 1.5, b - a)
    else:                rect(42.75, a, 1.5, b - a)
add('</g>')

# ---------- windows ----------
add('<g class="plan__window">')
for side, a, b in windows:
    if side == 'top':
        line(a, 0, b, 0); line(a, 1, b, 1); line(a, 0.5, b, 0.5, 'glass')
    elif side == 'left':
        line(0, a, 0, b); line(1, a, 1, b); line(0.5, a, 0.5, b, 'glass')
    else:
        line(43, a, 43, b); line(44, a, 44, b); line(43.5, a, 43.5, b, 'glass')
add('</g>')

# ---------- door leaves and swings ----------
add('<g class="plan__door">')
for o, c, a, b, hinge, sw, kind in doors:
    w = b - a
    if kind == 'open':
        continue
    if o == 'V':
        if kind == 'slide':
            line(c - 0.3, a, c - 0.3, a + w * .55); line(c + 0.3, b - w * .55, c + 0.3, b)
            continue
        hy = a if hinge == 'lo' else b
        oy = b if hinge == 'lo' else a
        ex, ey = c + sw * w, hy
        sweep = 1 if (hinge == 'lo') == (sw > 0) else 0
    else:
        if kind == 'slide':
            line(a, c - 0.3, a + w * .55, c - 0.3); line(b - w * .55, c + 0.3, b, c + 0.3)
            continue
        hx = a if hinge == 'lo' else b
        ox = b if hinge == 'lo' else a
        ex, ey = hx, c + sw * w
        sweep = 1 if (hinge == 'lo') == (sw < 0) else 0
    cls = 'leaf main' if kind == 'main' else 'leaf'
    add(f'<line class="{cls}" x1="{px(c if o == "V" else hx)}" y1="{py(hy if o == "V" else c)}" x2="{px(ex)}" y2="{py(ey)}"/>')
    tx, ty = (c, oy) if o == 'V' else (ox, c)
    add(f'<path class="swing" d="M{px(ex)} {py(ey)} A{L(w)} {L(w)} 0 0 {sweep} {px(tx)} {py(ty)}"/>')
add('</g>')

# ---------- furniture ----------
add('<g class="plan__furniture">')
def bed(x, y, w, h):
    rect(x, y, w, h)
    rect(x + 0.3, y + 0.35, w / 2 - 0.5, 1.4); rect(x + w / 2 + 0.2, y + 0.35, w / 2 - 0.5, 1.4)
    line(x, y + 2.3, x + w, y + 2.3)
def wc(x, y, mirror=False):
    rect(x, y, 1.3, 0.9); circle(x + 0.95 if not mirror else x + 0.35, y + 0.45, 0.42)
def basin(x, y):
    rect(x, y, 1.5, 0.8); circle(x + 0.75, y + 0.4, 0.3)
def shower(x, y, w, h):
    rect(x, y, w, h); line(x, y, x + w, y + h, 'thin')

# kitchen
rect(1, 1, 9, 1.8); rect(1, 1, 1.8, 7)
rect(3.2, 1.35, 1.6, 1.1, 'thin')
for cx, cy in [(6.2, 1.55), (7.6, 1.55), (6.2, 2.4), (7.6, 2.4)]: circle(cx, cy, .38, 'thin')
# utility
rect(11.3, 1.3, 2, 2); circle(12.3, 2.3, .7, 'thin'); rect(11, 4, 1.3, 8, 'thin')
# living
rect(3.5, 17, 10.5, 10, 'thin dash')
rect(2, 17.4, 2.8, 8.6); rect(4.8, 23.2, 4.5, 2.8)
circle(8.2, 20.2, 1.3)
rect(14.2, 16.2, 1.5, 3.6)
# dining
rect(4.5, 32, 7.5, 4)
for cx in (5.3, 8.25, 11.2):
    rect(cx - .55, 30.7, 1.1, 1.1, 'thin'); rect(cx - .55, 36.2, 1.1, 1.1, 'thin')
# balcony
circle(3, 44.5, 1, 'thin'); circle(5.2, 45.4, .7, 'thin'); rect(9, 45.3, 5, 1.4, 'thin')
# passage runner
rect(18.6, 3, 1.8, 40, 'thin dash')
# master
bed(28, 1.4, 6, 7)
rect(26.6, 1.4, 1.2, 1.4); rect(34.3, 1.4, 1.2, 1.4)
rect(24, 12.4, 8, 1.3)
# master bath
shower(40.3, 1.2, 2.5, 2.4); wc(41.2, 4.6); basin(39.0, 6.0)
# walk-in
rect(37.2, 9.2, 5.6, 1.2, 'thin'); line(37.2, 11.2, 42.8, 11.2, 'thin dash')
# bedroom 2
bed(28.5, 15.6, 6.5, 7)
rect(24.2, 15.6, 1.3, 1.4); rect(35, 15.6, 1.3, 1.4)
rect(30, 25.4, 6.5, 1.3)
basin(39.2, 15.3); wc(41.2, 20.2); shower(38.2, 23.5, 4.6, 3.3)
# bedroom 3
bed(28.5, 28.6, 6.5, 7)
rect(24.2, 28.6, 1.3, 1.4); rect(35, 28.6, 1.3, 1.4)
rect(30.5, 38.2, 6.5, 1.3)
basin(39.2, 28.3); wc(41.2, 33.2); shower(38.2, 36.0, 4.6, 3.8)
# balcony 2
circle(30, 44, .9); circle(27.8, 44, .7, 'thin'); circle(32.2, 44, .7, 'thin')
circle(40, 44.5, 1, 'thin')
add('</g>')

# ---------- rooms (hit areas + labels) ----------
add('<g class="plan__rooms">')
for rid, name, x, y, w, h, area, (lx, ly) in rooms:
    add(f'<g class="room" data-room="{rid}">')
    rect(x, y, w, h, 'room__hit')
    add(f'<text class="room__name" x="{px(lx)}" y="{py(ly)}">{name}</text>')
    if area:
        add(f'<text class="room__area" x="{px(lx)}" y="{py(ly + 1.6)}">{area}</text>')
    add('</g>')
add('</g>')

# ---------- annotations ----------
add('<g class="plan__notes">')
add(f'<g transform="translate({px(47.3)} {py(2.2)})"><path d="M0 9 L6 -9 L0 -4.5 L-6 -9 Z" class="north"/><text y="26">N</text></g>')
path(f'M{px(19.5)} {py(53.6)} L{px(19.5)} {py(49.4)}', 'enter')
path(f'M{px(17.8)} {py(51.1)} L{px(19.5)} {py(49.4)} L{px(21.2)} {py(51.1)}', 'enter')
add(f'<text class="note" x="{px(20.8)}" y="{py(53.2)}">Entrance</text>')
add(f'<rect class="scale" x="{px(1)}" y="{py(53)}" width="{L(4)}" height="3"/>')
add(f'<rect class="scale hollow" x="{px(5)}" y="{py(53)}" width="{L(4)}" height="3"/>')
add(f'<text class="note" x="{px(1)}" y="{py(52.3)}">0</text>')
add(f'<text class="note end" x="{px(9)}" y="{py(52.3)}">8 ft</text>')
add('</g>')

print('<svg class="plan__svg" viewBox="-8 -14 456 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="planTitle planDesc">')
print('<title id="planTitle">Floor plan of a 3 BHK residence</title>')
print('<desc id="planDesc">Plan with living, dining, kitchen, three bedrooms, three bathrooms, two balconies, utility and walk-in. Hover or focus a room to highlight it.</desc>')
print('\n'.join(out))
print('</svg>')
