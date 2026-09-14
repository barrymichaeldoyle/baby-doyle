import type { BirthInfo } from "@/src/config";

export function BirthStats({
  birth,
}: {
  birth: Pick<BirthInfo, "babyName" | "weightKg" | "lengthCm" | "headCm">;
}) {
  const firstName = birth.babyName.split(" ")[0];
  const stats = [
    { value: `${birth.weightKg.toFixed(3)} kg`, label: "Weight" },
    { value: `${birth.lengthCm} cm`, label: "Length" },
    { value: `${birth.headCm} cm`, label: "Head" },
  ];

  return (
    <section className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-baby-100">
      <h2 className="mb-4 text-xl font-extrabold text-slate-800">
        <span aria-hidden>👶</span> {firstName}&apos;s birth measurements
      </h2>
      <div className="flex items-stretch justify-between rounded-2xl bg-baby-50 py-4 ring-1 ring-baby-100">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className={`flex flex-1 flex-col items-center gap-0.5 text-center ${
              i > 0 ? "border-l border-baby-200" : ""
            }`}
          >
            <p className="text-lg font-extrabold text-slate-800">{s.value}</p>
            <p className="text-xs font-semibold text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
