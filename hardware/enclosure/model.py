# GNSS light board enclosure, parametric build123d source. Units: mm.
# Axes follow the PCB data pack: X right, Y up, PCB lower-left = (0,0), PCB TOP face = Z0.
from build123d import *

# ---- PCB (verified against ePro2 / Gerber / STEP) ----
PCB_L, PCB_W, PCB_R = 80.0, 50.0, 3.0
PCB_T = 1.2              # ordered thickness; a 1.6 board also fits, seam opens by 0.4
HOLES = [(3, 47), (77, 47), (3, 3), (77, 3)]
BATTERY_H = 18.0         # user requirement: clear height below PCB bottom

# ---- shell ----
WALL = 2.4
FLOOR = 2.0
TOP = 2.2
GAP = 0.5                # PCB edge to wall
CEIL_Z = 17.2            # inside face of lid; leaves about 1.6 above the assumed glass (glass height NOT measured)
SPLIT_Z = 1.6            # lid lower edge
SEAM = 0.2               # gap that guarantees the screws clamp the PCB
LIP_H, LIP_T, LIP_C = 1.5, 1.1, 0.2
EDGE_C = 1.2             # outer edge chamfer

# ---- screws: M3x12 countersunk, from below, into 2.6 pilot in lid ----
CLEAR_D, HEAD_D, PILOT_D, PILOT_H = 3.4, 6.6, 2.6, 9.0
POST_TIP_R, POST_R, LID_BOSS_R = 3.2, 4.8, 2.9
POST_STRAIGHT = 3.0      # plastic between PCB and countersink

# ---- openings ----
SCREEN_C, SCREEN_S = (20.0, 29.5), 26.0   # from video fit, NOT caliper data
USB_Y, USB_Z, USB_W, USB_H = 25.0, 1.58, 13.0, 7.2
SMA_Y, SMA_Z, SMA_D = 40.005, 6.4, 10.5
CN1_Y0, CN1_Y1, CN1_X = 7.2, 16.8, 88.5   # inner pocket for the battery plug
CN1_SIDE_L, CN1_SIDE_R = 2.4, 1.7
H1_C, H1_L, H1_W = (14.478, 47.752), 11.8, 3.6
R13_C, R13_D = (60.858, 21.819), 7.0
KEYS = [31.667, 48.333, 65.0]
KEY_Y, RST_X, SW_TOP = 5.0, 15.0, 4.3
ROD_D, BORE_D, FLANGE_D, FLANGE_T, KEY_PLAY = 6.0, 6.5, 8.6, 1.6, 0.5
KEY_PROUD = 1.2
LED_SLOT = (36.9, 43.9, 4.3, 7.0)         # y0, y1, z0, z1 in left wall: look in at LED2, LED3, LED4
LED1_SLOT = (29.9, 32.3, 4.3, 10.0)       # x0, x1, z0, z1 in back wall: look down at LED1

# ---- derived ----
PCB_B = -PCB_T
FLOOR_Z = PCB_B - BATTERY_H
BOT_Z = FLOOR_Z - FLOOR
TOP_Z = CEIL_Z + TOP
BASE_TOP = SPLIT_Z - SEAM
XI0, XI1, YI0, YI1 = -GAP, PCB_L + GAP, -GAP, PCB_W + GAP
XO1 = XI1 + WALL


def zbox(x0, x1, y0, y1, z0, z1):
    return Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * Box(x1 - x0, y1 - y0, z1 - z0)


def rbox(off, z0, z1):
    s = Pos(PCB_L / 2, PCB_W / 2, z0) * RectangleRounded(PCB_L + 2 * off, PCB_W + 2 * off, PCB_R + off)
    return extrude(s, z1 - z0)


def cyl(x, y, r, z0, z1):
    return Pos(x, y, (z0 + z1) / 2) * Cylinder(r, z1 - z0)


def cone(x, y, r0, r1, z0, z1):
    return Pos(x, y, (z0 + z1) / 2) * Cone(r0, r1, z1 - z0)


def xz_prism(pts, y0, y1):
    f = make_face(Polyline(*[(x, y0, z) for x, z in pts], close=True))
    return extrude(f, y1 - y0, dir=(0, 1, 0))


