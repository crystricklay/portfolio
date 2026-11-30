# Apiary portfolio

Personal portfolio of Vladyslav Nenchyn, presented as a 3D apiary. Frosted-glass hives represent work and education, and flowers show where skills connect.

Built with Next.js (static export), React Three Fiber, drei and GSAP. It is deployed to GitHub Pages at `https://<owner>.github.io/portfolio/`.

```bash
npm ci && npm run dev
```

Open [http://localhost:3000/portfolio/](http://localhost:3000/portfolio/). The apiary needs WebGL 2. The list opens automatically on unsupported devices. For local rendering diagnostics, use `?quality=medium`.

If npm reports `EACCES` under `~/.npm`, install using a writable temporary cache.

```bash
npm ci --cache "$(mktemp -d)" && npm run dev
```

Run `npx playwright install chromium` once before `npm run verify` to include the browser tests.

Content lives in `content/`. The specification is in [`docs/SPEC.md`](docs/SPEC.md).
