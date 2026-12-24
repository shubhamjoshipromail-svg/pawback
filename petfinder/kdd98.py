"""KDD Cup 1998 donors -> the six portable gift-history fields, as known before the June 1997 mailing."""
from pathlib import Path
import numpy as np, pandas as pd

DIR = Path(__file__).resolve().parents[3] / "data/petfinder/kdd98"
MAILED = 97 * 12 + 6
COLS = ["CONTROLN", "LASTDATE", "FISTDATE", "NGIFTALL", "LASTGIFT", "AVGGIFT", "MAXRAMNT"]


def months(yymm):
    v = pd.to_numeric(yymm, errors="coerce")
    v = v.where(v > 0)  # 0 means "not recorded"
    return (v // 100) * 12 + v % 100


def fields(t):
    last = MAILED - months(t.LASTDATE)
    first = (MAILED - months(t.FISTDATE)).fillna(last)
    first = np.maximum(first, last)  # a few first-gift dates are missing or later than the last gift
    return dict(months_since_last=last.to_numpy(float), n_gifts=t.NGIFTALL.to_numpy(float),
                last_gift=t.LASTGIFT.to_numpy(float), avg_gift=t.AVGGIFT.to_numpy(float),
                max_gift=t.MAXRAMNT.to_numpy(float), months_since_first=first.to_numpy(float))


def learning():
    t = pd.read_csv(DIR / "cup98lrn.zip", usecols=COLS + ["TARGET_D"])
    return fields(t), t.TARGET_D.to_numpy(float)


def held_out():
    """Final check only: do not use for choosing models."""
    t = pd.read_csv(DIR / "cup98val.zip", usecols=COLS).merge(
        pd.read_csv(DIR / "valtargt.txt"), on="CONTROLN", validate="one_to_one")
    return fields(t), t.TARGET_D.to_numpy(float)
