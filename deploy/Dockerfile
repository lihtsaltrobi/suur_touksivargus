# Major must match .nvmrc (tests/node-version.test.mjs). release.sh builds with --pull, so each release gets the newest 26.x patch.
FROM node:26-alpine
WORKDIR /app
ADD release.tar /app/
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 PUBLIC_ORIGIN=https://touks.tammeristi.ee
HEALTHCHECK --interval=10s --timeout=4s --start-period=8s --start-interval=2s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:8080/healthz').then(async r=>{if(!r.ok||await r.text()!==process.env.REVISION)process.exit(1)})"]
CMD ["node","server.mjs"]