"""Bundle the design into an offline, single-file review artifact."""
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + (root / "style.css").read_text(encoding="utf-8") + '\n</style>')
html = html.replace('<script src="app.js"></script>', '<script>\n' + (root / "app.js").read_text(encoding="utf-8") + '\n</script>')
output = root.parent / "guifa-admin.html"
output.write_text(html, encoding="utf-8")
print(output)
