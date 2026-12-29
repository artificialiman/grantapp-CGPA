from .kit import *

# ------------------------------------------------------------ 1 brachial plexus
def _bp():
    R = [120, 250, 380, 510, 640]; g = []
    g.append(''.join(line([(40, y), (170, y)], CR, i * .15, .3 + i * .15, 13) + lab(20, y - 22, n, an='start', c=GD, a=i * .15, b=.3 + i * .15) for i, (y, n) in enumerate(zip(R, ('C5', 'C6', 'C7', 'C8', 'T1')))))
    g.append(line([(170, 120), (270, 185), (330, 185)], RD, 0, .4, 13) + line([(170, 250), (270, 185)], RD, 0, .4, 13) + line([(170, 380), (330, 380)], GD, .3, .6, 13)
             + line([(170, 510), (270, 575), (330, 575)], BL, .5, .9, 13) + line([(170, 640), (270, 575)], BL, .5, .9, 13)
             + lab(300, 150, 'Upper', an='middle', c=RD, a=.3, b=.5) + lab(290, 350, 'Middle', an='middle', c=GD, a=.5, b=.7) + lab(300, 632, 'Lower', an='middle', c=BL, a=.8, b=1))
    g.append(line([(330, 185), (470, 185), (560, 210)], RD, 0, .4, 11) + line([(330, 380), (440, 320), (560, 210)], GD, 0, .5, 11) + line([(330, 575), (560, 575)], BL, 0, .5, 11)
             + line([(330, 185), (430, 300), (560, 385)], RD, .4, .9, 7) + line([(330, 380), (560, 385)], GD, .4, .9, 7) + line([(330, 575), (430, 470), (560, 385)], BL, .4, .9, 7)
             + note(440, 740, 'thick: anterior   thin: posterior', a=.5, b=.8))
    g.append(line([(560, 210), (690, 210)], PU, 0, .3, 14) + line([(560, 385), (690, 385)], GN, .2, .5, 14) + line([(560, 575), (690, 575)], PK, .4, .7, 14)
             + lab(625, 178, 'Lateral', an='middle', c=PU, a=.1, b=.4) + lab(625, 355, 'Posterior', an='middle', c=GN, a=.3, b=.6) + lab(625, 625, 'Medial', an='middle', c=PK, a=.5, b=.8))
    g.append(line([(690, 210), (760, 130)], PU, 0, .2, 11) + lab(700, 96, 'Musculocutaneous', an='middle', a=.1, b=.3)
             + line([(690, 385), (770, 330)], GN, .2, .4, 11) + lab(782, 336, 'Axillary', a=.3, b=.5) + line([(690, 385), (770, 430)], GN, .3, .5, 11) + lab(782, 442, 'Radial', a=.4, b=.6)
             + line([(690, 210), (735, 250), (790, 235)], PU, .5, .7, 9) + line([(690, 575), (725, 330), (790, 235)], PK, .5, .75, 9) + lab(800, 246, 'Median', a=.7, b=.85)
             + line([(690, 575), (780, 640)], PK, .8, .95, 11) + lab(792, 652, 'Ulnar', a=.85, b=1))
    return g
g = _bp()
def hand(x, y, k, bend, a, b):
    """A right hand from the front, k scales; bend lists finger lengths and the thumb's reach."""
    f = [(-46, -118), (-16, -132), (14, -122), (42, -96)]
    d = shape([(x - 56 * k, y + 70 * k), (x - 58 * k, y - 20 * k), (x - 20 * k, y - 40 * k), (x + 50 * k, y - 28 * k), (x + 56 * k, y + 20 * k), (x + 36 * k, y + 74 * k)], SK, CR, a, b)
    for (fx, fy), m in zip(f, bend): d += L(f'M{x+fx*k} {y-20*k}L{x+(fx+m[1])*k} {y+fy*m[0]*k}', SK, a, b, 25 * k)
    return d
