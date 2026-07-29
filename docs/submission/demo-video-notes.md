# Demo Video Recording Notes

**Goal**: Record a <3:00 video demonstrating the Verdict pipeline against the production deployment, focusing on the Codex retry loop.

## Setup Requirements

1. **Environment**: You MUST record against the live production URL (e.g., `https://verdict-demo.vercel.app/judge`), NOT `localhost:3000`.
2. **Browser**:
   - Use a clean browser profile or Incognito mode.
   - Maximize the browser window to 1080p (1920x1080) for clear text rendering.
   - Ensure the URL bar is visible to prove it is the production deployment.
3. **Data**:
   - Use the pre-seeded Judge Mode environment.
   - Pre-select a PR that successfully went through the retry loop so you don't have to hunt for one during the recording.

## Recording & Editing Checklist

- [ ] **Timing Check**: Keep an actual stopwatch running during recording. The final edited MP4 MUST be strictly under 3 minutes (02:59). The submission platform often auto-rejects >3:00 videos.
- [ ] **Audio**: Use a high-quality external microphone. Record audio in a quiet room.
- [ ] **Pacing**: Speak at a natural pace. If you are rushing to fit the 3:00 limit, edit the script words down; do not speed up your voice in post-production.
- [ ] **No Dead Air**: Use jump cuts to skip loading spinners or page transitions if they take more than a second, but do not cut during the Codex retry loop explanation (the visual continuity there is critical).
- [ ] **Intro/Outro**: Do not add long animated intro/outro cards. They eat into your 3-minute limit. Start speaking immediately on frame 1.

## Fallback Plan

If the production environment experiences issues during recording:

1. Do not submit a local dev recording unless it is 30 minutes before the deadline and production is completely down.
2. If forced to record locally, clearly state the production URL in the video description and explain the fallback in your submission notes.
