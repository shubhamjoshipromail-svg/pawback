"""Made-up donors, for tests and demo only. Never evidence that the product raises money."""
import numpy as np


def donors(n=20000, seed=0, signal=1.0):
    r = np.random.default_rng(seed)
    first = r.uniform(6, 120, n)
    last = r.uniform(0, 1, n) ** 1.5 * first
    k = 1 + r.poisson(first / 15)
    avg = r.lognormal(2.6, 0.6, n)
    d = dict(months_since_last=last, n_gifts=k, last_gift=avg * r.lognormal(0, .3, n), avg_gift=avg,
             max_gift=avg * r.uniform(1, 2.5, n), months_since_first=first)
    z = -3 + signal * (0.7 * np.log1p(k) - 0.6 * np.log1p(last) - 0.4 * np.log(avg / 13))
    gave = r.random(n) < 1 / (1 + np.exp(-z))
    return d, np.where(gave, avg * r.lognormal(0, .4, n), 0.0)
