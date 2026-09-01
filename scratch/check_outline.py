from PIL import Image

img = Image.open('public/icons/check box.png')
width, height = img.size
y = height // 2

print(f"Pixels along horizontal center line (y={y}):")
for x in range(width):
    r, g, b, a = img.getpixel((x, y))
    print(f"x={x:2d}: color=({r:3d}, {g:3d}, {b:3d}), alpha={a:3d}")
