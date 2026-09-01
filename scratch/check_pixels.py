import os
from PIL import Image

img_path = 'public/icons/check box.png'
if os.path.exists(img_path):
    img = Image.open(img_path)
    width, height = img.size
    print(f"Image size: {width}x{height}")
    # Print the alpha value of the center pixel
    center_pixel = img.getpixel((width // 2, height // 2))
    print(f"Center pixel color and alpha: {center_pixel}")
else:
    print("File not found")
