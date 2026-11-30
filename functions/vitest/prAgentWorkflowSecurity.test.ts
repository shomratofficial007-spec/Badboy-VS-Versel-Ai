import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(new URL("../../.github/workflows/pr_agent.yml", import.meta.url), "utf8");
const githubExpression = "$" + "{{ secrets.GEMINI_API_KEY }}";

describe("PR-Agent workflow security", () => {
  it("pins the official PR-Agent image by immutable digest", () => {
    expect(workflow).toContain(
      "uses: docker://pragent/pr-agent@sha256:548e894a88071180832b2f4233f734d0acd0db1a879e2fcbaa70bac8b8372ebe",
    );
    expect(workflow).not.toContain("Codium-ai/pr-agent@main");
  });

  it("does not grant repository content write access", () => {
    expect(workflow).toMatch(/^permissions:\s*\n\s+contents:\s*read/m);
    expect(workflow).not.toMatch(/^\s+contents:\s*write/m);
  });

  it("accepts comment commands only from the repository owner on pull requests", () => {
    expect(workflow).toContain("github.event.issue.pull_request");
    expect(workflow).toContain("github.event.comment.user.login == github.repository_owner");
    expect(workflow).toContain("github.event.comment.body == '/review'");
    expect(workflow).toContain("startsWith(github.event.comment.body, '/review ')");
  });

  it("does not run from ordinary issue comments or pull_request_target", () => {
    expect(workflow).not.toContain("pull_request_target");
    expect(workflow).not.toContain("edited");
    expect(workflow).toContain("github.event_name == 'issue_comment'");
  });

  it("passes the Gemini key only to the pinned action step", () => {
    expect(workflow).toContain("GOOGLE_AI_STUDIO.GEMINI_API_KEY: " + githubExpression);
    expect(workflow).not.toMatch(/^\s+GEMINI_API_KEY:\s*\$\{\{\s*secrets\.GEMINI_API_KEY/m);
  });
});
