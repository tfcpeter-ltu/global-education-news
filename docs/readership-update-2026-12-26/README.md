# Cumulative readership correction — 2026-12-26

User request: country / region readership must cover the beginning of recorded traffic through today, not a rolling seven-day window.

- Discover the earliest recorded session date from GA4; query country sessions and total sessions/users for that date through today in the property's reporting time zone.
- Retain all country rows (including unassigned traffic), paginate reports, and use the full-period total sessions as the percentage denominator.
- Render all identifiable countries on the map and all rows in a scrollable, keyboard-accessible list. Display the actual dates and cumulative GA4 total users.
- Keep popular articles on their explicitly weekly period. Refuse to render old weekly country data as cumulative.
- Unit and browser-script fixture tests cover earliest date, property time zone, pagination beyond ten countries, denominator, empty/error responses, map/list completeness, and legacy-data rejection.
- Existing daily workflow and existing GA4 read-only credentials are reused. No new schedules, credentials, or tracking collection.

API date semantics: https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/DateRange
Reporting timezone metadata: https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/ResponseMetaData

The initial search lower bound predates the website; the displayed date comes from actual GA4 rows. Traffic before GA4 began collecting data cannot be reconstructed.

## Annual retention requested in the same session

Daily GA4 updates also save `public/data/analytics-yearly.json`. Each entry stores the exact covered dates, sessions, page views, yearly unique users, all country session totals, and capture/finalization timestamps. The first tracking year begins on the actual first recorded date.

The current year is replaced with a fresh year-to-date report, never appended to itself. Previous years are refreshed January 1–6 for delayed reporting and sealed January 7 (or the next successful run). Sealed entries are reused without re-querying or overwriting them. Cumulative sessions and country totals are rebuilt from the saved years plus current year. Yearly user totals are retained but are not presented as cross-year unique users. The separately queried full-period user total is displayed only when its coverage is consistent with the archived session total.

The existing daily GA4 GitHub workflow commits both data files. The existing local daily automation 08-00 also now checks annual retention and copies artifacts into OneDrive; its schedule is unchanged. No extra schedules or analytics permissions were created.

Tests cover year rollover, delayed closure, missed closure catch-up, preserved sealed years, repeated-run deduplication, loss of old GA4 queries, and rejection of empty replacements / timezone changes.

Google states that normal aggregated reports are not subject to the user/event retention setting: https://support.google.com/analytics/answer/7667196 . This archive nevertheless provides an independent copy of the publication's aggregate statistics. Processing may take 24–48 hours: https://support.google.com/analytics/answer/11198161 . January 7 allows additional time before finalization.
