# AI eBook Reader v0.1 | Web baseline
2026-12-05
- Source fork: DX04L/AI-eBook-Reader; upstream package version 0.12.26; actual fork base 37e39c7fee97915be61bbf7c5acb53022c271281 (main head at inspection, not asserted identical to release tag).
- Pilot branch: pilot/web-baseline. Preserve upstream AGPL and licenses; no product code changed.
- CI: .github/workflows/pilot-web-baseline.yml, commit a54bf16663cbe5b20e7735cca09deb5ee6f8e58f. Uses upstream pinned actions, Node 24, pnpm lockfile and PDF vendors, upstream Playwright unauthenticated suite; placeholder local service endpoints; no production credentials or deployments. Other external requests may still exist; inspect before using private books.
- [x] Source fork and push permission verified.
- [x] Existing Web E2E suite and build scripts identified and reused.
- [x] Isolated CI workflow committed.
- [ ] Confirm Actions enabled and execution result (push run query initially returned none; fork Actions can be disabled).
- [ ] Verify build, upstream tests and logs against exact commit; no passing result yet.
- [ ] Add mobile viewport tests and multi-format acceptance fixtures for gaps in upstream coverage.
- [ ] Independently verify local-only import, library, EPUB/PDF and other formats, resume, annotations, font settings, navigation, and external traffic. No real books or accounts in CI.
- [ ] Establish preview deployment after security/architecture review (Next.js Web is not a plain static Pages site). No cloud billing or production deployment authorized.
- [ ] After baseline passes, change library/reader UI, NoFear page curl, QT annotation UI. Preserve existing engine and data models.
- [ ] Universal import with authorized DRM compatibility only; see Ideas Incubator.
Canonical requirements: https://github.com/DX04L/ideas-incubator/blob/main/apps/ai-ebook-reader/TODO.md
Actions: https://github.com/DX04L/AI-eBook-Reader/actions
Next: enable Actions if disabled, then run/retrigger isolated workflow, inspect results before UI changes.
