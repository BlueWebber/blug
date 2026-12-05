import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { mdToHtml } from "../utils/markdown.ts";

describe("mdToHtml sanitizes its output", () => {
  test("keeps ordinary Markdown", () => {
    const html = mdToHtml(
      [
        "# Title",
        "",
        "Some *em* and **strong** text with [a link](https://example.com).",
        "",
        "- one",
        "- two",
        "",
        "> quoted",
        "",
        "![alt text](/media/abc.png)",
        "",
        "```js",
        "const x = 1;",
        "```",
      ].join("\n"),
    );
    assert.match(html, /<h1 id="title">Title<\/h1>/);
    assert.match(html, /<em>em<\/em>/);
    assert.match(html, /<strong>strong<\/strong>/);
    assert.match(html, /<a href="https:\/\/example.com">a link<\/a>/);
    assert.match(html, /<ul>\s*<li>one<\/li>/);
    assert.match(html, /<blockquote>/);
    assert.match(html, /<img src="\/media\/abc.png" alt="alt text" \/>/);
    assert.match(html, /<pre><code class="js language-js">const x = 1;/);
  });

  test("strips script, event handlers and javascript: URLs", () => {
    const html = mdToHtml(
      [
        "<script>alert(1)</script>",
        '<img src="x" onerror="alert(2)">',
        "[click](javascript:alert(3))",
        '<iframe src="https://evil.example"></iframe>',
        '<p style="position:fixed">styled</p>',
      ].join("\n\n"),
    );
    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /onerror/i);
    assert.doesNotMatch(html, /javascript:/i);
    assert.doesNotMatch(html, /<iframe/i);
    assert.doesNotMatch(html, /style=/i);
  });
});
