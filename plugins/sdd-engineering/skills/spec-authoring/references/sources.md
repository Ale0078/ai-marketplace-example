# Sources and decisions

Background for people who maintain this skill. An agent doesn't need it to write a spec.

## Decisions where sources are silent or disagree

| Topic | Sources | Decision | Why |
|---|---|---|---|
| Responses per requirement | EARS allows "one or many" system responses [S3] | One `shall` and one response per AC | Each AC gets one verdict in `plan-verifier`. INCOSE flags combinators [S5] |
| Position of WHERE in a complex requirement | Mavin's page shows only WHILE → WHEN [S3] | WHERE → WHILE → WHEN/IF | Not confirmed by a source; this is our convention |
| Banned words | INCOSE R7/R8/R34 lists, read only through secondary pages [S4, S5] | Vague terms are warnings; modal verbs, `etc.`, `and/or` and `TBD` are errors | The primary INCOSE PDF was not read; the error list is our convention |
| Verification methods | NASA SEH: test, analysis, inspection, demonstration [S6] | One method per AC/NFR plus a level (`unit`, `integration`, `e2e`, `manual`, `review`, `measurement`) | The level maps the method to the usual kinds of tests |
| Traceability direction | Forward, backward and bidirectional [S7, S8] | Story/NFR → AC → Verify in the spec; AC → step → evidence in plan and verification | Each artifact holds its own direction, and IDs connect them |
| LLM threats | OWASP LLM Top 10 2025 [S9–S15] | Listed as requirements a spec must state, not as implementation | The `security` skill covers web risks and code, not LLM risks |

## Sources

Read in December 2026. "Snippet" means only a search snippet was seen.

| # | Source | Type | Read |
|---|---|---|---|
| S1 | [RE-2009-MavinWHN bibtex](https://bibtex.github.io/RE-2009-MavinWHN.html): citation, pp. 317–322, DOI [10.1109/RE.2009.9](https://doi.org/10.1109/RE.2009.9) | bibliographic record | read |
| S2 | [EARS, Wikipedia](https://en.wikipedia.org/wiki/Easy_Approach_to_Requirements_Syntax) | secondary | snippet |
| S3 | [Alistair Mavin, EARS](https://alistairmavin.com/ears/): patterns, ruleset, WHILE → WHEN ordering | author's page | read |
| S4 | [INCOSE Guide for Writing Requirements v4](https://www.incose.org/docs/default-source/working-groups/requirements-wg/gtwr/incose_rwg_gtwr_v4_040423_final_drafts.pdf) | official | snippet |
| S5 | [Jama, INCOSE requirements writing guide](https://www.jamasoftware.com/requirements-management-guide/writing-requirements/incose-requirements-writing-guide/) | vendor blog | read |
| S6 | [NASA SE Handbook 5.3 Product Verification](https://www.nasa.gov/seh/5-3-product-verification) | official | read |
| S7 | [NASA SWEHB SWE-059 Bidirectional Traceability](https://swehb.nasa.gov/display/SWEHBVB/SWE-059+-+Bidirectional+Traceability+Between+Software+Requirements+and+Software+Design) | official | snippet |
| S8 | [Inflectra, Requirements traceability](https://inflectra.com/Ideas/Topic/Requirements-Traceability.aspx) | secondary | snippet |
| S9 | [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/) | official | read |
| S10 | [LLM01 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) | official | read |
| S11 | [LLM02 Sensitive Information Disclosure](https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/) | official | read |
| S12 | [LLM05 Improper Output Handling](https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/) | official | read |
| S13 | [LLM06 Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) | official | read |
| S14 | [LLM07 System Prompt Leakage](https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/) | official | read |
| S15 | [LLM10 Unbounded Consumption](https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/) | official | read |

Not verified:
- the INCOSE primary text for rules R9, the quantifier rules and "and/or";
- where WHERE sits in Mavin's complex pattern;
- the OWASP pages for LLM03, LLM04, LLM08 and LLM09. Their rows in `untrusted-inputs.md` come from the entry names
  only.
