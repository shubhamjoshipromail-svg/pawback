"""How many messages are needed to check the ranking in real use? Learning file only, out-of-fold scores.

Each made-up shelter is 200 real past donors. It writes to 10: some drawn at random, the rest from the top of the
ranking. Shelters are pooled exactly as web/results.js pools them.
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np
from sklearn.model_selection import KFold
from petfinder import kdd98
from petfinder.donors import ExpectedGift

d, g = kdd98.learning(); g = np.asarray(g, float); s = np.zeros(len(g))
for tr, te in KFold(5, shuffle=True, random_state=0).split(g):
    a, b = ({k: v[i] for k, v in d.items()} for i in (tr, te)); s[te] = ExpectedGift().fit(a, g[tr]).score(b)
rng = np.random.default_rng(0)

def shelters(S, nr, n=10, size=200):
    idx = rng.integers(0, len(g), (S, size))              # column order is random, so the first nr are the random group
    sc = s[idx].copy(); sc[:, :nr] = -np.inf
    top = np.argpartition(-sc, n - nr, axis=1)[:, :n - nr]
    y = g[idx]; return np.take_along_axis(y, top, 1), y[:, :nr]

def interval(p, r):
    """Every shelter has the same group sizes here, so the weights are equal."""
    diff = p.mean() - r.mean(); v = 0
    for x in (p, r): v += ((x - x.mean(1, keepdims=True)) ** 2).sum() / (x.size - len(x)) / x.size if x.shape[1] > 1 else np.nan
    return diff, 1.96 * v ** .5

for nr in (2, 5):
    P, R = shelters(40000, nr); truth = P.mean() - R.mean()
    print(f"random {nr} of 10: picks {P.mean():.2f}, random {R.mean():.2f} per message, sd {P.std():.1f}/{R.std():.1f}")
    for S in (30, 100, 250, 500, 1000):
        out = np.array([interval(*shelters(S, nr)) for _ in range(400)])
        print(f"  {S:5} shelters = {S*10:6} messages: shown better {np.mean(out[:,0] > out[:,1]):.0%}, interval covers truth {np.mean(abs(out[:,0]-truth) < out[:,1]):.0%}")
