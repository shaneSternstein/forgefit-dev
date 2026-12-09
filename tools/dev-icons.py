# Builds the DEV look of the app icon (the same swoosh F in blue, with a DEV tag) into icons-dev/ plus its manifest.
# The dev repo uses these in place of icons/ and manifest.webmanifest, so the two installed apps are easy to tell apart.
# Run: python3 tools/dev-icons.py
import pathlib, sys, json
root = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / 'icons'))
import icon as I
out = root / 'icons-dev'
I.build('dev', out)
m = json.load(open(root / 'manifest.webmanifest')); m['name'] = 'ForgeFit Dev'; m['short_name'] = 'FF Dev'; m['theme_color'] = '#0B0B0C'
json.dump(m, open(out / 'manifest.webmanifest', 'w'), indent=2)
print(sorted(x.name for x in out.iterdir()))
