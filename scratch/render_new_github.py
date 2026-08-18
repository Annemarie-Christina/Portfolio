from PIL import Image, ImageDraw
import re

new_path = "M15 0C6.7125 0 0 6.7125 0 15c0 6.6375 4.2938 12.2438 10.2562 14.2312 0.75 0.1313 1.0312 -0.3188 1.0312 -0.7125 0 -0.3563 -0.0187 -1.5375 -0.0187 -2.7938 -3.7687 0.6937 -4.7437 -0.9187 -5.0438 -1.7625 -0.1687 -0.4313 -0.9 -1.7625 -1.5375 -2.1187 -0.525 -0.2812 -1.275 -0.975 -0.0187 -0.9938 1.1812 -0.0187 2.025 1.0875 2.3062 1.5375 1.35 2.2687 3.5063 1.6313 4.3688 1.2375 0.1313 -0.975 0.525 -1.6313 0.9563 -2.0063 -3.3375 -0.375 -6.825 -1.6687 -6.825 -7.4062 0 -1.6313 0.5813 -2.9813 1.5375 -4.0312 -0.15 -0.375 -0.675 -1.9125 0.15 -3.975 0 0 1.2563 -0.3937 4.125 1.5375 1.2 -0.3375 2.475 -0.5063 3.75 -0.5063s2.55 0.1687 3.75 0.5063c2.8687 -1.95 4.125 -1.5375 4.125 -1.5375 0.825 2.0625 0.3 3.6 0.15 3.975 0.9563 1.05 1.5375 2.3813 1.5375 4.0312 0 5.7562 -3.5063 7.0312 -6.8438 7.4062 0.5437 0.4688 1.0125 1.3687 1.0125 2.775 0 2.0063 -0.0187 3.6187 -0.0187 4.125 0 0.3937 0.2812 0.8625 1.0312 0.7125A15.0187 15.0187 0 0 0 30 15c0 -8.2875 -6.7125 -15 -15 -15"

def parse_path(p_str):
    token_re = re.compile(r'([MLHVCSQTAZmlhvcsqtaz])|([-+]?\d*\.\d+|[-+]?\d+)')
    tokens = []
    for match in token_re.finditer(p_str):
        cmd, val = match.groups()
        if cmd:
            tokens.append(cmd)
        else:
            tokens.append(float(val))
    return tokens

# Draw the outline (what it looks like when stroke is applied)
img_stroke = Image.new('RGB', (300, 300), color=(18, 18, 18))
draw_stroke = ImageDraw.Draw(img_stroke)

tokens = parse_path(new_path)
curr_x, curr_y = 0.0, 0.0
start_x, start_y = 0.0, 0.0
i = 0
scale = 10
def scale_point(x, y):
    return x * scale, y * scale

# Keep track of points for filling later if needed, but here we just draw lines to simulate stroke
while i < len(tokens):
    cmd = tokens[i]
    i += 1
    if cmd == 'M':
        curr_x, curr_y = tokens[i], tokens[i+1]
        start_x, start_y = curr_x, curr_y
        i += 2
    elif cmd == 'L':
        next_x, next_y = tokens[i], tokens[i+1]
        draw_stroke.line([scale_point(curr_x, curr_y), scale_point(next_x, next_y)], fill=(137, 188, 217), width=2)
        curr_x, curr_y = next_x, next_y
        i += 2
    elif cmd == 'C':
        x1, y1 = tokens[i], tokens[i+1]
        x2, y2 = tokens[i+2], tokens[i+3]
        x, y = tokens[i+4], tokens[i+5]
        steps = 20
        prev_pt = scale_point(curr_x, curr_y)
        for step in range(1, steps + 1):
            t = step / steps
            bx = (1-t)**3 * curr_x + 3*(1-t)**2*t * x1 + 3*(1-t)*t**2 * x2 + t**3 * x
            by = (1-t)**3 * curr_y + 3*(1-t)**2*t * y1 + 3*(1-t)*t**2 * y2 + t**3 * y
            next_pt = scale_point(bx, by)
            draw_stroke.line([prev_pt, next_pt], fill=(137, 188, 217), width=2)
            prev_pt = next_pt
        curr_x, curr_y = x, y
        i += 6
    elif cmd == 'S' or cmd == 's': # support relative/absolute smooth cubic curves
        # For simplicity, approximate: let's assume it has no smooth C curves in this simple path,
        # but the bootstrap icon path does contain 's' at "s2.55 0.1687 3.75 0.5063"
        # Since 's' is relative smooth curve: control point 1 is reflection of previous control point,
        # but let's approximate or just parse it.
        # Let's see: 's2.55 0.1687 3.75 0.5063' -> relative 's' dx2 dy2 dx dy
        # Control point 2: curr_x + dx2, curr_y + dy2
        # End point: curr_x + dx, curr_y + dy
        dx2, dy2 = tokens[i], tokens[i+1]
        dx, dy = tokens[i+2], tokens[i+3]
        # reflection of control point 2 of previous command as control point 1, or just curr_x, curr_y
        x1, y1 = curr_x, curr_y # simple fallback
        x2, y2 = curr_x + dx2, curr_y + dy2
        x, y = curr_x + dx, curr_y + dy
        
        steps = 20
        prev_pt = scale_point(curr_x, curr_y)
        for step in range(1, steps + 1):
            t = step / steps
            bx = (1-t)**3 * curr_x + 3*(1-t)**2*t * x1 + 3*(1-t)*t**2 * x2 + t**3 * x
            by = (1-t)**3 * curr_y + 3*(1-t)**2*t * y1 + 3*(1-t)*t**2 * y2 + t**3 * y
            next_pt = scale_point(bx, by)
            draw_stroke.line([prev_pt, next_pt], fill=(137, 188, 217), width=2)
            prev_pt = next_pt
        curr_x, curr_y = x, y
        i += 4
    elif cmd == 'A' or cmd == 'a': # Arc command
        # The path ends with "A15.0187 15.0187 0 0 0 30 15"
        # Since it's drawing a half circle from current point to (30, 15) with radius 15.0187,
        # let's just approximate with a line or curve for our test rendering
        next_x, next_y = tokens[i+5], tokens[i+6]
        draw_stroke.line([scale_point(curr_x, curr_y), scale_point(next_x, next_y)], fill=(137, 188, 217), width=2)
        curr_x, curr_y = next_x, next_y
        i += 7
    elif cmd == 'Z' or cmd == 'z':
        draw_stroke.line([scale_point(curr_x, curr_y), scale_point(start_x, start_y)], fill=(137, 188, 217), width=2)
        curr_x, curr_y = start_x, start_y

img_stroke.save('C:/Users/anneh/.gemini/antigravity/brain/243040a8-70ae-44e2-bda9-11970525e7bd/github_new_rendered.png')
print("Saved new rendered image!")
