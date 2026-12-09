import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
const match = html.match(/function reportText\(\)\{return `([\s\S]*?)`\}/);

test("incident report excludes trusted-contact personal data", () => {
  assert.ok(match, "reportText() must exist in the active page");
  assert.match(match[1], /incidentNotes/, "report must retain incident notes");
  assert.doesNotMatch(match[1], /contacts|\.email|contactName/, "report must not embed contact names or email addresses");
});
