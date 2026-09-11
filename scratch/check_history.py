import sqlite3, shutil, os, sys
sys.stdout.reconfigure(encoding='utf-8')

src = os.path.expanduser('~') + r'\AppData\Local\Google\Chrome\User Data\Default\History'
dst = r'scratch\chrome_history_copy.db'
if os.path.exists(src):
    shutil.copyfile(src, dst)
    conn = sqlite3.connect(dst)
    c = conn.cursor()
    c.execute('SELECT url, title, datetime(last_visit_time/1000000-11644473600, "unixepoch") FROM urls ORDER BY last_visit_time DESC LIMIT 25')
    for row in c.fetchall():
        print(row)
