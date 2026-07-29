# Verdict Demo Video Script (3:00 Limit)

**Total Target Time: 3:00**  
_(Note for recording: Read aloud at a natural pace. Rehearse with a stopwatch to ensure you do not exceed 3 minutes. Walk through the UI live alongside this script before hitting record.)_

---

### 0:00 – 0:20 | The Problem (20s)

_(Visual: Verdict landing page, quickly logging into the Dashboard)_
**Speaker:** "AI agents are writing more code than ever. But when an agent opens a Pull Request, how do you know it actually works? You can't just read the diff—plausible-looking code often breaks at runtime. Unverified AI claims destroy trust. That's why we built Verdict: an evaluation engine that verifies agent PRs by _actually running the code_ in a secure sandbox, not by guessing."

### 0:20 – 0:50 | Failing Verification (30s)

_(Visual: Click into a repository, select a recent PR that failed its initial run. Show the Evidence tab with failed tests highlighted.)_
**Speaker:** "Here’s a real AI-generated PR trying to add a new feature. Verdict’s read-only LLM agents parsed the PR and extracted its core claims. Then, our orchestration worker spun up a network-isolated Docker sandbox to execute the test suite against this code. As you can see here in the Evidence panel, the agent's code failed. Instead of merging a broken PR, Verdict caught the hallucination with hard, runtime evidence."

### 0:50 – 1:40 | Centerpiece: The Codex Retry Loop (50s)

_(Visual: Switch to the 'Retries' tab. Show the Codex failure analysis, the generated fix diff, and the subsequent successful re-run.)_
**Speaker:** "But catching the error isn't enough. We designed Verdict with a multi-step, self-correcting review loop powered by Codex. When the sandbox tests failed, Verdict didn't just give up. It fed the sandbox error logs and the test output directly back into Codex. Codex analyzed its own failure, planned a fix, and generated this new diff you see on screen. Verdict’s worker then autonomously applied this patch and ran the verification pipeline a second time. This time? All tests passed. This is what true agentic workflow looks like—planning, execution, and autonomous review loops working together to fix broken code before a human ever has to look at it."

### 1:40 – 2:10 | Trust Score & Timeline (30s)

_(Visual: Navigate to the Trust Score tab, then the Timeline tab.)_
**Speaker:** "With the retry loop complete, Verdict generates a final Trust Score. This score isn't a black box—it’s fully explainable, based entirely on the evidence gathered from the sandbox: test pass rates, static analysis, and code coverage. You can also view the exact Timeline of events, showing how the PR moved from initial webhook, through the failed analysis, into the Codex repair loop, and finally to a successful state."

### 2:10 – 2:40 | Breadth & Polish (30s)

_(Visual: Quickly click through Telemetry/Analytics, the Search bar, and the Settings page.)_
**Speaker:** "We've built a complete, production-ready platform around this engine. Our Telemetry dashboard tracks pipeline costs and the effectiveness of Codex retries across your entire organization. Global search makes finding specific runs instantaneous, and you have full control over repository connections and notification preferences right in the settings."

### 2:40 – 3:00 | Close (20s)

_(Visual: Return to the landing page highlighting the Live Demo and Judge Mode links.)_
**Speaker:** "Verdict is live right now. You can log into our zero-OAuth 'Judge Mode' to explore this exact seeded data for yourself, completely read-only. Verdict: verifying AI code with hard evidence, not hallucinations. Thank you."
