import { Countdown } from "./Countdown";
import { HeroPhoto } from "./HeroPhoto";
import { formatSastFull } from "../lib/time";

type HeroProps = {
  dueDate: string;
  photoSrc: string;
  /** Set once the baby is born, flips the hero into reveal mode. */
  babyName: string | null;
  bornAt: number | null;
};

export function Hero({ dueDate, photoSrc, babyName, bornAt }: HeroProps) {
  const born = babyName !== null && bornAt !== null;

  return (
    <header className="flex flex-col items-center gap-4 text-center">
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-800 sm:text-5xl">
        <span aria-hidden>💙</span> Baby Doyle <span aria-hidden>💙</span>
      </h1>

      {born ? (
        <>
          <p className="text-lg font-semibold text-baby-600">He&apos;s here! Meet…</p>
          <HeroPhoto src={photoSrc} alt={babyName} fallbackEmoji="👶" />
          <p className="text-3xl font-extrabold text-slate-800">
            <span aria-hidden>🎉</span> {babyName} <span aria-hidden>🎉</span>
          </p>
          <p className="text-sm font-medium text-slate-500">Born {formatSastFull(bornAt)}</p>
        </>
      ) : (
        <>
          <HeroPhoto src={photoSrc} alt="Caitlyn" fallbackEmoji="🤰" />
          <p className="max-w-sm text-base text-slate-600">
            A little boy is on his way.
            <br />
            Take a guess at when he&apos;ll show up.
            <br />
            His name is staying secret until the big day <span aria-hidden>🤫</span>
          </p>
          <Countdown dueDate={dueDate} />
        </>
      )}
    </header>
  );
}