l = Lesson('ana', 1, 'The brachial plexus', 'Roots, trunks, divisions, cords, branches. Draw it once a day until your hand knows it.', 'upper limb, surgery, neurology')
l.pic('Draw it in five moves', [(g[0], 'Five **roots**: C5, C6, C7, C8 and T1. They come out between the scalene muscles.'),
    (g[1], 'Three **trunks**: upper from C5 and C6, middle from C7 alone, lower from C8 and T1.'),
    (g[2], 'Each trunk splits: one **anterior** and one **posterior** division. Three posterior ones meet.'),
    (g[3], 'Three **cords**, named by their side of the axillary artery.'),
    (g[4], 'Five **branches**. The median nerve has two parents, so the picture makes an M.')], 780)
def arm(a=0, b=.5):
    return shape([(120, 30), (230, 60), (300, 200), (330, 360), (420, 520), (560, 640), (520, 700), (380, 610), (270, 480), (210, 340), (150, 220), (70, 130)], '#2A3768', MU, a, b)
l.pic('Where each nerve is hurt', [
    (tube([(170, 90), (250, 250), (280, 390)], 34, BN, 0, .4) + tube([(300, 420), (400, 530), (520, 630)], 26, BN, .2, .6) + C(168, 80, 40, BN, 0, .3) + lab(330, 60, 'Humerus', (215, 170), a=.5, b=.8), 'Start with the bones. Each nerve is hurt where it touches one.'),
    (line([(120, 60), (140, 130), (215, 140)], GN, 0, .5, 11) + lab(420, 135, 'Axillary: surgical neck', (200, 142), c=GN), '**Axillary** winds round the surgical neck. Loss: deltoid, and skin over it.'),
    (line([(150, 110), (190, 200), (280, 260), (300, 340), (330, 430)], GD, 0, .6, 11) + lab(420, 250, 'Radial: spiral groove', (280, 260), c=GD), '**Radial** lies in the spiral groove of the shaft. Loss: **wrist drop**.'),
    (line([(120, 140), (170, 330), (238, 428), (300, 500), (470, 640)], PK, 0, .7, 11) + lab(40, 560, 'Ulnar: behind the/medial epicondyle', (240, 430), c=PK), '**Ulnar** lies behind the medial epicondyle, the "funny bone". Loss: **claw** of the ring and little fingers.'),
    (line([(140, 130), (215, 320), (310, 440), (430, 575), (545, 670)], PU, 0, .7, 11) + lab(520, 500, 'Median: front of elbow/and carpal tunnel', (420, 562), c=PU), '**Median** is hurt at the elbow or the wrist. Loss: thumb opposition and skin of 3½ fingers.')], 730)
l.pic('Three hands to recognise', [
    (L('M150 420V250', SK, 0, .4, 70) + L('M150 250Q150 190 210 200', SK, .2, .6, 62) + ''.join(L(f'M{205+i*4} {190+i*16}Q{270+i*6} {210+i*14} {262+i*5} {292+i*10}', SK, .3, .8, 19) for i in range(4)) + lab(170, 500, 'Wrist drop', an='middle', c=GD, z=36) + note(170, 545, 'radial'), '**Wrist drop.** The radial nerve lifts the wrist, so without it the hand hangs.'),
    (hand(460, 340, 1, [(1, 0), (1, 0), (.45, 6), (.42, 8)], 0, .6) + L('M414 350L372 288', SK, .1, .6, 26) + lab(460, 500, 'Claw hand', an='middle', c=PK, z=36) + note(460, 545, 'ulnar'), '**Claw.** Ring and little fingers extend at the knuckle and bend at the next joints.'),
    (hand(750, 340, 1, [(1.05, -6), (1.05, 0), (.4, 6), (.36, 8)], 0, .6) + L('M706 350L664 262', SK, .1, .6, 26) + lab(750, 500, 'Hand of/benediction', an='middle', c=PU, z=36) + note(750, 585, 'median, high'), 'Asked to make a fist, the thumb, index and middle stay up: a **high median** injury.')], 620, recall='Name the nerve for each hand.')
quiz(l, ('A baby\'s arm hangs, turned in, palm facing back, after a hard delivery. Which roots?', 'C5 and C6, the upper trunk: Erb palsy.'), ('Which cord gives both the axillary and the radial nerve?', 'The posterior cord.'))