def corner_fill(hx, hy, z0, z1):
    x0, x1 = (XI0 - .2, hx) if hx < 40 else (hx, XI1 + .2)
    y0, y1 = (YI0 - .2, hy) if hy < 25 else (hy, YI1 + .2)
    return zbox(x0, x1, y0, y1, z0, z1) & rbox(GAP + .2, z0, z1)


# wedge-shaped side bay for the CN1 battery plug; 45 deg slopes print without support
S = 2.4 * 2 ** 0.5
B0, T0 = -14.0, 14.5
D = CN1_X - XI1
bay_in = xz_prism([(XI1 - 3, B0), (XI1, B0), (CN1_X, B0 + D), (CN1_X, T0 - D), (XI1, T0), (XI1 - 3, T0)], CN1_Y0, CN1_Y1)
XB = CN1_X + WALL
bay_out = xz_prism([(XI1 + .5, B0 - S + .5), (XB, B0 - S + XB - XI1), (XB, T0 + S - XB + XI1), (XI1 + .5, T0 + S - .5)],
                   CN1_Y0 - CN1_SIDE_L, CN1_Y1 + CN1_SIDE_R)

outer = chamfer(rbox(GAP + WALL, BOT_Z, TOP_Z).edges().group_by(Axis.Z)[0], EDGE_C)
outer = chamfer(outer.edges().group_by(Axis.Z)[-1], EDGE_C)
inner = rbox(GAP, FLOOR_Z, CEIL_Z)
shell = (outer + bay_out) - inner - bay_in

# right wall connector openings, split between both halves
usb = extrude(Plane(origin=(XI1 - 1, USB_Y, USB_Z), x_dir=(0, 1, 0), z_dir=(1, 0, 0)) * RectangleRounded(USB_W, USB_H, 2), WALL + 2)
usb += zbox(XI1 - 1, XO1 + 1, USB_Y - USB_W / 2, USB_Y + USB_W / 2, BASE_TOP - .1, SPLIT_Z + .1)
sma = Pos(XI1 + WALL / 2, SMA_Y, SMA_Z) * Rot(0, 90, 0) * Cylinder(SMA_D / 2, WALL + 2)
sma += zbox(XI1 - 1, XO1 + 1, SMA_Y - SMA_D / 2, SMA_Y + SMA_D / 2, BASE_TOP - .1, SMA_Z)
shell = shell - usb - sma

far = 60
base = shell & zbox(-far, 200, -far, 200, BOT_Z - 1, BASE_TOP)
lid = shell & zbox(-far, 200, -far, 200, SPLIT_Z, TOP_Z + 1)

# alignment lip on left, front and back walls (right wall is butt-jointed around connectors)
LIP_X = 78.0
lip = (rbox(GAP + LIP_T, BASE_TOP - .5, SPLIT_Z + LIP_H) - rbox(GAP, BASE_TOP - 1, SPLIT_Z + 5)) & zbox(-9, LIP_X, -9, 99, BASE_TOP - .5, 9)
groove = (rbox(GAP + LIP_T + LIP_C, SPLIT_Z - 1, SPLIT_Z + LIP_H + LIP_C + .1) - rbox(GAP - LIP_C, SPLIT_Z - 2, SPLIT_Z + 5)) & zbox(-9, LIP_X + .5, -9, 99, SPLIT_Z - 1, 9)
base = base + lip
lid = lid - groove

# ---- base posts ----
za = PCB_B - POST_STRAIGHT
dr, hr = POST_R - POST_TIP_R, (HEAD_D - CLEAR_D) / 2
for hx, hy in HOLES:
    p = cyl(hx, hy, POST_TIP_R, za, PCB_B) + cone(hx, hy, POST_R, POST_TIP_R, za - dr, za) + cyl(hx, hy, POST_R, FLOOR_Z - .5, za - dr)
    p = (p & rbox(GAP + 1, FLOOR_Z - 1, 0)) + corner_fill(hx, hy, FLOOR_Z - .5, PCB_B)
    base = base + p
for hx, hy in HOLES:
    base = base - cyl(hx, hy, CLEAR_D / 2, za - 1, PCB_B + 1) - cone(hx, hy, HEAD_D / 2, CLEAR_D / 2, za - hr, za) - cyl(hx, hy, HEAD_D / 2, BOT_Z - 1, za - hr)

