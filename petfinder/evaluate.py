"""Score a "whom do we contact" ranking on donors who were ALL contacted.

Because everyone in the held-out set was asked, the gifts of any chosen subset are known,
so a ranking can be scored without guessing what an unasked donor would have done.
It cannot score a different ask amount, message or animal: that needs a live test.
"""
import numpy as np


def _check(score, gift):
    score, gift = np.asarray(score, float), np.asarray(gift, float)
    if score.shape != gift.shape or score.ndim != 1 or not len(score):
        raise ValueError("score and gift must be equal-length, non-empty 1-D arrays")
    if not (np.isfinite(score).all() and np.isfinite(gift).all()):
        raise ValueError("score and gift must be finite")
    return score, gift


def chosen(score, share, seed=0):
    """Boolean mask of the top `share` of donors; ties are broken at random, never by row order."""
    score = np.asarray(score, float)
    if not 0 < share <= 1:
        raise ValueError("share must be in (0, 1]")
    k = max(1, int(round(share * len(score))))
    order = np.lexsort((np.random.default_rng(seed).random(len(score)), -score))
    mask = np.zeros(len(score), bool)
    mask[order[:k]] = True
    return mask


def raised(score, gift, share, cost=0.0, seed=0):
    """Money raised per 1,000 donors on file, net of contact cost, contacting only the top share."""
    score, gift = _check(score, gift)
    m = chosen(score, share, seed)
    return 1000 * float(((gift - cost) * m).sum()) / len(gift)


def compare(score, baseline, gift, share, cost=0.0, boots=1000, seed=0):
    """Paired bootstrap over donors of (score - baseline). Returns gain, 95% interval, accept flag."""
    score, gift = _check(score, gift)
    baseline, _ = _check(baseline, gift)
    d = (gift - cost) * (chosen(score, share, seed).astype(float) - chosen(baseline, share, seed))
    n, rng = len(d), np.random.default_rng(seed)
    nz = d[d != 0]  # donors both rankings treat alike add exactly zero, so only draw the others
    draws = [nz[rng.integers(0, len(nz), c)].sum() if c else 0.0 for c in rng.binomial(n, len(nz) / n, boots)]
    lo, hi = 1000 * np.percentile(draws, [2.5, 97.5]) / n
    return dict(gain=1000 * float(d.sum()) / n, lo=float(lo), hi=float(hi), accept=bool(lo > 0))
