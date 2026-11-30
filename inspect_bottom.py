from PIL import Image
import numpy as np

fg = Image.open('public/templates/polkadots-fg.png')
# Crop around flower 0: (0, 30, 200, 200)
f0_fg = fg.crop((0, 30, 200, 200))
f0_fg.save('fg_flower0.png')

# Let's inspect the alpha and RGB
arr = np.array(f0_fg)
# Print alpha distribution
print("Alpha channel in fg_flower0:")
print(f"Total px: {arr.shape[0]*arr.shape[1]}")
print(f"Transparent (alpha=0): {np.sum(arr[:, :, 3] == 0)}")
print(f"Opaque (alpha=255): {np.sum(arr[:, :, 3] == 255)}")
print(f"Semi-transparent: {np.sum((arr[:, :, 3] > 0) & (arr[:, :, 3] < 255))}")
