# The 90 Minutes — project guide

## Where things are

| Folder / file | What it is |
|---|---|
| `app/(site)/` | Every public page. The folder name is the web address: `app/(site)/table/page.tsx` → `/table` |
| `app/(site)/page.tsx` | Homepage |
| `app/(site)/match/[id]/page.tsx` | Match Centre (`[id]` = any match number) |
| `app/(site)/news/[slug]/page.tsx` | One article |
| `app/admin/` | The admin panel (login needed) |
| `app/admin/matches/[id]/page.tsx` | **Live entry** — phase buttons, automatic clock, score, goals/cards/subs |
| `lib/clock.ts` | How the automatic match minute is worked out |
| `app/(site)/nepal/[team]/page.tsx` | Nepal men / women pages |
| `app/(site)/competitions/` | Competitions list and each competition's page |
| `app/api/team/route.ts` | Sends team invites (runs on the server with the secret key) |
| `components/` | Reusable pieces: `MatchCard`, `StandingsTable`, `Header`, `Footer`, `Countdown`… |
| `components/admin/` | Admin-only pieces (buttons, image upload…) |
| `lib/queries.ts` | Every question the site asks the database |
| `lib/format.ts` | Date/time formatting (Nepal time) and small helpers |
| `lib/supabase.ts` | The database connection |
| `app/globals.css` | Brand colours and fonts (same as Figma) |
| `supabase/` | SQL scripts to run in Supabase |
| `public/` | Logo files and other static files |

## Everyday tasks (all in /admin)

- **Live match:** Matches & live → pick the competition → open the match → tap **Kick off**. The minute runs by itself.
  Then **Half time → Start 2nd half → Full time** (or Extra time / Penalties in cups). Late tap? Use *Correct clock ±1 min*.
- **Goals, cards, subs:** *Add event* — leave the minute empty and it uses the live clock (45+2 included). A goal adds to the score automatically.
- **Full time:** the league table, form and stats update by themselves.
- **Added time:** in Live entry, tap **+1 … +7** when the 4th official shows the board. Fans see "45+2' · +4 min added".
- **Penalty shootout:** tap *Penalties*, then for each kick pick the team and player and tap **✓ Scored** or **✗ Missed**. The shootout score counts itself.
- **Competition format:** Competitions → pick one → *Format*: add stages in order — League (one table), Groups (Group A, B… with their teams), Knockout (bracket), Friendlies (no table). Set "Top qualify" to highlight who goes through.
- **Adding a match:** choose its stage, and the group (group stages) or round name (knockouts, e.g. Semi-final).
- **Homepage:** Homepage → choose the featured table (competition + group) and the top-scorers list (competition, this season or all-time).
- **Clubs per competition:** Competitions → pick one → *Teams in this competition* → tick the clubs. They then show under that competition on the Clubs and Players pages.
- **Clean sheets:** in Live entry, pick each team's goalkeeper. Clean sheets are counted at full time.
- **Countdowns:** Countdowns → + New countdown (auction, launch, draw…). It shows on the homepage and turns into "Happening now" at the start.
- **Team access (owner only):** Team access → invite by email, choose a role (Admin, Editor, Reporter). Change or remove any time.
- **Competitions:** add leagues/cups, set the order, men/women, logo, seasons and the season start date (homepage countdown).
- **National teams:** Players → tick *In the Nepal squad* + shirt number. Opponents (India etc.) go in Teams & clubs → National teams.
- **Player bio & career:** in the player editor — former clubs with years and past apps/goals/assists count towards all-time stats.
- **Highlights:** paste the YouTube link in *Match details*.
- **News:** News → + New article → write → *Publish*. Tick *Top story* to feature it on the homepage.
- **Fixtures:** Matches → + Add match.
- **Squads:** Clubs → open club → *Squad* → + Add player (use *Save & add another* for speed).
- **Season countdown:** Competitions → season → *Kicks off*.

## Article formatting
Blank line = new paragraph · `## ` = sub-heading · `> ` = pull quote · `- ` = bullet · `**bold**` · a YouTube link on its own line = embedded video.

## Publishing changes to code
```
git add .
git commit -m "what changed"
git push
```
Vercel updates the live site in about a minute.
