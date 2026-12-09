# Hello World — Railway

Shared SQLite counter; Bun 1.3.11. No dependencies or accounts in the app.

```sh
bun run dev                 # http://localhost:3000
npm test                    # Node.js 22.13+
```

## Deploy

1. Create a Railway service from this repository. Set its root directory to `apps/helloworld-railway` and its config file to `/apps/helloworld-railway/railway.json`.
2. **Before deploying**, attach a persistent volume at `/data`. Set `DATABASE_PATH=/data/counter.sqlite`. Use one replica only.
3. Deploy and generate a public domain. The Dockerfile supplies Bun and the startup command; Railway supplies `PORT`.

Increment, refresh, open another browser, then redeploy: the value must remain. Keep the volume and database path unchanged. Local data defaults to `data/counter.sqlite`.
