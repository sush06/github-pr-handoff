# GitHub PR handoff brief

Generate a Markdown handoff for up to ten open pull requests. The brief links
each PR and shows whether it is a draft, awaits a review decision, has approvals,
or has outstanding change requests. It uses the latest submitted decision from
each reviewer. These labels describe submitted reviews. Merge rules and CI
checks are outside the brief.

## Run it

1. Use Node.js 24 or later and run `npm install`. To use the included lockfile,
   run `pnpm install --frozen-lockfile`.
2. Copy `.env.example` to `.env` and set `COMPOSIO_API_KEY` to your project key.
3. Run `npm run --silent connect`. Open the printed link and authorize GitHub.
   When the account is active, the command prints the
   `COMPOSIO_GITHUB_ACCOUNT_ID` and `COMPOSIO_USER_ID` lines to add to `.env`.
   It connects as `COMPOSIO_USER_ID`, or as `default` when that is unset.
4. Run `npm run --silent brief -- owner/repo`.

If you already have a GitHub connected account, skip step 3 and set
`COMPOSIO_GITHUB_ACCOUNT_ID` yourself. Set `COMPOSIO_USER_ID` to the user ID
associated with the account if your project requires user verification for
proxy calls.

### If `connect` times out

The command waits two minutes. A timeout only stops local polling: the
authorization request stays valid. Finish in the browser with the same link,
then resume on the same request instead of creating a new one:

```sh
npm run --silent connect -- --resume <connected-account-id>
```

If the link has expired, the command says so. Run `npm run connect` again for a
fresh link.

The CLI sends read-only GitHub requests through Composio's authenticated proxy.
The connected GitHub account supplies access to the repository. If GitHub
returns 404 for a private repo, check the repo name and the connection's access.

## Example output

Excerpt from `npm run --silent brief -- vercel/next.js`, run on 2026-12-08.
Four of the ten entries are shown. Open PRs change constantly, so a new run
will list different ones.

```markdown
# PR handoff for vercel/next.js

Up to 10 open pull requests, most recently updated first.

- [#103033 Turbopack: properly handle nested next/dynamic imports](<https://github.com/vercel/next.js/pull/103033>) (aharelick) - Awaiting review
- [#103030 Turbopack: hand worker threads to the request that created them](<https://github.com/vercel/next.js/pull/103030>) (lukesandberg) - Draft
- [#102965 turbo-tasks-fs: wait only for concurrent invalidations of the same paths](<https://github.com/vercel/next.js/pull/102965>) (lukesandberg) - Approved by vercel[bot]
- [#98678 Show React render and await timings in Request Insights](<https://github.com/vercel/next.js/pull/98678>) (DavidIlie) - Changes requested by unstubbable
```

Run `npm test` for the mocked Composio and GitHub request tests.
