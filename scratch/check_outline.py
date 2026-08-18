from PIL import Image

img = Image.open(r"c:\dev\Portfolio\public\imgs\profil_foto.png")
print("Mode:", img.mode)
print("Size:", img.size)

# Find if there are white pixels at the boundary of transparent pixels
# Or check the distribution of alpha and RGB values.
if img.mode == 'RGBA':
    pixels = img.load()
    width, height = img.size
    
    # Let's check some pixels with alpha > 0 to see if they are white (255, 255, 255)
    white_opaque = 0
    non_white_opaque = 0
    transparent = 0
    
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a == 0:
                transparent += 1
            elif r > 240 and g > 240 and b > 240:
                white_opaque += 1
            else:
                non_white_opaque += 1
                
    print(f"Transparent pixels: {transparent}")
    print(f"White/Near-white opaque/semi-opaque pixels: {white_opaque}")
    print(f"Non-white opaque pixels: {non_white_opaque}")
else:
    print("Not RGBA")
