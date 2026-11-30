from PIL import Image
import numpy as np

im = Image.open('public/templates/polkadots.jpg')
w, h = im.size

# Check top banner
top_crop = im.crop((0, 0, w, 80))
top_crop.save('debug_top.png')

# Check bottom banner
bottom_crop = im.crop((0, 1950, w, h))
bottom_crop.save('debug_bottom.png')

# Check gap 0-1
gap01 = im.crop((0, 460, w, 580))
gap01.save('debug_gap01.png')

# Check corners where flowers are
# Slot 0 top-left
f0 = im.crop((0, 40, 180, 200))
f0.save('debug_flower0.png')

# Slot 1 top-right
f1 = im.crop((w - 180, 540, w, 700))
f1.save('debug_flower1.png')

# Slot 2 top-right
f2 = im.crop((w - 180, 1040, w, 1200))
f2.save('debug_flower2.png')

# Slot 3 top-left
f3 = im.crop((0, 1540, 180, 1700))
f3.save('debug_flower3.png')

print("Saved debug crops!")
