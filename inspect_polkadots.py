from PIL import Image
import numpy as np

im = Image.open('public/templates/polkadots.jpg')
w, h = im.size
print(f"Size: {w}x{h}")

# Check the margins and boxes
# In customization.ts:
# slots:
#   { x: 51, y: 66,   w: 520, h: 404, r: 0 },
#   { x: 51, y: 572,  w: 520, h: 398, r: 0 },
#   { x: 50, y: 1067, w: 520, h: 400, r: 0 },
#   { x: 50, y: 1569, w: 520, h: 414, r: 0 },

# Let's inspect what is around x=51, y=66..470
# Check horizontal cross section across x at y=200
arr = np.array(im)
print("y=200 row colors across x=0..100:")
for x in range(0, 100, 5):
    print(f"x={x}: {arr[200, x]}")

print("\ny=200 row colors across x=550..625:")
for x in range(550, w, 5):
    print(f"x={x}: {arr[200, x]}")

# Let's inspect the boundaries of the white boxes:
# What colors are at x=40..60, y=200?
print("\nAround left border x=40..60 at y=200:")
for x in range(40, 65):
    print(f"x={x}: {arr[200, x]}")

# What colors are inside the box at y=200, x=100..200?
print(f"\nInside box center at y=200, x=300: {arr[200, 300]}")
