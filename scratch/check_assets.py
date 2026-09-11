import re, os

html = open('src/app/app.html', encoding='utf-8').read()
scss = open('src/app/app.scss', encoding='utf-8').read()
styles_scss = open('src/styles.scss', encoding='utf-8').read()

src_matches = re.findall(r'src=["\']([^"\']+)["\']', html)
url_matches = re.findall(r'url\(["\']?([^"\'\)]+)["\']?\)', scss + styles_scss)

all_refs = set(src_matches + url_matches)
missing = []
for ref in all_refs:
    if ref.startswith('http') or ref.startswith('data:'):
        continue
    clean_ref = ref.split('?')[0].lstrip('/')
    p1 = os.path.join('public', clean_ref)
    p2 = os.path.join('src', clean_ref)
    if not os.path.exists(p1) and not os.path.exists(p2):
        missing.append((ref, clean_ref))

print('Total refs:', len(all_refs))
print('Missing assets:', len(missing))
for m in missing:
    print('MISSING:', m)
