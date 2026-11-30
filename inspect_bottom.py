from PIL import Image
import numpy as np

im = Image.open('debug_text_area.png')
# Convert to black and white
arr = np.array(im)
gray = (arr[:, :, 0] * 0.299 + arr[:, :, 1] * 0.587 + arr[:, :, 2] * 0.114)
# Polka dots are pinkish/white, background is dark, text is crisp white
# Let's save a thresholded binary image
thresh = (gray > 180).astype(np.uint8) * 255
Image.fromarray(thresh).save('debug_text_thresh.png')
print("Saved debug_text_thresh.png")
