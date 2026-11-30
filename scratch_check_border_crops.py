from PIL import Image

for w in [3, 4, 5, 6]:
    im = Image.open(f'scratch_test_border_{w}px.jpg')
    # Crop around slot 0 and slot 1 gap (y=380..520, x=30..200)
    c1 = im.crop((30, 380, 250, 520))
    c1.save(f'scratch_crop_corner_{w}px.png')
    # Crop around slot 1 top-right with flower (y=440..550, x=450..580)
    c2 = im.crop((450, 440, 580, 550))
    c2.save(f'scratch_crop_flower1_{w}px.png')

print('Saved comparison crops!')
