# v0.1 Web preview preparation
2026-12-05. The upstream Next.js web build passed in GitHub Actions; functional E2E still pending at preparation time. This is an optional local preview path, not a published site and not an executed/verified Windows installer.

## Local (no hosting)
Use a fresh development checkout of this public fork and the pilot branch. Node.js 24, Git and pnpm 11.1.1 are prerequisites. No Rust/Tauri required.
```powershell
git clone --branch pilot/web-baseline --recurse-submodules https://github.com/DX04L/AI-eBook-Reader.git
cd AI-eBook-Reader
pwsh -File ./pilot/start-local.ps1
```
The script follows the same upstream build commands as CI, uses process-only placeholder endpoints, binds the server to 127.0.0.1:3000, and restores the process environment. No account is required for local testing. No private books, login, sync, payment or AI service use until outbound network traffic and private storage are audited. A fresh checkout must not contain personal .env.local credentials. Some upstream code may still request external services; placeholder auth/telemetry endpoints are not a full egress firewall.

## Hosted preview (not deployed)
The inherited apps/readest-app/wrangler.toml is NOT safe to deploy as-is: it targets official readest.com domains, cron, KV/R2 bindings, voice service and analytics. Next.js web output is not a static Pages website.
- Prefer an independently named Cloudflare Worker/OpenNext deployment or isolated Node host, not existing LF/DX/SR/YA environments.
- Build a separate config with our own worker name, no official routes, no scheduled handler, no upstream R2/KV/service/analytics bindings. Audit OpenNext and optional cache requirements. Configure our own service endpoints or explicitly disable integrations for local pilot; never use upstream project credentials for user data.
- Verify guest reading and upload persistence, cross-origin isolation/worker resources and no unapproved outgoing requests. Use only public/synthetic fixtures in hosted tests.
- Check source-disclosure and attribution obligations for modified AGPL code. Keep upstream licenses and do not import private NoFear/QT sources into a public fork before authorization.
- CI must not deploy automatically. Actual deployment requires an authorized hosting environment and review of the preview config. Test on Android/iOS separately.
