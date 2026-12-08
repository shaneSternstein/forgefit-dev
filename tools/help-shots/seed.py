import datetime, json
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
k = lambda d: d.isoformat()
days = json.load(open(__import__('pathlib').Path(__file__).resolve().parent / 'days.json'))
base = {'flat_bench': 85, 'inc_bench': 65, 'iso_shoulder': 55, 'lat_raise': 15, 'tri_pushdown': 40, 'tri_ext': 30}
sess, rides = {}, {}
import random; random.seed(4)
W = 8
for w in range(W, 0, -1):          # w weeks ago
    for di, d in enumerate(days):
        if w == 1 and di == 5: continue          # missed one last week
        if w in (4,) and di in (2, 5): continue  # a light week
        date = mon - datetime.timedelta(weeks=w) + datetime.timedelta(days=d['dow'] - 1)
        ex = {}
        for n, (eid, sets, reps) in enumerate(d['ex']):
            import re; nums = [int(x) for x in re.findall(r'\d+', reps)] or [10]; lo, top = nums[0], nums[-1]
            bw = base.get(eid, 30 + 10 * ((n * 7 + di * 3) % 6))
            wt = bw + (W - w) // 2 * 2.5; r = lo + (W - w) % 4
            r = min(r, top)
            ex[eid] = [{'weight': str(wt), 'reps': str(r - (1 if s == sets - 1 and n % 2 else 0)), 'done': True} for s in range(sets)]
        sess[k(date)] = {'label': d['label'], 'type': d['type'], 'finished': True, 'exercises': ex}
    for off, t, dur, dist in [(2, 'bike', '25', '8.0'), (5, 'run', '30', '2.9')]:
        date = mon - datetime.timedelta(weeks=w) + datetime.timedelta(days=off)
        if w in (3, 6) and off == 5: continue
        rides[k(date)] = {'type': t, 'duration': dur, 'distance': dist}
rides[k(mon + datetime.timedelta(days=0))] = {'type': 'bike', 'duration': '20', 'distance': '6.0'}
seed = {'settings:user': {'startDate': k(mon - datetime.timedelta(weeks=W)), 'unit': 'lbs', 'mode': 'program', 'name': 'Alex', 'weightJump': 2.5, 'aims': {'Hamstrings': [10, 16], 'Calves': [10, 16], 'Chest': [8, 12], 'Glutes': [10, 16]}},
        'data:sessions': sess, 'data:rides': rides,
        'meta': {'seenVersion': '99', 'introSeen': True, 'lastWelcomeDate': 'x'}}
