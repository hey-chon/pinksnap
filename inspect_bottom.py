from PIL import Image

im = Image.open('public/templates/polkadots.jpg')
crop_text = im.crop((50, 2080, im.width - 50, 2330))
crop_text.save('debug_text_area.png')
print("Saved debug_text_area.png, size:", crop_text.size)
