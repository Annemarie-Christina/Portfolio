from PIL import Image

img = Image.open('public/icons/check box.png')
width, height = img.size

# Find the first non-transparent pixel from left, right, top, bottom
left_limit = width
right_limit = 0
top_limit = height
bottom_limit = 0

for y in range(height):
    for x in range(width):
        r, g, b, a = img.getpixel((x, y))
        if a > 50:  # non-transparent pixel
            if x < left_limit:
                left_limit = x
            if x > right_limit:
                right_limit = x
            if y < top_limit:
                top_limit = y
            if y > bottom_limit:
                bottom_limit = y

print(f"Non-transparent bounding box: left={left_limit}, right={right_limit}, top={top_limit}, bottom={bottom_limit}")
print(f"Transparent padding: left={left_limit}, right={width - 1 - right_limit}, top={top_limit}, bottom={height - 1 - bottom_limit}")
