import { config } from "@/src/config";
import { Hero } from "./components/Hero";
import { PredictionApp } from "./components/PredictionApp";
import { BornView } from "./components/BornView";
import { Donate } from "./components/Donate";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const birth = config.birth;
  const requestedEmail = (await searchParams).email;
  const initialEmail = typeof requestedEmail === "string" ? requestedEmail.slice(0, 254) : "";

  // Server-side snapshot for the open/locked split. The client re-checks live
  // (see PredictionApp), so a slightly stale value here only affects the very
  // first paint. Born vs not-born is a deploy-time config flag, so it's stable.
  const initiallyLocked = !birth && Date.now() > config.lockTime;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-8 px-4 py-8 sm:py-12">
      <Hero
        dueDate={config.dueDate}
        photoSrc={birth ? birth.photoSrc : config.heroPhotoSrc}
        babyName={birth ? birth.babyName : null}
        bornAt={birth ? birth.actualBirthAt : null}
      />

      {birth ? (
        <BornView birth={birth} />
      ) : (
        <PredictionApp
          lockTime={config.lockTime}
          initiallyLocked={initiallyLocked}
          initialEmail={initialEmail}
        />
      )}

      <footer className="flex flex-col items-center gap-3 pb-4 text-center">
        <Donate />
        <p className="text-xs text-slate-500">Can&apos;t wait to meet you, little Doylie 💙</p>
      </footer>
    </main>
  );
}
