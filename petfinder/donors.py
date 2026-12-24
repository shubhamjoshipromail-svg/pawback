"""Donor ranking from gift history alone: fields any shelter's own records can supply."""
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

FIELDS = ["months_since_last", "n_gifts", "last_gift", "avg_gift", "max_gift", "months_since_first"]


def matrix(d):
    x = np.column_stack([np.asarray(d[f], float) for f in FIELDS])
    if not np.isfinite(x).all() or (x < 0).any():
        raise ValueError("donor fields must be finite and non-negative")
    lx = np.log1p(x)
    rate = np.log1p(x[:, 1] / np.maximum(x[:, 5], 1) * 12)
    return np.column_stack([lx, rate, lx[:, 0] * lx[:, 1]])


BASELINES = {
    "random": lambda d: np.random.default_rng(0).random(len(d["n_gifts"])),
    "most recent": lambda d: -np.asarray(d["months_since_last"], float),
    "most frequent": lambda d: np.asarray(d["n_gifts"], float),
    "biggest average": lambda d: np.asarray(d["avg_gift"], float),
    "recency x frequency x value": lambda d: sum(
        np.argsort(np.argsort(v, kind="stable"), kind="stable") for v in
        (-np.asarray(d["months_since_last"], float), np.asarray(d["n_gifts"], float), np.asarray(d["avg_gift"], float))),
}


class ExpectedGift:
    """P(gives) x E(amount | gives). Two linear models, so it exports to a few numbers of JSON."""

    def fit(self, d, gift):
        x, gift = matrix(d), np.asarray(gift, float)
        gave = gift > 0
        self.p = make_pipeline(StandardScaler(), LogisticRegression(C=1.0, max_iter=500)).fit(x, gave)
        self.a = make_pipeline(StandardScaler(), Ridge(1.0)).fit(x[gave], np.log(gift[gave]))
        res = np.log(gift[gave]) - self.a.predict(x[gave])
        self.smear = float(np.exp(res).mean())  # log-scale prediction -> mean amount
        return self

    def prob(self, d):
        return self.p.predict_proba(matrix(d))[:, 1]

    def score(self, d):
        return self.prob(d) * np.exp(self.a.predict(matrix(d))) * self.smear


class BoostedGift:
    """Same two parts with small boosted trees instead of linear models."""

    def fit(self, d, gift):
        x, gift = matrix(d), np.asarray(gift, float)
        gave = gift > 0
        kw = dict(max_iter=80, learning_rate=.05, max_leaf_nodes=8, early_stopping=False, random_state=0)
        self.p = HistGradientBoostingClassifier(min_samples_leaf=300, **kw).fit(x, gave)
        self.a = HistGradientBoostingRegressor(min_samples_leaf=50, **kw).fit(x[gave], np.log(gift[gave]))
        self.smear = float(np.exp(np.log(gift[gave]) - self.a.predict(x[gave])).mean())
        return self

    def prob(self, d):
        return self.p.predict_proba(matrix(d))[:, 1]

    def score(self, d):
        return self.prob(d) * np.exp(self.a.predict(matrix(d))) * self.smear
