# Regenerates the info-slide pictures (help/*.webp) from the built index.html, using a sample account with eight weeks of training.
# Run after any change to the Log, Program or Progress screens:  node build.js && python3 tools/help-shots.py
import subprocess, pathlib, re, json, sys
root = pathlib.Path(__file__).resolve().parent.parent; d = root / 'tools' / 'help-shots'; tmp = d / '_constants.mjs'
tmp.write_text((root / 'src' / 'constants.js').read_text())
js = "import('%s').then(m=>{require('fs').writeFileSync('%s',JSON.stringify(m.DEFAULT_PROGRAM_DAYS.map(x=>({label:x.label,type:x.type,dow:x.dayOfWeek,ex:x.exercises.map(e=>[e.id,e.sets,e.reps])}))))})" % (tmp, d / 'days.json')
subprocess.run(['node', '-e', js], check=True); tmp.unlink()
for f in ['cap.py', 'cap2.py']: subprocess.run([sys.executable, str(d / f)], check=True)
used = set(re.findall(r"['\"]([A-Za-z0-9]+)['\"]", ' '.join(re.findall(r"frames: \[([^\]]*)\]", (root / 'src' / 'helpDecks.js').read_text()))))
for f in (root / 'help').glob('*.webp'):
    if f.stem not in used: f.unlink()
print('kept', sorted(x.name for x in (root / 'help').iterdir()), sum(x.stat().st_size for x in (root / 'help').iterdir()) // 1024, 'KB')
