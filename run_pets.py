"""Can listing facts tell which pets are likely to wait over 100 days? PetFinder starter table, folds grouped by rescuer."""
import pathlib
import numpy as np, pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
t = pd.read_csv(next((pathlib.Path(__file__).resolve().parents[2] / "data/petfinder/starter").rglob("train.csv")))
y = (t.AdoptionSpeed == 4).to_numpy(int); print(t.shape, "waited over 100 days:", round(y.mean(), 3), "| rescuers", t.RescuerID.nunique(), "| largest", t.RescuerID.value_counts().head(3).tolist())
x = pd.DataFrame(dict(age=np.log1p(t.Age), age2=np.log1p(t.Age) ** 2, photos=np.log1p(t.PhotoAmt), fee=np.log1p(t.Fee), words=np.log1p(t.Description.fillna("").str.split().str.len()), quantity=np.log1p(t.Quantity),
    mixed=((t.Breed1 == 307) | (t.Breed2 > 0)).astype(int), type=t.Type, gender=t.Gender, size=t.MaturitySize, fur=t.FurLength, vacc=t.Vaccinated, worm=t.Dewormed, ster=t.Sterilized, health=t.Health))
cat = ["type", "gender", "size", "fur", "vacc", "worm", "ster", "health"]; num = [c for c in x if c not in cat]
models = {"linear": lambda: make_pipeline(make_column_transformer((StandardScaler(), num), (OneHotEncoder(handle_unknown="ignore"), cat)), LogisticRegression(C=.3, max_iter=1000)),
          "boosted": lambda: HistGradientBoostingClassifier(max_iter=120, learning_rate=.05, max_leaf_nodes=12, min_samples_leaf=60, random_state=0)}
S = {"older first": t.Age.to_numpy(float), "fewest photos": -t.PhotoAmt.to_numpy(float), **{k: np.zeros(len(y)) for k in models}}
for tr, te in StratifiedGroupKFold(5, shuffle=True, random_state=0).split(x, y, t.RescuerID):
    for k, m in models.items(): S[k][te] = m().fit(x.iloc[tr], y[tr]).predict_proba(x.iloc[te])[:, 1]
rows = t.groupby("RescuerID").indices; ids = list(rows.values()); rng = np.random.default_rng(0)
boot = [np.concatenate([ids[i] for i in rng.integers(0, len(ids), len(ids))]) for _ in range(200)]
top = lambda s: y[np.argsort(-s, kind="stable")[: len(y) // 5]].mean()
for k, s in S.items(): print(f"{k:14} AUC {roc_auc_score(y, s):.3f} | waited, within top fifth {top(s):.0%}")
for a, b in (("linear", "older first"), ("boosted", "linear")):
    d = [roc_auc_score(y[i], S[a][i]) - roc_auc_score(y[i], S[b][i]) for i in boot]; print(f"{a} - {b}: {np.mean(d):+.3f} [{np.percentile(d, 2.5):+.3f}, {np.percentile(d, 97.5):+.3f}]")
# What a shelter needs: order within its own animals
w = {k: [] for k in S}
for i in ids:
    if len(i) >= 5 and 0 < y[i].sum() < len(i):
        for k, s in S.items(): w[k].append(roc_auc_score(y[i], s[i]))
print("within one rescuer's own animals,", len(w["linear"]), "rescuers:", {k: round(float(np.mean(v)), 3) for k, v in w.items()})
for k in ("linear", "boosted"):
    d = np.array(w[k]) - np.array(w["older first"]); b = [d[rng.integers(0, len(d), len(d))].mean() for _ in range(2000)]; print(f"within rescuer, {k} - older first: {d.mean():+.3f} [{np.percentile(b, 2.5):+.3f}, {np.percentile(b, 97.5):+.3f}]")
band = pd.cut(t.Age, [-1, 3, 11, 35, 999], labels=["under 4 months", "4 to 11 months", "1 to 2 years", "3 years or more"])
print(pd.crosstab(band, t.Type.map({1: "dog", 2: "cat"}), values=y, aggfunc="mean").round(2)); print(pd.crosstab(band, t.Type.map({1: "dog", 2: "cat"})))
