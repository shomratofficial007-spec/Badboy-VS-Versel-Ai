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


  it("requires a same-repository PR before exposing the Gemini key to comment-triggered runs", () => {
    expect(workflow).toContain("Verify owner comment targets an in-repository PR");
    expect(workflow).toContain("gh api \"repos/${REPOSITORY}/pulls/${PR_NUMBER}\"");
    expect(workflow).toContain("head.repo.full_name");
    expect(workflow).toContain("if: github.event_name != 'issue_comment' || steps.pr-scope.outputs.allowed == 'true'");
    expect(workflow).toContain('echo "allowed=false"');
    expect(workflow.indexOf("Verify owner comment targets an in-repository PR")).toBeLessThan(workflow.indexOf("Run pinned PR-Agent image"));
    expect(workflow.indexOf("Run pinned PR-Agent image")).toBeLessThan(workflow.indexOf("GOOGLE_AI_STUDIO.GEMINI_API_KEY:"));
  });

  it("passes the Gemini key only to the pinned action step", () => {
    expect(workflow).toContain("GOOGLE_AI_STUDIO.GEMINI_API_KEY: " + githubExpression);
    expect(workflow).not.toMatch(/^\s+GEMINI_API_KEY:\s*\$\{\{\s*secrets\.GEMINI_API_KEY/m);
  });
});
