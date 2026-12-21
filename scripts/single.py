# Bundle the built site into one HTML file (for previews): python3 scripts/single.py out.html
import base64, glob, json, os, re, sys
js = open(glob.glob('dist/assets/*.js')[0]).read().replace('</script', '<\\/script')
css = open(glob.glob('dist/assets/*.css')[0]).read()
imgs = {os.path.basename(f)[:-4]: 'data:image/jpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode() for f in glob.glob('public/img/*.jpg')}
html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Ketharti Venture</title>
<meta name="claude:search" content="Website for Ketharti Venture, an export company, with a 3D gold logo, scroll animations and pages for products, gallery, about and contact.">
<style>{css}</style></head><body><div id="root"></div><script>window.__IMG={json.dumps(imgs)}</script><script type="module">{js}</script></body></html>'''
open(sys.argv[1], 'w').write(html)
