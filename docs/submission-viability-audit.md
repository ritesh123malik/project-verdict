# Hackathon Submission Pass/Fail Viability Gate Audit

**Status as of code prep:** viability is **PENDING your deploy + seed + Incognito verification**. Do not mark PASS until Part C of `HACKATHON_FIX_GUIDE.md` is completed.

---

## 1. Hackathon Viability Criteria

| Viability Criteria             | Requirement                                    | Status                 | Notes                                                                                                                           |
| ------------------------------ | ---------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **1. Public Live Deployment**  | Opens with **no credential wall**              | 🟡 **YOU MUST VERIFY** | Canonical URL: `https://verdict-demo.vercel.app` (claim domain on Vercel). Do not use `project-verdict.vercel.app` (wrong app). |
| **2. Zero Auth Gate for Demo** | Judges inspect without logging in              | 🟢 **CODE READY**      | `/judge` sets read-only cookie; landing CTA → Judge Mode                                                                        |
| **3. Core Demo Flow**          | Trust scores + claims/evidence/retries visible | 🟢 **CODE READY**      | Requires `npm run seed:judge` on production DB                                                                                  |
| **4. Repository Code Parity**  | Deployed app matches public repo               | 🟡 **YOU MUST VERIFY** | Push public GitHub + Vercel Git sync                                                                                            |
| **5. Sandbox / Worker**        | Live Docker execution                          | ⚪ **OPTIONAL**        | Not required if Judge Mode seed is rich and honest                                                                              |

---

## 2. Zero-Credential Path for Judges

1. Landing `/` → **Enter Judge Mode**
2. Or direct `/judge` → `/dashboard`
3. Deep-dives:
   - `/repositories/verdict-demo%2Ftypescript-api/pr/1`
   - `/repositories/verdict-demo%2Fpython-service/pr/2`
   - `/repositories/verdict-demo%2Fgo-backend/pr/3`

---

## 3. Verification Command (local)

```bash
npm run seed:judge
npm run build
```
