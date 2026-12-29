"""Builds docs/site from the privacy policy and support texts in docs. Run: python3 scripts/build-site.py"""
import html, pathlib, re, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / 'docs/site'


def inline(text):
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', html.escape(text, quote=False))
    return re.sub(r'[\w.+-]+@[\w-]+\.\w+', r'<a href="mailto:\g<0>">\g<0></a>', text)


def convert(markdown):
    out = []
    for block in re.split(r'\n\s*\n', markdown.strip()):
        if block.startswith('## '):
            out.append(f'<h2>{inline(block[3:])}</h2>')
        elif block.startswith('# '):
            out.append(f'<h1>{inline(block[2:])}</h1>')
        elif block.startswith('- '):
            items = ''.join(f'<li>{inline(line[2:])}</li>' for line in block.splitlines())
            out.append(f'<ul>{items}</ul>')
        else:
            out.append(f'<p>{inline(block)}</p>')
    return '\n'.join(out)


PAGE = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<link rel="icon" href="icon.svg">
<style>
body {{ margin: 0; color: #211a45; background: #f5f6fc; font: 17px/1.6 system-ui, sans-serif; }}
header {{ padding: 40px 20px 88px; text-align: center; background: linear-gradient(135deg, #12dcc8, #6a45e0); }}
header img {{ width: 88px; border-radius: 20px; display: block; margin: auto; }}
main {{ max-width: 660px; margin: -56px auto 48px; padding: 12px 32px 32px; background: #fff; border-radius: 16px; }}
h1 {{ font-size: 28px; line-height: 1.25; }}
h2 {{ font-size: 20px; margin-top: 32px; }}
li {{ margin: 8px 0; }}
footer {{ text-align: center; padding-bottom: 40px; }}
footer a {{ margin: 0 12px; }}
a {{ color: #5a35d0; }}
@media (max-width: 720px) {{ main {{ margin-left: 14px; margin-right: 14px; padding: 8px 20px 24px; }} }}
</style>
</head>
<body>
<header><img src="icon.svg" alt="Nap River icon"></header>
<main>
{body}
</main>
<footer><a href="./">Privacy policy</a> <a href="support.html">Support</a></footer>
</body>
</html>
'''

SITE.mkdir(parents=True, exist_ok=True)
blanks = set()
for source, page in {'privacy-policy.md': 'index.html', 'support.md': 'support.html'}.items():
    text = (ROOT / 'docs' / source).read_text()
    title = text.splitlines()[0][2:]
    (SITE / page).write_text(PAGE.format(title=title, body=convert(text)))
    blanks.update(re.findall(r'\[[A-Z ]+\]', text))
shutil.copy(ROOT / 'assets/icon-source/icon.svg', SITE / 'icon.svg')
print('Built docs/site.' + (f' Still to fill in: {", ".join(sorted(blanks))}' if blanks else ''))
