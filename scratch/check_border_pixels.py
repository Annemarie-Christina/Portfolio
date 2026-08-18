from PIL import Image

img = Image.open(r"c:\dev\Portfolio\public\imgs\profil_foto.png")
if img.mode != 'RGBA':
    img = img.convert('RGBA')

width, height = img.size
pixels = img.load()

# Let's find first pixels with A > 200 from the top, left, right, bottom and print their RGB
print("Top boundary pixels (A > 200):")
for x in range(0, width, width // 10):
    for y in range(height):
        r, g, b, a = pixels[x, y]
        if a > 200:
            print(f"x={x}, y={y} -> RGB=({r},{g},{b}), A={a}")
            break

print("\nLeft boundary pixels (A > 200):")
for y in range(0, height, height // 10):
    for x in range(width):
        r, g, b, a = pixels[x, y]
        if a > 200:
            print(f"x={x}, y={y} -> RGB=({r},{g},{b}), A={a}")
            break
