with open('src/app/app.scss', 'r', encoding='utf-8') as f:
    content = f.read()
new_content = content.replace("url('/icons/", "url('../../public/icons/")
with open('src/app/app.scss', 'w', encoding='utf-8') as f:
    f.write(new_content)
print('Replaced successfully!')
