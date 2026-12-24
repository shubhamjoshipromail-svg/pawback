"""Write the chosen linear model to web/model.js, and made-up donors with Python scores for the parity test."""
import sys, pathlib, json
HERE = pathlib.Path(__file__).parent; sys.path.insert(0, str(HERE))
import numpy as np
from petfinder import kdd98, synth
from petfinder.donors import FIELDS, ExpectedGift
assert (HERE / "chosen_model.txt").read_text() == "linear"
d, g = kdd98.learning(); m = ExpectedGift().fit(d, g)
part = lambda pipe: dict(mean=pipe[0].mean_.tolist(), scale=pipe[0].scale_.tolist(),
                         coef=np.ravel(pipe[1].coef_).tolist(), intercept=float(np.ravel(pipe[1].intercept_)[0]))
out = dict(fields=FIELDS, prob=part(m.p), amount=part(m.a), smear=m.smear, medianAvgGift=float(np.median(d["avg_gift"])),
           testedMonths=[float(d["months_since_last"].min()), float(d["months_since_last"].max())],
           source="Fitted on KDD Cup 1998 (UCI, CC BY 4.0, doi 10.24432/C5401H)")
(HERE / "web/model.js").write_text("(typeof globalThis!=='undefined'?globalThis:window).DONOR_MODEL=" + json.dumps(out) + ";\n")
s, _ = synth.donors(200, seed=9)
rows = [{f: float(s[f][i]) for f in FIELDS} for i in range(200)]
(HERE / "webtests/parity.json").write_text(json.dumps(dict(rows=rows, prob=m.prob(s).tolist(), score=m.score(s).tolist())))
print("exported", len(json.dumps(out)), "bytes")
