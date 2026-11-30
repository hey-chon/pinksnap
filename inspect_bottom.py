from PIL import Image
import numpy as np

im = Image.open('public/templates/polkadots.jpg')
# Crop bottom area
bot = im.crop((0, 1980, im.width, im.height))
bot.save('debug_full_bottom.png')
print("Saved debug_full_bottom.png, size:", bot.size)