# ------------------------------------------------------------ 2 upper limb arteries
l = Lesson('ana', 2, 'Arteries of the upper limb', 'One tube changes its name three times. The landmark tells you the new name.', 'brachial plexus, blood pressure, surgery')
l.pic('One artery, new names', [
    (shape([(60, 60), (330, 40), (420, 150), (440, 400), (420, 640), (400, 830), (310, 860), (270, 660), (270, 420), (250, 240), (90, 200)], '#1D2A58', MU, 0, .5, 4) + tube([(90, 120), (210, 105)], 30, RD, .3, .8) + lab(500, 80, 'Subclavian', (180, 106), c=RD), '**Subclavian** runs until the outer border of the first rib.'),
    (tube([(210, 105), (300, 150), (325, 240)], 28, RD, 0, .6) + S('M200 70L232 142', GD, 0, .2, 6) + lab(500, 180, 'Axillary: 3 parts', (308, 170), c=RD), '**Axillary** from the first rib to teres major. Pectoralis minor divides it into 3 parts with 1, 2 and 3 branches.'),
    (tube([(325, 240), (345, 380), (350, 480)], 26, RD, 0, .6) + S('M296 236L360 246', GD, 0, .2, 6) + lab(500, 330, 'Brachial', (340, 350), c=RD) + note(500, 372, 'cuff and stethoscope here', an='start'), '**Brachial** to the front of the elbow, medial to the biceps tendon. This is where you listen for blood pressure.'),
    (tube([(350, 480), (395, 600), (390, 790)], 20, RD, 0, .7) + tube([(350, 480), (310, 600), (325, 790)], 22, RD, 0, .7) + lab(500, 610, 'Radial: lateral', (396, 640), c=RD) + lab(20, 610, 'Ulnar', (306, 640), c=RD), 'At the neck of the radius it divides: **radial** and **ulnar**. You count the pulse on the radial.'),
    (L('M390 790Q356 850 325 790', RD, 0, .4, 14) + L('M388 760Q356 800 325 764', RD, .2, .6, 9) + lab(500, 800, 'Superficial and/deep palmar arches', (362, 826), c=RD), 'They meet in the hand as two arches. The **superficial** is mainly ulnar and the **deep** mainly radial.')], 880)
l.pic('Cubital fossa and carpal tunnel', [
    (S('M60 70H400L230 430Z', MU, 0, .3, 5) + lab(230, 50, 'line between epicondyles', an='middle', z=32, c=MU, a=.1, b=.3) + tube([(310, 90), (270, 250), (240, 400)], 22, BN, .3, .6) + lab(430, 130, 'Tendon of biceps', (306, 120), c=BN), 'The **cubital fossa** is a triangle in front of the elbow. From lateral to medial, first the **tendon**.'),
    (tube([(235, 80), (225, 230), (225, 380)], 20, RD, 0, .5) + lab(430, 230, 'Artery: brachial', (228, 210), c=RD) + line([(165, 80), (185, 250), (215, 420)], GD, .4, .9, 12) + lab(430, 330, 'Nerve: median', (188, 262), c=GD), 'Then the brachial **artery**, then the median **nerve**. Tendon, artery, nerve: **TAN**.'),
    (S('M110 640Q230 500 700 510Q850 540 830 660Q820 760 470 780Q130 770 110 640Z', CR, 0, .4, 26, DK) + L('M190 600Q470 480 770 580', GN, .3, .6, 16) + lab(470, 490, 'Flexor retinaculum', an='middle', c=GN), 'At the wrist the carpal bones make a gutter. The **flexor retinaculum** roofs it.'),
    (''.join(C(x, y, 27, BN, .05 * i, .3 + .05 * i, CR, 3) for i, (x, y) in enumerate([(370, 655), (440, 655), (510, 655), (580, 655), (380, 718), (450, 718), (520, 718), (590, 718), (270, 680)])) + C(330, 598, 24, GD, .6, .9, NV, 4) + lab(470, 850, '9 tendons and the median nerve', (330, 598), an='middle', c=GD, a=.6, b=.9), 'Inside: nine flexor tendons and the **median nerve**. Swelling presses the nerve first.')], 880)
quiz(l, ('A child falls on the elbow and the radial pulse disappears. Which artery, and which fracture?', 'Brachial, in a supracondylar fracture of the humerus.'), ('Which nerve and artery pass outside the carpal tunnel, over the retinaculum?', 'The ulnar nerve and artery.'))

