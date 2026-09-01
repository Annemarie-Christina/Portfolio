with open('public/icon/logo-icon.svg', 'r') as f:
    content = f.read()

# Print any color codes (hex) or fills/strokes
import re
colors = re.findall(r'#[0-9a-fA-F]{3,6}', content)
print("Colors in logo-icon.svg:", set(colors))
