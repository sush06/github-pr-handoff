import assert from "node:assert/strict";
import test from "node:test";
import { createBrief } from "../src/brief.ts";

const connection = { connectedAccountId: "ca_test" };
const pr = {
  number: 42,
  title: "Add handoff summary",
  html_url: "https://github.com/acme/app/pull/42",
  user: { login: "author" },
  draft: false,
};

test("uses the latest decision across review pages and skips review requests for drafts", async () => {
  const result = await createBrief(
    async (params) => {
      assert.equal(params.method, "GET");
      assert.equal(params.connectedAccountId, connection.connectedAccountId);
      if (params.endpoint === "/repos/acme/app/pulls") {
        return {
          status: 200,
          headers: {},
          data: [pr, { ...pr, number: 43, draft: true }],
        };
      }
      assert.equal(params.endpoint, "/repos/acme/app/pulls/42/reviews");
      const page = params.parameters?.find(
        (parameter) => parameter.name === "page",
      )?.value;
      const data =
        page === 1
          ? Array.from({ length: 100 }, () => ({
              user: { login: "reviewer" },
              state: "CHANGES_REQUESTED",
            }))
          : [
              { user: { login: "reviewer" }, state: "APPROVED" },
              { user: { login: "reviewer" }, state: "COMMENTED" },
            ];
      return { status: 200, headers: {}, data };
    },
    connection,
    "acme/app",
  );

  assert.match(result, /Approved by reviewer/);
  assert.match(result, /- Draft/);
  assert.doesNotMatch(result, /Changes requested/);
});

test("reports an empty repository", async () => {
  const result = await createBrief(
    async () => ({ status: 200, headers: {}, data: [] }),
    connection,
    "acme/app",
  );
  assert.match(result, /No open pull requests/);
});

test("reports upstream access failures", async () => {
  await assert.rejects(
    createBrief(
      async () => ({ status: 404, headers: {}, data: null }),
      connection,
      "acme/app",
    ),
    /check the repo name and connected account access/i,
  );
});
