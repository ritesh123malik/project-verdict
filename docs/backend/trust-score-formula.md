# Trust Score Formula

The **Trust Score** is the single aggregated metric representing how rigorously verified a pull request is. It provides a numerical 0-100 score that judges and reviewers can read at a glance.

This document serves as the single source of truth for the formula so that its logic remains deterministic, auditable, and easily explainable in 30 seconds.

## Base Values and Weights

Every extracted claim contributes a base value to the maximum possible score.

- **Maximum Base Points per Claim**: `1.0`

When a claim is evaluated, its verdict assigns it a specific weight:

- **`confirmed`**: `1.0` (Full points)
- **`unverified`**: `0.5` (Partial points — the claim isn't strictly false, but lacks sufficient evidence to trust)
- **`contradicted`**: `0.0` (Zero points)

## Retry Penalties

Verdict embraces the philosophy that a claim requiring multiple fixes to eventually become true is inherently less trustworthy than a claim that was fully correct on the first attempt.

- **Penalty per Retry Round**: `0.2` points deduction

_Example_: If a claim initially contradicts the evidence, goes through 1 retry round to fix the code, and is subsequently evaluated as `confirmed`, its final value is `1.0 - 0.2 = 0.8`.

_Note_: The penalty reduces the _achieved_ value, but a claim's score will never drop below `0.0`.

## Special Cases

### Retry Exhaustion

If a claim exhausts its maximum allowed retries (e.g., 3 rounds) and remains unconfirmed, its pipeline status is marked `retry_exhausted`. It is treated identically to a `contradicted` claim.

- **`retry_exhausted`**: `0.0` points

### Zero Claims

If a pull request contains zero verifiable claims (e.g., a trivial version bump or typo fix), the trust score cannot mathematically be calculated without dividing by zero.
In this scenario, the Trust Score is explicitly marked with:

- **Score**: `-1`
- **Status**: `no_claims_to_verify`

## Final Calculation

The total Trust Score is mathematically calculated as:

```text
Trust Score = (Sum of Achieved Points / Number of Claims) * 100
```

_(The final result is rounded to the nearest integer)_

### Manual Calculation Example

A PR has 3 claims:

1. **Claim 1**: Confirmed on first try (`1.0`)
2. **Claim 2**: Confirmed after 1 retry (`1.0 - 0.2 = 0.8`)
3. **Claim 3**: Unverified on first try (`0.5`)

**Total Achieved Points**: `1.0 + 0.8 + 0.5 = 2.3`
**Max Possible Points**: `3.0`
**Score**: `(2.3 / 3.0) * 100 = 76.66%` -> **`77`**
