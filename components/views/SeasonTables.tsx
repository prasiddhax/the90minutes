import StandingsTable from "@/components/StandingsTable";
import Bracket from "@/components/views/Bracket";
import { Empty } from "@/components/ui";
import type { MatchRow, Stage, TableBlock } from "@/lib/queries";

// Every table and bracket of a season, stage by stage (League phase → Playoffs, Group A/B → Knockout…)
export default function SeasonTables({ stages, blocks, matches, form, mode = "full" }: {
  stages: Stage[];
  blocks: TableBlock[];
  matches: MatchRow[];
  form?: Map<number, string[]>;
  mode?: "full" | "compact" | "form";
}) {
  const shown = stages.filter((s) => s.type !== "friendly");
  if (shown.length === 0) return <Empty text="This competition has no table — see Fixtures & results." />;

  return (
    <div className="space-y-10">
      {shown.map((st) => {
        const stageBlocks = blocks.filter((b) => b.stage.id === st.id);
        return (
          <section key={st.id}>
            {shown.length > 1 && <h2 className="mb-3 font-display text-[28px] font-semibold uppercase">{st.name}</h2>}
            {st.type === "knockout" ? (
              <Bracket matches={matches.filter((m) => m.stage_id === st.id)} />
            ) : stageBlocks.length === 0 ? (
              <Empty text={st.type === "groups" ? "Groups will appear once they're drawn." : "The table fills in after the first results."} />
            ) : (
              <div className={st.type === "groups" ? "grid gap-6 lg:grid-cols-2" : ""}>
                {stageBlocks.map((b) => (
                  <div key={b.title}>
                    {st.type === "groups" && <p className="mb-2 label-caps text-ink-soft">{b.title}</p>}
                    <StandingsTable rows={b.rows} mode={mode} form={form} qualify={st.qualify_count || (st.type === "league" ? 1 : 0)} relegate={st.relegate_count} />
                  </div>
                ))}
              </div>
            )}
            {st.qualify_count > 0 && st.type !== "knockout" && (
              <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
                <span className="size-2.5 rounded-sm bg-win" /> Top {st.qualify_count} {st.type === "groups" ? "in each group " : ""}qualify
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
