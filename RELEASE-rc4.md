# DocLens Offline 0.2.0 and Connected 1.0.0-rc.4

**Preview · 28 December 2026**

## Offline

- Independent extension runtime with six local files. Use the app folder in the Offline ZIP. No AI, MCP, API keys, third-party libraries or remote scripts in that folder.
- Load two UTF-8 TXT/MD documents and a rule list. Findings refer to line numbers. A repeated rule keeps the original position of its first occurrence.
- Conceal the workspace, review an unexpired session, and clear it manually or on timeout. Pending reads cannot restore a cleared document.
- See [Offline usage and limitations](offline/README.md) and [test output](offline/HASIL-UJI.txt).

## Connected and MCP

Fixes cover empty headings, CR-only lines, unparsed budget totals, duplicate fields with blank values, malformed word limits, numbered English rules, non-Latin author names and ambiguous bibliography keys. Existing local installations are unchanged. Update from the intended archive.

## Verification

| Scope | Outcome |
| --- | --- |
| Offline static checks and simulated UI | 35/35 passed, including delayed imports and simulated expiry |
| Offline web preview | Sample audit produced three findings. Comparison, hide, resume and clear worked. RFC 8259 loaded and passed three heading checks. |
| Connected regression fixtures | 49/49 passed |
| Bilingual generated templates | 600/600 rule decisions matched across 120 synthetic texts |
| ChatGPT Desktop ZIP and Claude MCPB | 18/18 checks per archive through extracted Node stdio servers. The same cases ran twice. |
| Web integration | Rules, keyword retrieval, citation matching, XML export and a simulated AI response passed. |

These results describe the fixtures only. Native installation on Chrome, Edge, ChatGPT or Claude, live model calls, zero network traffic, independent security testing and user outcomes have not been verified for this release.

## Reproduce from a checkout with Node 24

    node offline/verify.cjs
    node setup.js
    node test.js
    node smoke.js
    node integration.js
    node universal.js
    node package-ai.js
    node build-release.cjs

Use a fresh test directory to exercise packaged MCP tools in a shell with input/output redirection. Only run code you have reviewed. Substitute the Claude archive to repeat the test.

    node regression.js check-chatgpt dist/DocLens-ChatGPT-Desktop.zip
    node check-chatgpt/server.js < check-chatgpt/in.txt > check-chatgpt/out.txt
    node regression.js check-chatgpt

The checksums identify the published archives. Rebuilding a ZIP may change timestamps. Compare extracted file contents when reviewing a local build.
