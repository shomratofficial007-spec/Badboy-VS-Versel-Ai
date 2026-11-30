import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function readWorkflowPermissions(fileName: string): Record<string, string> {
  const source = readFileSync(new URL(`../../.github/workflows/${fileName}`, import.meta.url), "utf8");
  const match = source.match(/^permissions:\\s*\\n((?:^[ \\t]+[a-z-]+:\\s*[a-z-]+\\s*\\n)+)/m);
  if (!match) throw new Error(`Missing explicit workflow permissions in ${fileName}`);
  return Object.fromEntries(
    match[1].trim().split("\\n").map((line) => {
      const [name, value] = line.trim().split(/:\\s*/);
      return [name, value];
    }),
  );
}

describe.each(["detekt.yml", "semgrep.yml"])("%s SARIF upload permissions", (fileName) => {
  it("grants only the workflow metadata read needed by the uploader", () => {
    const permissions = readWorkflowPermissions(fileName);
    expect(permissions.actions).toBe("read");
    expect(permissions.contents).toBe("read");
    expect(permissions["security-events"]).toBe("write");
  });
});
