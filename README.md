# GitHub PR handoff brief

Generate a Markdown handoff for up to ten open pull requests. The brief links
each PR and shows whether it is a draft, awaits a review decision, has approvals,
or has outstanding change requests. It uses the latest submitted decision from
each reviewer. These labels describe submitted reviews. Merge rules and CI
checks are outside the brief.

## Run it

1. Use Node.js 24 or later and run `npm install`. To use the included lockfile,
   run `pnpm install --frozen-lockfile`.
2. Connect GitHub in your Composio project. Copy `.env.example` to `.env`.
3. Set `COMPOSIO_API_KEY` to your project key and
   `COMPOSIO_GITHUB_ACCOUNT_ID` to the ID of your GitHub connected account.
   Set `COMPOSIO_USER_ID` if your project requires user verification for proxy
   calls. Use the user ID associated with the account.
4. Run `npm run --silent brief -- owner/repo`.

The CLI sends read-only GitHub requests through Composio's authenticated proxy.
The connected GitHub account supplies access to the repository. If GitHub
returns 404 for a private repo, check the repo name and the connection's access.

## Example output

Illustrative output from a fictional repository:

```markdown
# PR handoff for acme/app

Up to 10 open pull requests, most recently updated first.

- [#42 Add handoff summary](https://github.com/acme/app/pull/42) (author) - Approved by reviewer
- [#41 Update release notes](https://github.com/acme/app/pull/41) (maintainer) - Awaiting review
```

Run `npm test` for the mocked GitHub request tests.
