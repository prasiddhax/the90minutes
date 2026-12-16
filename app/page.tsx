import MatchCard from "@/components/MatchCard";

export default function Home() {
  return (
    <main className="mx-auto max-w-md space-y-3 p-4">
      <h1 className="font-display text-3xl font-bold uppercase">Today&apos;s matches</h1>

      <MatchCard
        competition="NSL · Round 7"
        status="live"
        kickoff="SAT 2:00 PM"
        minute={67}
        home={{ name: "Machhindra FC", score: 2 }}
        away={{ name: "Church Boys United", score: 1 }}
      />
      <MatchCard
        competition="NSL · Round 7"
        status="upcoming"
        kickoff="SAT 4:15 PM"
        home={{ name: "Three Star Club", score: null }}
        away={{ name: "Manang Marshyangdi", score: null }}
      />
      <MatchCard
        competition="NSL · Round 7"
        status="finished"
        kickoff="FRI 2:00 PM"
        home={{ name: "APF Club", score: 0 }}
        away={{ name: "Sankata Club", score: 0 }}
      />
    </main>
  );
}