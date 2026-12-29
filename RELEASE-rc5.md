# DocLens Connected 1.0.0-rc.5 and Offline 0.3.0

Preview · 29 December 2026

## What changed

- Run `Required field: Tender ID` or `Kolom wajib: Kode tender` to flag an absent or empty field. Repeated labels require manual review, even when the values agree.
- Use `Order: Scope > Deliverables` or `Urutan: Metode > Hasil` to check the first occurrence of 2–20 distinct headings. Headings must stand alone. A table of contents can produce misleading matches.
- Numbered checks keep their original line numbers. Repeated rules are skipped after normalization. Order checks report missing headings separately from misplaced ones.
- Connected now lets you jump to relevant lines, clear the session, review pending online requests, download a text summary without quotes, or export combined JSON with evidence. Failed imports keep existing content. Editing or clearing invalidates stale results.
- A fifth read-only MCP tool, `review_summary`, returns counts, codes and line numbers. It omits quotes, labels and field values. The host assistant still has access to input. It is not a privacy boundary.
- The Offline extension remains independent of any server. It includes the same new checks and basic two-author citation support. It still has no connectors, PDF library, key field or report export.
- Restoring pinned libraries and rebuilding packages now works without a registry. ZIP entry times are fixed. Compare checksums with the version you actually installed.

## Limits

Connected accepts up to 100 nonempty rules. It retains up to 1,000 findings within a combined evidence budget of 800,000 UTF-16 units. Always check totalFindings and truncated. The summary tool shows at most 50 items per category. Offline shows 50 rows. Use smaller batches when evidence is incomplete. Splitting a document can invalidate whole-document counts, order and budget checks.

Citations use first surname and year. The second author and reference titles are not verified. The preview does not evaluate formatting, authenticity, legal compliance or meaning. A text-only DOCX export loses layout and styles. Review real documents manually.

## Verification from a source checkout

Use Node 24 and Python 3. The optional browser suite also needs Playwright and Chromium.

    python3 restore-vendor.py
    node verify.cjs
    (cd dist && sha256sum -c SHA256SUMS.txt)

To regenerate the standalone rules after core or citation edits, run `node sync-offline.cjs` and inspect the diff before building. For optional unpacked extension tests, run `node tests/browser.cjs` with Playwright installed locally. Set CHROMIUM to a compatible Chromium binary if needed. TEST_PDF optionally points to a text-based PDF. Browser tests block HTTP(S) requests from the tested pages and use temporary profiles.

The local verification covers 49 rule fixtures, 600 generated decisions across 120 texts, 38 Offline checks, 17 additional Node tests, simulated online responses and 18 stdio cases per packaged MCP server. The numbers describe these fixtures only. Verify native desktop installs, live services, complex file layouts and independent security separately.
