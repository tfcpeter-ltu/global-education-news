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
