import re, os

scss = open('src/app/app.scss', encoding='utf-8').read()
html = open('src/app/app.html', encoding='utf-8').read()

urls = re.findall(r'url\([\'"]?([^\'")]+)[\'"]?\)', scss)
urls += re.findall(r'src=[\'"]([^\'"]+)[\'"]', html)

print('Found', len(urls), 'urls:')
for u in sorted(set(urls)):
    if u.startswith(('http', 'mailto', 'tel', 'data:')):
        continue
    clean = u.split('?')[0].lstrip('/')
    p_pub = os.path.join('public', clean)
    p_src = os.path.join('src', clean)
    exists = os.path.exists(p_pub) or os.path.exists(p_src)
    if not exists:
        print(f'  MISSING: {u} (checked: {p_pub})')
print('Finished checking.')
