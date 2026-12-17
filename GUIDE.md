# The 90 Minutes — project guide

## Where things are

| Folder / file | What it is |
|---|---|
| `app/(site)/` | Every public page. The folder name is the web address: `app/(site)/table/page.tsx` → `/table` |
| `app/(site)/page.tsx` | Homepage |
| `app/(site)/match/[id]/page.tsx` | Match Centre (`[id]` = any match number) |
| `app/(site)/news/[slug]/page.tsx` | One article |
| `app/admin/` | The admin panel (login needed) |
| `app/admin/matches/[id]/page.tsx` | **Live entry** — score buttons, status, goals/cards/subs |
| `components/` | Reusable pieces: `MatchCard`, `StandingsTable`, `Header`, `Footer`, `Countdown`… |
| `components/admin/` | Admin-only pieces (buttons, image upload…) |
| `lib/queries.ts` | Every question the site asks the database |
| `lib/format.ts` | Date/time formatting (Nepal time) and small helpers |
| `lib/supabase.ts` | The database connection |
| `app/globals.css` | Brand colours and fonts (same as Figma) |
| `supabase/` | SQL scripts to run in Supabase |
| `public/` | Logo files and other static files |

## Everyday tasks (all in /admin)

- **Live match:** Matches & live → open the match → set status *Live* → use **+ / −** for the score, or *Add event* for goals (adds to the score automatically), cards and subs. Fans' pages update instantly.
- **Full time:** press *Full time*. The league table, form and top scorers update by themselves.
- **Highlights:** paste the YouTube link in *Match details*.
- **News:** News → + New article → write → *Publish*. Tick *Top story* to feature it on the homepage.
- **Fixtures:** Matches → + Add match.
- **Squads:** Clubs → open club → *Squad* → + Add player (use *Save & add another* for speed).
- **Season countdown:** Season → set the kick-off date.

## Article formatting
Blank line = new paragraph · `## ` = sub-heading · `> ` = pull quote · `- ` = bullet · `**bold**` · a YouTube link on its own line = embedded video.

## Publishing changes to code
```
git add .
git commit -m "what changed"
git push
```
Vercel updates the live site in about a minute.
