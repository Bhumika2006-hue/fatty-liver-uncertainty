"""Split conformal prediction with contiguous sets for ordered classes.

A Python copy of the website's src/lib/conformal.ts. Both are checked against
tests/conformal-cases.json so they cannot drift apart. Classes are indices 0..K-1.
"""

import math

_TOLERANCE = 1e-9  # guards ceil() against floating-point noise


def growth_order(probs):
    """Top class first, then the likelier neighbour each time."""
    if any(not p >= 0 for p in probs) or abs(sum(probs) - 1) > 1e-6:
        raise ValueError("probabilities must sum to 1")
    top = probs.index(max(probs))
    order = [top]
    low = high = top
    while len(order) < len(probs):
        if high == len(probs) - 1 or (low > 0 and probs[low - 1] >= probs[high + 1]):
            low -= 1
            order.append(low)
        else:
            high += 1
            order.append(high)
    return order


def scores(probs):
    """Score of each class: probability of the interval at the moment the class joins it."""
    result = [0.0] * len(probs)
    total = 0.0
    for k in growth_order(probs):
        total += probs[k]
        result[k] = total
    return result


def threshold(calibration_scores, alpha):
    """The ceil((n+1)(1-alpha))-th smallest calibration score, or infinity if n is too small."""
    if not 0 < alpha < 1:
        raise ValueError("alpha must be between 0 and 1")
    rank = math.ceil((len(calibration_scores) + 1) * (1 - alpha) - _TOLERANCE)
    if rank > len(calibration_scores):
        return math.inf
    return sorted(calibration_scores)[rank - 1]


def prediction_set(probs, qhat):
    """Classes scoring at or below the threshold. The top class is always kept."""
    s = scores(probs)
    top = growth_order(probs)[0]
    return [k for k in range(len(probs)) if k == top or s[k] <= qhat]