# ---- lid features ----
LIP_CLR = SPLIT_Z + LIP_H + LIP_C + .1
for hx, hy in HOLES:
    lid = lid + cyl(hx, hy, LID_BOSS_R, 0, CEIL_Z + .5) + corner_fill(hx, hy, LIP_CLR, CEIL_Z + .5)
for x in KEYS:
    lid = lid + cyl(x, KEY_Y, BORE_D / 2 + 1.5, SW_TOP + FLANGE_T + KEY_PLAY, CEIL_Z + .5)
lid = lid + cyl(RST_X, KEY_Y, 3.0, 6.0, CEIL_Z + .5)
lid = lid + cyl(*R13_C, R13_D / 2 + 1.2, 7.0, CEIL_Z + .5)
for hx, hy in HOLES:
    lid = lid - cyl(hx, hy, PILOT_D / 2, -1, PILOT_H) - cone(hx, hy, 1.7, PILOT_D / 2, -.01, .4)
for x in KEYS:
    lid = lid - cyl(x, KEY_Y, BORE_D / 2, 0, TOP_Z + 1)
lid = lid - cyl(RST_X, KEY_Y, 1.4, 0, TOP_Z + 1) - cone(RST_X, KEY_Y, 1.4, 2.4, TOP_Z - 1, TOP_Z + .001)
lid = lid - cyl(*R13_C, R13_D / 2, 0, TOP_Z + 1) - cone(*R13_C, R13_D / 2, R13_D / 2 + 2, TOP_Z - 2, TOP_Z + .001)
# screen window, bevelled outwards
win = Pos(*SCREEN_C, CEIL_Z - .5) * Rectangle(SCREEN_S, SCREEN_S)
lid = lid - extrude(win, TOP + 1)
lid = lid - loft([Pos(*SCREEN_C, TOP_Z - 1.4) * Rectangle(SCREEN_S, SCREEN_S), Pos(*SCREEN_C, TOP_Z + .01) * Rectangle(SCREEN_S + 2.8, SCREEN_S + 2.8)])
lid = lid - extrude(Pos(*H1_C, CEIL_Z - .5) * RectangleRounded(H1_L, H1_W, .6), TOP + 1)
lid = lid - zbox(XI0 - WALL - 1, XI0 + .3, *LED_SLOT)
lid = lid - zbox(LED1_SLOT[0], LED1_SLOT[1], YI1 - .3, YI1 + WALL + 1, LED1_SLOT[2], LED1_SLOT[3])
for y in (10.0, 13.1, 16.2):
    lid = lid - zbox(XI0 - WALL - 1, XI0 + .3, y - .8, y + .8, 4.5, 11.0)
for i in range(6):
    x = 50 + 3.4 * i
    lid = lid - zbox(x - .8, x + .8, YI1 - .3, YI1 + WALL + 1, 6.0, 12.5)
for txt, x, y, s in [("RST", RST_X, 11.9, 3.6), ("SW1", KEYS[0], 11.9, 3.6), ("SW2", KEYS[1], 11.9, 3.6), ("SW3", KEYS[2], 11.9, 3.6), ("SWD", 27.2, 47.75, 3.6), ("LIGHT", R13_C[0], 30.2, 3.6)]:
    lid = lid - extrude(Pos(x, y, TOP_Z - .5) * Text(txt, font_size=s, font_style=FontStyle.BOLD), 1)

# ---- key rod (print 3) and SWD cover ----
KEY_L = TOP_Z + KEY_PROUD - SW_TOP
key = cyl(0, 0, FLANGE_D / 2, 0, FLANGE_T) + cyl(0, 0, ROD_D / 2, 0, KEY_L)
key = chamfer(key.edges().group_by(Axis.Z)[-1], .6)
cap = extrude(RectangleRounded(H1_L + 2.4, H1_W + 2.0, 1.2), 1.0) + extrude(Pos(0, 0, 1) * RectangleRounded(H1_L - .3, H1_W - .3, .5), 2.4)

base, lid = [Part() + s for s in (base, lid)]
for nm, s in [("base", base), ("lid", lid), ("key", key), ("cap", cap)]:
    print(nm, "solids", len(s.solids()), "valid", s.is_valid, "vol", round(s.volume, 1), "size", [round(v, 2) for v in s.bounding_box().size])
    show(s.solids()[0] if len(s.solids()) == 1 else s, nm)
result = lid.solids()[0]
