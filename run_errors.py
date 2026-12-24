"""Where does the ranking go wrong? Learning file only, out-of-fold scores."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np
from sklearn.model_selection import KFold
from petfinder import kdd98
from petfinder.donors import BASELINES, ExpectedGift
from petfinder.evaluate import chosen, compare, raised
d, g = kdd98.learning(); s = np.zeros(len(g)); p = np.zeros(len(g))
for tr, te in KFold(5, shuffle=True, random_state=0).split(g):
    a, b = ({k: v[i] for k, v in d.items()} for i in (tr, te)); m = ExpectedGift().fit(a, g[tr]); s[te] = m.score(b); p[te] = m.prob(b)
r = BASELINES["recency x frequency x value"](d); ms, mr = chosen(s, .2), chosen(r, .2)
print("Predicted v actual by tenth (chance %, $ per person)")
for q in np.array_split(np.argsort(s), 10): print(f"  {p[q].mean():.1%} {np.mean(g[q]>0):.1%} | {s[q].mean():.2f} {g[q].mean():.2f}")
print("Gain over RFV at 20% when single gifts are capped")
for c in (20, 50, 100, 1e9):
    y = np.minimum(g, c); k = compare(s, r, y, .2); print(f"  cap {c:.0f}: {raised(s,y,.2):.0f} v {raised(r,y,.2):.0f}, {k['gain']:+.1f} [{k['lo']:+.1f}, {k['hi']:+.1f}]")
print(f"Givers reached in top 20%: ours {np.mean(g[ms]>0):.2%}, RFV {np.mean(g[mr]>0):.2%}, all {np.mean(g>0):.2%}")
print(f"Overlap of the two lists: {np.mean(ms[mr]):.0%}; share of all money missed by ours: {1-g[ms].sum()/g.sum():.0%}; share of givers missed: {1-(g[ms]>0).sum()/(g>0).sum():.0%}")
for name, bands in {"months_since_last": [(0,12),(12,18),(18,99)], "n_gifts": [(1,2),(2,5),(5,10),(10,999)], "avg_gift": [(0,8),(8,15),(15,25),(25,9999)]}.items():
    print(name, "| share of donors | contacted: ours, RFV | $ per 1,000 in band at 20% of band: ours, RFV")
    for lo, hi in bands:
        i = (d[name] >= lo) & (d[name] < hi); k = compare(s[i], r[i], g[i], .2)
        print(f"  {lo}-{hi}: {i.mean():.0%} | {ms[i].mean():.0%} {mr[i].mean():.0%} | {raised(s[i],g[i],.2):.0f} {raised(r[i],g[i],.2):.0f} ({k['gain']:+.1f} [{k['lo']:+.1f}, {k['hi']:+.1f}])")
print("Second goal, givers per 1,000 donors on file: chance-of-giving ranking v RFV v random")
z = BASELINES["random"](d); y = (g > 0).astype(float)
for q in (.05, .1, .2, .3, .5):
    a, b = compare(p, r, y, q), compare(p, z, y, q)
    print(f"  {q:.0%}: {raised(p,y,q):.1f} {raised(r,y,q):.1f} {raised(z,y,q):.1f} | v RFV {a['gain']:+.2f} [{a['lo']:+.2f}, {a['hi']:+.2f}] {'ACCEPT' if a['accept'] else 'no'}, v random {b['gain']:+.1f} [{b['lo']:+.1f}, {b['hi']:+.1f}] | money: {raised(p,g,q):.0f} v RFV {raised(r,g,q):.0f}")
for q in (.05, .1): print(f"  money ranking at {q:.0%}: giver rate {y[chosen(s,q)].mean():.2%}, average gift ${g[chosen(s,q)&(g>0)].mean():.0f}; everyone {y.mean():.2%}, ${g[g>0].mean():.0f}")
print("Fairer rivals for the giver goal, at 20%")
rk = lambda v: np.argsort(np.argsort(v, kind="stable"), kind="stable")
rec, fr, av = -d["months_since_last"], d["n_gifts"], d["avg_gift"]
for k, v in {"most recent": rec, "most frequent": fr, "smallest average": -av, "recency x frequency": rk(rec)+rk(fr), "recency x frequency x small gifts": rk(rec)+rk(fr)+rk(-av)}.items():
    c = compare(p, v, y, .2); print(f"  {k:34}{raised(v,y,.2):.1f} givers, ${raised(v,g,.2):.0f}; ours {c['gain']:+.2f} [{c['lo']:+.2f}, {c['hi']:+.2f}] {'ACCEPT' if c['accept'] else 'no'}")
