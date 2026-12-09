import type { Composio } from "@composio/core";
import { z } from "zod";

const user = z.object({ login: z.string() }).nullable();
const pull = z.object({
  number: z.number().int(),
  title: z.string(),
  html_url: z
    .url()
    .refine((value) => new URL(value).origin === "https://github.com"),
  user,
  draft: z.boolean(),
});
const review = z.object({
  user,
  state: z.string(),
});
const pulls = z.array(pull);
const reviews = z.array(review);
type Review = z.infer<typeof review>;

function reviewStatus(entries: Review[]): string {
  const decisions = new Map<string, string>();
  for (const { user, state } of entries) {
    if (user && (state === "APPROVED" || state === "CHANGES_REQUESTED")) {
      decisions.set(user.login, state);
    }
  }
  const changes = [...decisions].filter(
    ([, state]) => state === "CHANGES_REQUESTED",
  );
  if (changes.length)
    return `Changes requested by ${changes.map(([login]) => login).join(", ")}`;
  return decisions.size
    ? `Approved by ${[...decisions.keys()].join(", ")}`
    : "Awaiting review";
}

export async function createBrief(
  proxy: Composio["tools"]["proxyExecute"],
  connection: { connectedAccountId: string; userId?: string },
  repository: string,
): Promise<string> {
  if (
    !/^[a-z\d][a-z\d-]*\/[a-z\d._-]+$/i.test(repository) ||
    /\/\.{1,2}$/.test(repository)
  ) {
    throw new Error("Provide a GitHub repository as owner/repo.");
  }

  async function read(
    endpoint: string,
    query: Record<string, string | number>,
  ) {
    const response = await proxy({
      ...connection,
      endpoint,
      method: "GET",
      parameters: Object.entries(query).map(([name, value]) => ({
        in: "query",
        name,
        value,
      })),
    });
    if (response.status < 200 || response.status >= 300) {
      const hint =
        response.status === 404
          ? " Check the repo name and connected account access."
          : "";
      throw new Error(
        `GitHub returned HTTP ${response.status} for ${endpoint}.${hint}`,
      );
    }
    return response.data;
  }

  const endpoint = `/repos/${repository}/pulls`;
  const list = pulls.parse(
    await read(endpoint, {
      state: "open",
      sort: "updated",
      direction: "desc",
      per_page: 10,
    }),
  );

  const lines = [`# PR handoff for ${repository}`, ""];
  if (!list.length) return [...lines, "No open pull requests."].join("\n");

  lines.push("Up to 10 open pull requests, most recently updated first.", "");
  for (const pr of list) {
    const entries: Review[] = [];
    if (!pr.draft) {
      for (let page = 1; ; page++) {
        const batch = reviews.parse(
          await read(`${endpoint}/${pr.number}/reviews`, {
            per_page: 100,
            page,
          }),
        );
        entries.push(...batch);
        if (batch.length < 100) break;
      }
    }
    const title = pr.title.replace(/[\r\n]+/g, " ").replace(/[\\[\]]/g, "\\$&");
    lines.push(
      `- [#${pr.number} ${title}](<${pr.html_url}>) (${pr.user?.login ?? "unknown author"}) - ${pr.draft ? "Draft" : reviewStatus(entries)}`,
    );
  }
  return lines.join("\n");
}
