"""Builds pawback.ipynb from the project's own source files, so the notebook cannot drift from the tested code."""
import re, sys, hashlib, pathlib
import nbformat as nbf
HERE = pathlib.Path(__file__).parent; ROOT = HERE.parent
md, code = nbf.v4.new_markdown_cell, nbf.v4.new_code_cell
def source(name):
    s = (ROOT / "petfinder" / name).read_text()
    s = re.sub(r"^from petfinder.*\n", "", s, flags=re.M)
    return re.sub(r'^DIR = .*\n', "", re.sub(r"^from pathlib import Path\n", "", s, flags=re.M), flags=re.M).strip()
def pets():
    s = (ROOT / "run_pets.py").read_text().split('"""', 2)[2].strip(); line = next(l for l in s.splitlines() if l.startswith("t = pd.read_csv"))
    return s.replace(line, 'roots = [pathlib.Path(p) for p in (os.environ.get("STARTER_DIR"), "/kaggle/input") if p]\nt = pd.read_csv(next(p for r in roots for p in r.rglob("train.csv") if "adoption" in str(p)))').replace("import pathlib\n", "")
DATA = ROOT.parents[1] / "data/petfinder/kdd98"
sha = {f: hashlib.sha256((DATA / f).read_bytes()).hexdigest() for f in ("cup98lrn.zip", "cup98val.zip", "valtargt.txt")}

