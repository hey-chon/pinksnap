import numpy as np
from PIL import Image, ImageDraw

bg = Image.open('public/templates/polkadots.jpg')
fg_base = Image.open('public/templates/polkadots-fg.png')

NW, NH = 600, 2000
MARGIN_X = 42
SLOT_W = 516
SLOT_H = 340
TOP_Y = 65
GAP_Y = 60
SLOT_R = 8

SLOTS = [
    (MARGIN_X, TOP_Y + 0 * (SLOT_H + GAP_Y), SLOT_W, SLOT_H),
    (MARGIN_X, TOP_Y + 1 * (SLOT_H + GAP_Y), SLOT_W, SLOT_H),
    (MARGIN_X, TOP_Y + 2 * (SLOT_H + GAP_Y), SLOT_W, SLOT_H),
    (MARGIN_X, TOP_Y + 3 * (SLOT_H + GAP_Y), SLOT_W, SLOT_H),
]

# Let's test stroke widths: 3, 4, 5, 6
for border_w in [3, 4, 5, 6]:
    comp = bg.convert('RGBA')
    
    # Draw sample photos in slots
    colors = [
        (60, 65, 70, 255),
        (65, 70, 75, 255),
        (70, 75, 80, 255),
        (55, 60, 65, 255),
    ]
    for i, (sx, sy, sw, sh) in enumerate(SLOTS):
        photo = Image.new('RGBA', (sw, sh), colors[i])
        mask = Image.new('L', (sw, sh), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle([0, 0, sw, sh], radius=SLOT_R, fill=255)
        comp.paste(photo, (sx, sy), mask)
    
    # Draw the white border for each slot
    border_layer = Image.new('RGBA', (NW, NH), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(border_layer)
    for (sx, sy, sw, sh) in SLOTS:
        # Stroke centered on slot boundary
        bdraw.rounded_rectangle(
            [sx, sy, sx + sw, sy + sh],
            radius=SLOT_R,
            outline=(255, 255, 255, 255),
            width=border_w
        )
    
    # Layer: photos -> border -> daisy flowers
    comp = Image.alpha_composite(comp, border_layer)
    comp = Image.alpha_composite(comp, fg_base)
    
    comp.convert('RGB').save(f'scratch_test_border_{border_w}px.jpg', quality=96)
    print(f'Saved scratch_test_border_{border_w}px.jpg')
