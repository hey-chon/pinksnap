from PIL import Image
import numpy as np

fg = Image.open('public/templates/polkadots-fg.png')
arr = np.array(fg)

slots = [
  (51, 66, 520, 404),
  (51, 572, 520, 398),
  (50, 1067, 520, 400),
  (50, 1569, 520, 414),
]

for i, (sx, sy, sw, sh) in enumerate(slots):
    print(f"=== Slot {i}: x={sx}..{sx+sw}, y={sy}..{sy+sh} ===")
    # Check what is inside the slot near borders
    # Left border: sx..sx+20
    left_alpha = arr[sy+20:sy+sh-20, sx:sx+15, 3]
    left_opaque = np.sum(left_alpha > 0)
    print(f"  Left border opaque pixels in sx..sx+15: {left_opaque}")
    # Top border: sy..sy+15
    top_alpha = arr[sy:sy+15, sx+20:sx+sw-20, 3]
    top_opaque = np.sum(top_alpha > 0)
    print(f"  Top border opaque pixels in sy..sy+15: {top_opaque}")
    # Right border: sx+sw-15..sx+sw
    right_alpha = arr[sy+20:sy+sh-20, sx+sw-15:sx+sw, 3]
    right_opaque = np.sum(right_alpha > 0)
    print(f"  Right border opaque pixels in sx+sw-15..sx+sw: {right_opaque}")
    # Bottom border: sy+sh-15..sy+sh
    bottom_alpha = arr[sy+sh-15:sy+sh, sx+20:sx+sw-20, 3]
    bottom_opaque = np.sum(bottom_alpha > 0)
    print(f"  Bottom border opaque pixels in sy+sh-15..sy+sh: {bottom_opaque}")