# ------------------------------------------------------------ 3 lower limb nerves
l = Lesson('ana', 3, 'Nerves of the lower limb', 'Front of thigh femoral, inner thigh obturator, everything behind and below sciatic.', 'gait, injections, surgery')
l.pic('Three nerves, three territories', [
    (shape([(300, 40), (520, 30), (560, 180), (520, 420), (500, 520), (520, 700), (480, 880), (440, 930), (350, 930), (380, 860), (370, 700), (360, 520), (300, 300)], '#1D2A58', MU, 0, .5, 4) + note(150, 80, 'right leg/from the front') + line([(400, 60), (430, 160), (440, 300), (420, 420)], GD, .3, .9, 13) + lab(600, 190, 'Femoral L2 to L4', (434, 190), c=GD), '**Femoral**, L2 to L4: front of the thigh. It straightens the knee and gives the knee jerk.'),
    (line([(400, 60), (365, 180), (345, 300)], PU, 0, .6, 13) + lab(20, 280, 'Obturator L2 to L4', (346, 296), c=PU), '**Obturator**, L2 to L4: inner thigh. It pulls the legs together.'),
    (line([(480, 60), (490, 250), (460, 470)], RD, 0, .5, 20) + lab(600, 340, 'Sciatic L4 to S3', (484, 320), c=RD), '**Sciatic**, L4 to S3: the thickest nerve in the body. It bends the knee, then divides above it.'),
    (line([(460, 470), (510, 540), (490, 700), (440, 880)], GN, 0, .6, 12) + lab(600, 550, 'Common fibular/neck of fibula', (510, 545), c=GN) + line([(460, 470), (430, 600), (420, 780), (380, 910)], BL, .4, .95, 12) + lab(20, 680, 'Tibial', (424, 690), c=BL), '**Common fibular** lifts the foot. **Tibial** pushes it down and feels the sole.')], 950)
def foot(x, y, ang, c, a, b): return f'<g transform="rotate({ang} {x} {y})">' + shape([(x - 24, y - 18), (x + 40, y - 14), (x + 150, y + 26), (x + 156, y + 48), (x - 34, y + 48), (x - 44, y + 10)], SK, c, a, b) + '</g>'
l.pic('Foot drop, and the way they walk', [
    (L('M150 60L170 300', SK, 0, .4, 60) + foot(170, 320, 50, CR, .2, .6) + lab(190, 560, 'Foot drop', an='middle', c=GN, z=36) + note(190, 604, 'common fibular'), '**Foot drop:** a cast or a blow at the neck of the fibula. The toe drags, so the knee is lifted high.'),
    (L('M600 60L590 300', SK, 0, .4, 60) + foot(590, 320, -28, CR, .2, .6) + lab(620, 560, 'Cannot stand on toes', an='middle', c=BL, z=36) + note(620, 604, 'tibial'), '**Tibial** injury: no push off, and no feeling on the sole, so ulcers form.')], 640, recall='Name the nerve.')
l.pic('The gluteal injection', [
    (shape([(140, 120), (440, 60), (740, 130), (800, 400), (700, 640), (420, 660), (160, 560), (110, 330)], SK, CR, 0, .4) + S('M450 70V655M115 360H800', NV, .3, .6, 5) + note(270, 220, 'upper outer', NV, 34), 'Divide the buttock into four. This is the right side, from behind; the outer side is on your left here.' if False else 'Divide the buttock into four quarters.'),
    (line([(560, 380), (520, 480), (500, 650)], RD, 0, .6, 26) + lab(600, 560, 'Sciatic', (515, 560), c=NV, a=.3, b=.6), 'The **sciatic nerve** leaves below piriformis and runs through the lower inner quarter.'),
    (C(270, 260, 60, 'none', 0, .3, '#138A4A', 10) + S('M240 260L265 288L305 232', '#138A4A', .3, .5, 11) + note(620, 220, 'gluteus medius/L4 to S1', NV, 32), 'So the needle goes into the **upper outer** quarter. The superior gluteal nerve lies here too: injury drops the opposite hip, **Trendelenburg**.')], 700, recall=False)
