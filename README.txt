THE FROZEN FRONTIER — STATE 2466 — VERSION 29
CREATED BY FORTUNO

Base: VERSION 28 (which preserves V20–V27).

V29 — OFFICIAL STATE EVENTS CALENDAR
- The Events & Announcements card now has a user-triggered official calendar loader using the existing secure Whiteout Stats endpoint /api/states/2466/events.
- Events are rendered from the source categories, event names, and published date lines; no event or date is invented.
- The event loader is translated in all 11 portal languages. It explains when the API key lacks Frosty access.
- V28 remains included: expandable Diplomacy & Community cards, WoSTime official State directory link, and corrected API outage status/recovery handling.
- All V20–V27 functionality is retained: state and alliance rankings, roster, player profiles, Intelligence SvS, facilities atlas, SvS history, transfer links, 11 languages, and collapsible panels.

SOURCE POLICY
- Whiteout Stats remains the primary API source.
- WoSTime is linked as an independent comparison source; no undocumented endpoint scraping is used.

SECURITY
- Keep WHITEOUT_STATS_API_KEY only in Render Environment Variables.
- Never place the key in index.html, server.js, ZIP, or GitHub.

DEPLOY STATUS
- Prepared for local review only. Not uploaded to GitHub and not deployed to Render.
