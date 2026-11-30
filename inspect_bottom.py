from PIL import Image
import numpy as np

test = Image.open('f0_test_on_photo.png')
arr = np.array(test)
w, h = test.size

# Check corner (x=0..30, y=0..30) - should be teal photo (40, 160, 160)
print("Corner (x=10, y=10):", arr[10, 10])

# Check center of flower (x=68, y=44) - should be yellowish flower center
print("Center (x=68, y=44):", arr[44, 68])

# Check far side (x=110, y=100) - should be teal photo (40, 160, 160)
print("Far side (x=110, y=100):", arr[100, 110])

# Check edge of flower (x=30, y=44) - smooth transition
print("Petal edge (x=35, y=44):", arr[44, 35])
