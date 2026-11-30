from PIL import Image
import numpy as np

fg = Image.open('public/templates/polkadots-fg.png')
print("FG size:", fg.size, "mode:", fg.mode)
arr = np.array(fg)

# Check alpha around x=45..70 at y=200
print("FG y=200 alpha and RGB around x=45..65:")
for x in range(45, 65):
    print(f"x={x}: rgba={arr[200, x]}")

# What is happening in the current rendering?
# Let's inspect test rendering or generate a test strip with real sample photos
