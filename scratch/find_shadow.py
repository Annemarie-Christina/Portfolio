import os

dist_path = r"c:\dev\Portfolio\dist"
found = False

for root, dirs, files in os.walk(dist_path):
    for file in files:
        if file.endswith((".js", ".css", ".html")):
            path = os.path.join(root, file)
            try:
                with open(path, "r", encoding="utf-8") as f:
                    content = f.read()
                    if "drop-shadow" in content:
                        print(f"FOUND drop-shadow in: {path}")
                        # print first 100 chars around it
                        idx = content.find("drop-shadow")
                        print("Context:", content[max(0, idx-50):min(len(content), idx+150)])
                        found = True
            except Exception as e:
                print(f"Error reading {path}: {e}")

if not found:
    print("drop-shadow not found anywhere in dist/")