cells = [
md("""# PawBack: which past donors should a shelter write to first?

Shelters have lists of people who gave before, and little time. This notebook builds and tests the ranking inside PawBack, a page where a shelter drops in its gift list and gets a short list of people to write to, with a draft message for each.

**What we found, on 96,367 real past donors kept aside until the end**
- Writing to the top fifth of our ranking raised $238 per 1,000 donors on file. A simple ranking by how recently, how often and how much people gave raised $223. The gain is about 7%, likely between 1% and 12%.
- The gain comes from larger gifts, not from more people giving.
- Writing to everyone still raises the most. The ranking helps only when there is time for some.

**The data is not from PetFinder.** It is the KDD Cup 1998 file: past donors to a US charity who were all sent a letter in June 1997, and what each gave. We chose it because everyone was asked, so we know what any chosen group would have given. It cannot tell us how Malaysian donors answer a WhatsApp message. The last section shows how PetFinder could find out."""),
md("## 1. Get the data\nThree public files from the UCI KDD Archive (listed CC BY 4.0, doi 10.24432/C5401H), about 74 MB. Attach them as a dataset, or switch the notebook's internet on. Each file is checked against a known fingerprint. The download can take about ten minutes on Kaggle; everything after it takes about one."),
code(f'''import hashlib, os, pathlib, urllib.request
import numpy as np, pandas as pd
SHA = {sha!r}
URL = "https://kdd.ics.uci.edu/databases/kddcup98/epsilon_mirror/"
places = [pathlib.Path(p) for p in (os.environ.get("KDD98_DIR"), "kdd98") if p]
places += sorted({{p.parent for p in pathlib.Path("/kaggle/input").rglob("valtargt.txt")}}) if pathlib.Path("/kaggle/input").exists() else []
DIR = next((p for p in places if all((p / f).exists() for f in SHA)), None)
if DIR is None:
    DIR = pathlib.Path("kdd98"); DIR.mkdir(exist_ok=True)
    for f in SHA: urllib.request.urlretrieve(URL + f, DIR / f)
for f, want in SHA.items():
    assert hashlib.sha256((DIR / f).read_bytes()).hexdigest() == want, f"{{f}} is not the expected file"
print("Data ready")'''),
md("## 2. Six facts any shelter already has\nThe original file has 481 columns. We use only what a plain list of name, date and amount can supply, because that is all most shelters have. Nothing after the June 1997 mailing is used."),
code(source("kdd98.py")),
code('''d, g = learning()
print(f"{len(g):,} donors, {np.mean(g > 0):.1%} gave, average gift ${g[g > 0].mean():.2f}, largest ${g.max():.0f}")
pd.DataFrame(d).describe().loc[["min", "50%", "max"]].round(1)'''),
md("## 3. How a ranking is scored\nMoney raised per 1,000 donors on file when only the top share is written to. A new ranking is accepted only if the 95% interval of its gain is above zero."),
code(source("evaluate.py")),
md("## 4. The rankings\nFive simple ones, and two that estimate *chance of giving × likely amount*: one linear, one with boosted trees."),
code(source("donors.py")),
md("## 5. Choose a model without touching the held-out donors\nEvery score below comes from a model that never saw that donor (5-fold)."),
code('''from sklearn.model_selection import KFold
SHARES, RFV = (.1, .2, .3, .5), "recency x frequency x value"
S, M = {k: f(d) for k, f in BASELINES.items()}, {"linear": ExpectedGift, "boosted": BoostedGift}
S.update({k: np.zeros(len(g)) for k in M})
for tr, te in KFold(5, shuffle=True, random_state=0).split(g):
    a, b = ({k: v[i] for k, v in d.items()} for i in (tr, te))
    for k in M: S[k][te] = M[k]().fit(a, g[tr]).score(b)
display(pd.DataFrame({k: [raised(s, g, q) for q in SHARES] for k, s in S.items()}, index=[f"top {q:.0%}" for q in SHARES]).T.round(0).astype(int))
r = compare(S["boosted"], S["linear"], g, .2)
print(f"Boosted trees minus linear at 20%: {r['gain']:+.1f} [{r['lo']:+.1f}, {r['hi']:+.1f}]")
pick = "boosted" if r["accept"] else "linear"; print("Chosen:", pick)'''),
md("The trees look a little better, but the interval includes zero. We keep the linear model: a few numbers, small enough to run inside a web page and simple enough to explain."),
md("## 6. One final check on held-out donors\nThe main test was fixed beforehand: top 20%, against recency × frequency × value. As a check that the data is read correctly, contacting everyone should net the published $10,560 after $0.68 postage each."),
code('''dh, gh = held_out(); model = M[pick]().fit(d, g); sh = model.score(dh)
print(f"{len(gh):,} donors. Contact everyone, net: ${(gh - .68).sum():,.0f} (published: $10,560)")
H = {**{k: f(dh) for k, f in BASELINES.items()}, "PawBack": sh}
display(pd.DataFrame({k: [raised(s, gh, q) for q in SHARES] for k, s in H.items()}, index=[f"top {q:.0%}" for q in SHARES]).T.round(0).astype(int))
for b in (RFV, "biggest average"):
    for q in SHARES:
        r = compare(sh, H[b], gh, q); print(f"PawBack minus {b}, top {q:.0%}: {r['gain']:+.1f} [{r['lo']:+.1f}, {r['hi']:+.1f}]", "accepted" if r["accept"] else "not clear")'''),
code('''import matplotlib.pyplot as plt
x = np.linspace(.05, 1, 39); fig, ax = plt.subplots(figsize=(8, 4.8))
for k, c in (("PawBack", "#0b5d56"), (RFV, "#a65a1f"), ("random", "#7a8785")):
    ax.plot(x, [raised(H[k], gh, q) for q in x], color=c, lw=2.2, label=k)
ax.legend(frameon=False, loc="upper left")
ax.set(xlabel="Share of past donors written to", ylabel="$ raised per 1,000 donors on file", title="Held-out donors: the order matters when you cannot write to everyone", ylim=0, xlim=(0, 1))
ax.xaxis.set_major_formatter(plt.matplotlib.ticker.PercentFormatter(1)); ax.spines[["top", "right"]].set_visible(False); plt.tight_layout(); plt.show()'''),
md("## 7. Where it goes wrong\nBack on the learning donors, so the held-out set is not used to look for ideas."),
code('''s, r0 = S["linear"], S[RFV]; ms, mr = chosen(s, .2), chosen(r0, .2)
print("Gave, within each top 20%:", f"PawBack {np.mean(g[ms] > 0):.2%}, simple ranking {np.mean(g[mr] > 0):.2%}, everyone {np.mean(g > 0):.2%}")
rows = []
for cap in (20, 50, 100, None):
    y = np.minimum(g, cap or g.max()); c = compare(s, r0, y, .2)
    rows.append(["none" if cap is None else f"${cap}", raised(s, y, .2), raised(r0, y, .2), f"{c['gain']:+.1f} [{c['lo']:+.1f}, {c['hi']:+.1f}]"])
display(pd.DataFrame(rows, columns=["Gifts capped at", "PawBack", "Simple ranking", "Difference"]).round(0))
rows = []
for lo, hi in ((0, 8), (8, 15), (15, 25), (25, np.inf)):
    i = (d["avg_gift"] >= lo) & (d["avg_gift"] < hi); rows.append([f"${lo} to ${hi:.0f}" if hi < 1e9 else f"${lo} or more", f"{i.mean():.0%}", f"{ms[i].mean():.0%}", f"{mr[i].mean():.0%}"])
display(pd.DataFrame(rows, columns=["Donor's average gift", "Share of donors", "Picked by PawBack", "Picked by simple ranking"]))'''),
md("""**What this means**
- PawBack finds larger gifts, not more givers. Fewer of its picks gave than the simple ranking's.
- If large gifts are rare in a shelter's list, the advantage may vanish: with gifts capped at $20 the simple ranking wins.
- People who usually give small amounts are almost never picked. The app therefore also lists everyone who gave recently, to be thanked without being asked for money.
- Everyone here last gave 4 to 27 months earlier. The app marks anyone outside that range as a rough guess."""),
md("""## 8. How PetFinder can test this for real
The app can choose 1 in 5 people on each list at random, unmarked, and later compare what the two groups gave. Shelters share only counts and totals. How many messages does that take? Below, made-up shelters of 200 real donors each write to 10 people, and results are combined within shelters."""),
code('''rng = np.random.default_rng(0)
def shelters(S_, nr=2, n=10, size=200):
    idx = rng.integers(0, len(g), (S_, size)); sc = s[idx].copy(); sc[:, :nr] = -np.inf
    top = np.argpartition(-sc, n - nr, axis=1)[:, :n - nr]; y = g[idx]
    return np.take_along_axis(y, top, 1), y[:, :nr]
def interval(*groups):
    v = sum(((x - x.mean(1, keepdims=True)) ** 2).sum() / (x.size - len(x)) / x.size for x in groups)
    return groups[0].mean() - groups[1].mean(), 1.96 * v ** .5
rows = []
for k in (30, 100, 250):
    out = np.array([interval(*shelters(k)) for _ in range(400)]); rows.append([f"{k * 10:,}", k, f"{np.mean(out[:, 0] > out[:, 1]):.0%}"])
display(pd.DataFrame(rows, columns=["Messages", "Shelters, one week each", "Chance of showing a gain over random"]))'''),
md("""One shelter cannot answer the question alone; about 250 shelters could in a week, if donors behave like these. This compares with random choice, which is easier to beat than the simple ranking."""),
md("""## 9. Which animal should the message be about?
A popular idea is to predict which pets will wait over 100 days. We tried it on PetFinder's starter table, keeping every rescuer's animals in one fold, and comparing with a rule anyone can use: the oldest animal first."""),
code(pets()),
md("""Across all pets the models beat the rule. But a rescuer chooses among **their own** animals, and there neither model is clearly better than "oldest first": both intervals include zero. So PawBack leaves the choice to the rescuer and adds no model. Waiting longest is also not the same as needing money most, which this table does not record.

## 10. Limits
- US post in 1997 is not WhatsApp in Malaysia. The page says so.
- Everyone was asked, but not everyone who gave did so because of the letter.
- We cannot test the amount asked, the wording or the animal with this data.
- Amounts are rescaled to each list's typical gift before ranking. That is an assumption.

**Data:** Parsa, I. and Howes, K. (1998). KDD Cup 1998 Data. UCI KDD Archive. doi 10.24432/C5401H. AI tools helped write the code and text."""),
]
nb = nbf.v4.new_notebook(cells=cells, metadata={"kernelspec": {"name": "python3", "display_name": "Python 3", "language": "python"}, "language_info": {"name": "python"}})
if "--run" in sys.argv:
    from nbclient import NotebookClient
    NotebookClient(nb, timeout=600, kernel_name="python3", resources={"metadata": {"path": str(HERE)}}).execute()
nbf.write(nb, HERE / "pawback.ipynb")
