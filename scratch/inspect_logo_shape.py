from PIL import Image

img = Image.open('public/icon/logo.icon.png').convert('RGBA')
width, height = img.size

# Draw a rough text map of the non-transparent pixels
grid = []
for y in range(0, height, 2):
    row = ""
    for x in range(0, width, 1):
        r, g, b, a = img.getpixel((x, y))
        if a > 100:
            row += "#"
        else:
            row += " "
    grid.append(row)

for row in grid:
    print(row)
