# AI eBook Reader v0.1 | Web baseline
2026-12-05
- Source fork: DX04L/AI-eBook-Reader; upstream package version 0.12.26; actual fork base 37e39c7fee97915be61bbf7c5acb53022c271281 (main head at inspection, not asserted identical to release tag).
- Pilot branch: pilot/web-baseline. Preserve upstream AGPL and licenses; no product code changed.
- CI: .github/workflows/pilot-web-baseline.yml, commit a54bf16663cbe5b20e7735cca09deb5ee6f8e58f. Uses upstream pinned actions, Node 24, pnpm lockfile and PDF vendors, upstream Playwright unauthenticated suite; placeholder local service endpoints; no production credentials or deployments. Other external requests may still exist; inspect before using private books.
- [x] Source fork and push permission verified.
- [x] Existing Web E2E suite and build scripts identified and reused.
- [x] Isolated CI workflow committed.
- [x] Actions enabled and run started: https://github.com/DX04L/AI-eBook-Reader/actions/runs/47538513122.
- [x] First build: checkout, submodules, Node/pnpm setup, frozen dependencies, PDF vendors, Web build and Chromium install all succeeded for CI commit a54bf16663cbe5b20e7735cca09deb5ee6f8e58f (run 47538513122, job 145731259555).
- [x] Upstream Playwright: 65 passed, no failed tests, 2 workers, 2.7 min; job completed successfully. Evidence: run 47538513122, job 145731259555, CI commit a54bf16663cbe5b20e7735cca09deb5ee6f8e58f. Desktop Chromium unauthenticated baseline only.
- [ ] Add mobile viewport tests and multi-format acceptance fixtures for gaps in upstream coverage.
- [ ] Independently verify local-only import, library, EPUB/PDF and other formats, resume, annotations, font settings, navigation, and external traffic. No real books or accounts in CI.
- [ ] Establish preview deployment after security/architecture review (Next.js Web is not a plain static Pages site). No cloud billing or production deployment authorized.
- [ ] After baseline passes, change library/reader UI, NoFear page curl, QT annotation UI. Preserve existing engine and data models.
- [ ] Universal import with authorized DRM compatibility only; see Ideas Incubator.
Canonical requirements: https://github.com/DX04L/ideas-incubator/blob/main/apps/ai-ebook-reader/TODO.md
Actions: https://github.com/DX04L/AI-eBook-Reader/actions
Next: validate isolated Cloudflare package; no deployment before account authorization and guest-only privacy review.

## 2026-12-06 Cloudflare pilot preparation
- [x] Added isolated wrangler.pilot.toml and open-next.pilot.config.ts; no official domains, scheduled worker, R2/KV, voice or analytics binding. Placeholder .invalid service endpoints do not constitute a complete privacy audit.
- [x] Added package check workflow .github/workflows/pilot-cloudflare-check.yml at 8dadf8cf6218a2abc4cdba6588692f587c0fc60c. Disposable CI checkout copies isolated configuration over upstream config, builds and runs Wrangler dry-run only, without secrets or uploads.
- [ ] Cloudflare package check result; actual Worker deployment and guest network/privacy audit remain pending. No deployment account access has been established. Do not use real books or sign in yet.
