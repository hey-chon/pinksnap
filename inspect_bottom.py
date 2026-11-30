from PIL import Image
import numpy as np

text_img = Image.open('text_isolated.png')
arr = np.array(text_img, dtype=int)
# Text is white (R > 210, G > 210, B > 210)
# Polka dots are pinkish/light (R > 180, G ~ 140, B ~ 140)
# Notice text has R, G, B all > 220
white_mask = (arr[:, :, 0] > 220) & (arr[:, :, 1] > 220) & (arr[:, :, 2] > 220)
ys, xs = np.where(white_mask)
print(f"White text bounds in text_isolated: x={xs.min()}..{xs.max()} (w={xs.max()-xs.min()}), y={ys.min()}..{ys.max()} (h={ys.max()-ys.min()})")
