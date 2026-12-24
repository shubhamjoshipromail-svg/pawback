"""One final check of the already-chosen model. Primary test: top 20% v. recency x frequency x value."""
import sys, pathlib
HERE = pathlib.Path(__file__).parent; sys.path.insert(0, str(HERE))
from petfinder import kdd98
from petfinder.donors import BASELINES, BoostedGift, ExpectedGift
from petfinder.evaluate import raised, compare
pick = (HERE / "chosen_model.txt").read_text()
m = {"linear": ExpectedGift, "boosted": BoostedGift}[pick]().fit(*kdd98.learning())
d, g = kdd98.held_out(); s = m.score(d)
print("donors", len(g), "| contact everyone, net of $0.68 each:", round((g - .68).sum(), 2), "(published 10,560)")
print("net of $0.68, contacting only where expected gift > $0.68:", round((g - .68)[s > .68].sum(), 2), "(1998 winner 14,712)")
S = {**{k: f(d) for k, f in BASELINES.items()}, pick: s}
for k, v in S.items(): print(f"{k:30}" + "".join(f"{raised(v, g, q):8.0f}" for q in (.1, .2, .3, .5)))
for b in ("recency x frequency x value", "biggest average"):
    for q in (.1, .2, .3, .5):
        r = compare(s, S[b], g, q); print(f"{pick} - {b} @{q:.0%}: {r['gain']:+.1f} [{r['lo']:+.1f}, {r['hi']:+.1f}] {'ACCEPT' if r['accept'] else 'no'}")
