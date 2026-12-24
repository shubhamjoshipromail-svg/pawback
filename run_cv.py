"""5-fold comparison on the learning file only; writes the chosen model name. Held-out file is not touched."""
import sys, pathlib
HERE = pathlib.Path(__file__).parent; sys.path.insert(0, str(HERE))
import numpy as np
from sklearn.model_selection import KFold
from petfinder import kdd98
from petfinder.donors import BASELINES, BoostedGift, ExpectedGift
from petfinder.evaluate import raised, compare

SHARES = (.1, .2, .3, .5)
d, g = kdd98.learning()
S = {k: f(d) for k, f in BASELINES.items()}
M = {"linear": ExpectedGift, "boosted": BoostedGift}
S.update({k: np.zeros(len(g)) for k in M})
for tr, te in KFold(5, shuffle=True, random_state=0).split(g):
    a, b = ({k: v[i] for k, v in d.items()} for i in (tr, te))
    for k in M: S[k][te] = M[k]().fit(a, g[tr]).score(b)
print("months_since_first max", d["months_since_first"].max())
for k, s in S.items(): print(f"{k:30}" + "".join(f"{raised(s, g, q):8.0f}" for q in SHARES))
for q in SHARES: print(f"boosted - linear @{q:.0%}", {k: v if k == "accept" else round(v, 1) for k, v in compare(S["boosted"], S["linear"], g, q).items()})
pick = "boosted" if compare(S["boosted"], S["linear"], g, .2)["accept"] else "linear"
(HERE / "chosen_model.txt").write_text(pick); print("CHOSEN:", pick)
