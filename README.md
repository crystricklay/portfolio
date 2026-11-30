# Apiary portfolio

Personal portfolio of Vladyslav Nenchyn, presented as a 3D apiary. Frosted-glass hives represent work and education, and flowers show where skills connect.

Built with Next.js (static export), React Three Fiber, drei and GSAP. It is deployed to GitHub Pages at `https://<owner>.github.io/portfolio/`.

```bash
nvm use        # Node 24, from .nvmrc
npm ci && npm run dev
```

Open [http://localhost:3000/portfolio/](http://localhost:3000/portfolio/). The apiary needs WebGL 2. On unsupported devices the home page shows the full list inline, with an option to try 3D anyway. For local rendering diagnostics, use `?quality=medium`.

If npm reports `EACCES` under `~/.npm`, install using a writable temporary cache.

```bash
npm ci --cache "$(mktemp -d)" && npm run dev
```

Run `npx playwright install chromium` once before `npm run verify` to include the browser tests.

## Documentation

| | |
|---|---|
| [docs/SPEC.md](docs/SPEC.md) | Product specification. §12 lists deliberate deviations. |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the code is organised: content → model → scene. |
| [docs/adr/](docs/adr/README.md) | Architecture decisions and why they were made. |
| [docs/runbooks/](docs/README.md) | Releasing, adding content, visual review. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branches, commits, PR checklist. |
| [CLAUDE.md](CLAUDE.md) | Entry point for Claude Code. |

Content lives in `content/` ([how to add a hive](docs/runbooks/add-content.md)). Releases are cut by release-please and only tagged versions are deployed ([release runbook](docs/runbooks/release.md)).
