# schools

A party drinking game: everyone answers the same prompt — if you name the same thing as someone else, you got schooled. Drink.

Built with Next.js, deployed on Vercel.

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Run the unit tests with `npm test`. It runs the suite once and exits, rather than watching for changes.

### Room store

Rooms live in Upstash Redis. The app reads the REST URL and token from `KV_REST_API_URL` and
`KV_REST_API_TOKEN` (the names the Vercel Marketplace integration sets), or else from
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Without a URL and token, local dev and tests
keep rooms in memory, lost when the process stops. In a production deployment without them, every
room store call fails with `store_unavailable` (HTTP 503) until the Upstash integration is
installed.

The Redis store tests run only when `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are set; they never read
the store variables above. To run them against a local Redis behind the Upstash REST proxy (needs
Docker):

```bash
npm run redis-test:up
REDIS_TEST_URL=http://localhost:8079 REDIS_TEST_TOKEN=local-test-token npm test
npm run redis-test:down
```

Pushes to `main` deploy to production; pull requests get preview deployments.