quiz(l, ('After an injection a man cannot lift his foot. Where was the needle?', 'Too low and too medial, into the sciatic nerve.'), ('He stands on the right leg and the left hip drops. Which nerve is weak?', 'The right superior gluteal nerve.'))

# ------------------------------------------------------------ 4 femoral triangle and knee
l = Lesson('ana', 4, 'Femoral triangle and the knee', 'NAVEL from outside inwards. In the knee, name the ligament by where it starts on the tibia.', 'hernia, vascular access, sports injury')
l.pic('The femoral triangle', [
    (S('M90 110L790 200', GN, 0, .3, 20) + lab(470, 100, 'Inguinal ligament', (420, 152), c=GN, a=.2, b=.4) + S('M110 120Q200 480 500 850', SK, .3, .6, 34) + lab(20, 620, 'Sartorius', (258, 520), c=SK) + S('M780 210Q700 520 500 850', SK, .5, .8, 34) + lab(690, 700, 'Adductor/longus', (640, 590), c=SK), 'Roof edge: **inguinal ligament**. Lateral: **sartorius**. Medial: **adductor longus**.'),
    (line([(290, 150), (300, 330), (330, 480)], GD, 0, .6, 18) + lab(250, 300, 'N', an='end', c=GD, z=44), 'From outside inwards: **N**, the femoral nerve, outside the sheath.'),
    (tube([(400, 160), (420, 400), (490, 760)], 34, RD, 0, .7) + lab(362, 260, 'A', an='middle', c=RD, z=44), '**A**, the femoral artery, at the mid-inguinal point. You feel it and you puncture it here.'),
    (tube([(490, 170), (500, 400), (510, 760)], 38, BL, 0, .7) + lab(452, 260, 'V', an='middle', c=BL, z=44), '**V**, the femoral vein, medial to the artery. Lines for the sick go in here.'),
    (S('M560 182Q590 300 575 330Q545 300 560 182Z', CR, 0, .4, 5, '#2A3768') + lab(610, 300, 'E', an='start', c=CR, z=44) + S('M620 190L690 200L650 240Z', PU, .4, .7, 5, PU) + lab(700, 330, 'L: lacunar/ligament', (660, 224), c=PU), '**E**, an empty space: the femoral canal, where a **femoral hernia** comes. **L**, the sharp lacunar ligament.')], 880)
l.pic('Inside the knee', [
    (shape([(240, 40), (680, 40), (700, 260), (640, 360), (540, 350), (460, 270), (380, 350), (280, 360), (220, 260)], BN, CR, 0, .4) + shape([(230, 520), (690, 520), (680, 620), (600, 860), (320, 860), (240, 620)], BN, CR, .2, .6) + note(460, 120, 'femur', NV) + note(460, 800, 'tibia', NV) + note(110, 440, 'lateral') + note(810, 440, 'medial'), 'The right knee from the front, bent, with the kneecap away.'),
    (L('M430 560L380 300', RD, 0, .5, 30) + lab(30, 330, 'Anterior/cruciate', (398, 390), c=RD), '**Anterior cruciate:** from the front of the tibia to the lateral condyle. It stops the tibia sliding **forward**.'),
    (L('M500 580L560 320', BL, 0, .5, 32) + lab(730, 330, 'Posterior/cruciate', (540, 400), c=BL), '**Posterior cruciate:** from the back of the tibia to the medial condyle. It stops the tibia sliding **back**.'),
    (L('M240 500Q300 460 380 505', PU, 0, .3, 24) + L('M545 505Q620 460 690 500', PU, .1, .4, 24) + L('M715 200L712 620', GN, .3, .6, 22) + L('M205 200L190 600', GN, .4, .7, 22) + lab(745, 570, 'Medial/collateral', (714, 480), c=GN) + lab(20, 700, 'Menisci', (300, 490), c=PU), 'The **medial meniscus** is tied to the medial collateral ligament, so it moves less and tears more.')], 880)
quiz(l, ('A footballer twists the knee: the anterior cruciate, medial collateral and medial meniscus tear. What is this called?', 'The unhappy triad.'), ('Why does a femoral hernia strangulate so easily?', 'The canal is narrow and the lacunar ligament has a sharp edge.'))
