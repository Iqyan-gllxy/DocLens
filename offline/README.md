# DocLens Offline 0.3.0

A standalone browser extension for reviewing text with local rules. Its Indonesian interface accepts English and Indonesian rules. The six runtime files in **app/** contain no AI connector, server, telemetry, API key or remote dependency. Use synthetic data during this preview.

## Start

1. Extract the Offline ZIP into a separate folder. In a permitted test profile, open chrome://extensions or edge://extensions and enable Developer mode.
2. Choose **Load unpacked** and select the **app** folder containing manifest.json. If an organization disallows this, use its approved test environment.
3. Click the extension icon. Select **Coba contoh pengadaan** and **Periksa aturan**. Expect three findings for a missing schedule, inconsistent IDR totals and repeated spaces.
4. Expand **Bandingkan dengan naskah B** and select **Bandingkan nilai**. The sample tender ID differs on lines A2 and B1. The results omit the values.
5. Choose **Sembunyikan** to hide the screen or press Escape to clear the session. **Lanjutkan sesi** resumes a hidden session without authentication. The overlay is for visual privacy only.

## Inputs

Load A, B and a list of rules separately, or paste text. Use UTF-8 .txt or .md files up to 400,000 bytes each. Markdown is plain text. Each document is limited to 100,000 UTF-16 units, 4,000 lines and 2,000 units per line. Rules are limited to 40 lines of 200 units each. Unsupported rules are flagged for manual review. This edition has no PDF/DOCX import, automatic guideline extraction, online DOI lookup, AI or export.

Example rules, one per line:

    Required: Methods
    Required field: ID
    Order: Methods > Results
    Forbidden: Cover
    Maximum 1500 words
    Title maximum 20 words
    No double spaces

Put headings on separate lines. Order checks first occurrences. Required field expects one nonempty value. Repeated fields need manual review. Indonesian equivalents include Kolom wajib: ID and Urutan: Metode > Hasil. Comparisons use comma-separated labels and one Label: Value pair per line. Only exact values after trimming are compared. Use **Cocokkan sitasi** for basic parenthetical author-year matching. Review the original documents yourself. A clean result cannot establish compliance.

## Session and trust boundaries

- Hidden tabs are covered when the browser emits a visibility change. Covering preserves the input in memory. Clearing discards field values and displayed results, including pending imports. It does not securely erase RAM or the system clipboard.
- Editing an input or invoking a check restarts the ten-minute inactivity window. Timers can be delayed in background tabs. A deadline check runs on resume and before processing input.
- No persistent application history. Other processes, screen capture, device administrators, browser recovery, sync and compromised browsers are outside this design. An installed ChatGPT or Claude plugin is a different application. Never send sensitive material to it expecting Offline behavior.

## Evidence

Run **node offline/verify.cjs** from the repository, or **node verify.cjs** in this extracted folder. On 2026-12-29, all 38 static and simulated checks passed. See HASIL-UJI.txt. In the earlier 0.2 preview, in a real browser on a loopback preview we checked the sample audit, comparison, manual cover, resume and clear. A TXT import of [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.txt) returned 28,360 characters and zero findings for Required: Abstract, Required: Security Considerations and Forbidden: Draft.

Native extension installation, direct network measurement and independent security review are pending. This preview has no security certification.
