# Tegner ikonet: mini-flytskjema (felles boks → gaffel 🔷 grønn / 🟦 blå → felles boks), elevens vei i oransje.
# Tegnes i 8× størrelse og skaleres ned for myke kanter.
from PIL import Image, ImageDraw
import sys
UT = sys.argv[1]
GRA, GRAKANT = (232, 236, 238), (120, 132, 140)
F, FFYLL = (21, 125, 110), (200, 236, 228)
O, OFYLL = (46, 94, 158), (214, 228, 246)
VEI = (217, 72, 15)
def tegn(n, enkel=False):
    S = 8; W = n * S; im = Image.new("RGBA", (W, W), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    u = W / 128  # enhet: tegnet på et 128-rutenett
    def boks(x0, y0, x1, y1, fyll, kant, k=3):
        d.rounded_rectangle([x0*u, y0*u, x1*u, y1*u], radius=10*u, fill=fyll, outline=kant, width=int(k*u*(1.6 if enkel else 1)))
    def linje(pkt, farge, b):
        d.line([(x*u, y*u) for x, y in pkt], fill=farge, width=int(b*u), joint="curve")
        r = b*u/2
        for x, y in (pkt[0], pkt[-1]): d.ellipse([x*u-r, y*u-r, x*u+r, y*u+r], fill=farge)
    b_gra = 7 if not enkel else 12
    # grå streker (veien eleven ikke går) – bak
    linje([(64, 34), (64, 44), (96, 54), (96, 62)], GRAKANT, b_gra)
    linje([(96, 82), (96, 88), (64, 98), (64, 104)], GRAKANT, b_gra)
    # oransje vei: topp → venstre (🔷) → bunn
    b_vei = 10 if not enkel else 18
    linje([(64, 34), (64, 44), (32, 54), (32, 62)], VEI, b_vei)
    linje([(32, 82), (32, 88), (64, 98), (64, 104)], VEI, b_vei)
    # bokser
    if enkel:   # små størrelser: helfylte bokser, ellers forsvinner de
        boks(28, 4, 100, 36, GRAKANT, GRAKANT)
        boks(2, 56, 60, 88, F, F)
        boks(68, 56, 126, 88, O, O)
        boks(28, 98, 100, 126, GRAKANT, GRAKANT)
    else:
        boks(30, 8, 98, 36, GRA, GRAKANT)
        boks(6, 58, 58, 86, FFYLL, F, 5)
        boks(70, 58, 122, 86, OFYLL, O)
        boks(30, 100, 98, 124, GRA, GRAKANT)
    if enkel: pass
    return im.resize((n, n), Image.LANCZOS)
for n in (16, 32, 48, 128):
    tegn(n, enkel=n <= 32).save(f"{UT}/ikon{n}.png")
# forhåndsvisning: alle størrelser, forstørret, på lys og mørk bakgrunn
vis = Image.new("RGBA", (4*150+20, 2*150+10), (255, 255, 255, 255))
for r, bg in enumerate([(255, 255, 255), (40, 44, 48)]):
    ImageDraw.Draw(vis).rectangle([0, r*155, vis.width, r*155+150], fill=bg)
    for i, n in enumerate((16, 32, 48, 128)):
        im = Image.open(f"{UT}/ikon{n}.png").resize((128, 128), Image.NEAREST if n < 48 else Image.LANCZOS)
        vis.alpha_composite(im, (i*150+15, r*155+11))
vis.save(sys.argv[2])
