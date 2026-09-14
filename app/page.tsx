import { config } from "@/src/config";
import { Hero } from "./components/Hero";
import { PredictionApp } from "./components/PredictionApp";
import { BornView } from "./components/BornView";
import { Donate } from "./components/Donate";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const birth = config.birth;
  // `?t=<token>` is the personal edit link from the confirmation email.
  const requestedToken = (await searchParams).t;
  const initialToken = typeof requestedToken === "string" ? requestedToken.slice(0, 100) : "";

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
        <BornView birth={birth} viewerToken={initialToken} />
      ) : (
        <PredictionApp
          lockTime={config.lockTime}
          initiallyLocked={initiallyLocked}
          initialToken={initialToken}
        />
      )}

      <footer className="flex flex-col items-center gap-3 pb-4 text-center">
        <Donate />
        <p className="text-xs text-slate-500">
          {birth
            ? "Thanks for guessing along with us 💙"
            : "Can't wait to meet you, little Doylie 💙"}
        </p>
      </footer>
    </main>
  );
}
