# Untrusted inputs

How to fill the spec sections **Inputs and provenance** and **Untrusted inputs**. This file covers what a *spec* must
require. It does not cover how to code the requirement: for implementation and code review, see the
`engineering-paved-path:security` skill (OWASP Web Top 10:2025). The LLM risks below come from the
[OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/), which `security` does not cover.

## Trust levels

- **trusted**: produced by the product's own code from data it has already validated. Examples: computed totals, its own
  enums, and settings that have passed validation.
- **untrusted**: everything from outside. That includes:
  - text that users type, uploaded files, archives, and URLs;
  - responses and webhooks from other services, and content that their users wrote (issues, comments, emails);
  - **LLM output**: text and JSON (treat the model as an untrusted user);
  - tool arguments that come from an LLM or an agent;
  - research results from the web and pasted design text. These are untrusted as *instructions*, even when you use them
    as facts.

## Threats → required handling

Write each applicable row as a requirement: an `[unwanted]` or `[ubiquitous]` AC, or an NFR in the `security`
category.

| Threat | Typical source | Requirement to write |
|--------|-----------------------------|----------------------|
| Prompt injection, indirect (OWASP LLM01) | User text, documents, web pages, and emails that go into a prompt | Untrusted content goes to the LLM only inside marked data blocks, separate from instructions. The output is checked against a fixed schema. An instruction inside that content never changes which tools run or what gets written. |
| Improper output handling (LLM05) | LLM text shown in the UI or passed to another tool | LLM text is shown as text or as sanitised markdown, never as raw HTML. Every LLM JSON is validated against a schema before it is stored. If validation fails, the operation fails visibly and no partial data is saved. |
| XSS through rendered content | User-written or generated HTML and Markdown | Rendered without executing scripts. No raw HTML from untrusted sources. |
| Sensitive information disclosure (LLM02) | Secrets or personal data in content sent to a third party | State which data leaves the product and to which provider. Say whether secrets are redacted before the prompt, and that API keys never appear in prompts, logs, or output. |
| Unbounded consumption (LLM10) | Huge inputs, repeated paid calls, loops | Size limits on input (files, lines, tokens). A cost or time budget per operation. A timeout. Behaviour when a limit is hit (refuse, truncate with a notice, chunk). |
| Excessive agency (LLM06) | Agent tools, any action an LLM can trigger | Read-only by default. Actions that cost money or write data need explicit user intent. Authorisation is checked by the server, never by the model. |
| Misinformation (LLM09) | Invented facts, wrong references | Claims must be grounded: they cite a source that exists. Ungrounded claims are dropped or marked. |
| System prompt leakage (LLM07) | System prompts | Prompts hold no secrets. Security does not rely on the prompt staying hidden. |
| Malformed or oversized payloads | API bodies, file imports, tool arguments | Validated by schema at the boundary. Size limits. A specific error, not a 500. |
| Spoofed identifiers | IDs in URLs and bodies (account, project, record) | Every ID is checked against the caller's account. An object from another account returns "not found". |

## In the spec

- **Inputs and provenance** lists every input with its trust level. That includes the design and research sources the
  spec was written from, for example "Design: refund dialog mockup — `specs/designs/refunds/dialog.png` — user".
- **Untrusted inputs** has one bullet per `untrusted` row: the input, the threat, and the handling, or "see AC-n".
  If an untrusted input has no handling, add a requirement or an open question.
