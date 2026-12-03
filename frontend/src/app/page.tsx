import Link from "next/link";
import { Ticket, ListChecks, Send, ShieldCheck, Star, Vote, Trophy, Check } from "lucide-react";
import { Bubble, Logo, PodiumIllustration } from "@/components/brand";

const STEPS = [
  { Icon: Ticket, title: "Enter your code", text: "Use the voucher you were given. No account needed." },
  { Icon: ListChecks, title: "Pick your favourites", text: "Choose a nominee in each category on one page." },
  { Icon: Send, title: "Submit once", text: "Your ballot is final and your code can't be reused." },
];

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="wash" style={{ height: 560 }} />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <div className="hidden md:block">
          <Bubble Icon={Star} className="h-8 w-8 bg-sky/15 text-sky-text [animation-delay:.6s]" />
        </div>
        <Link href="/admin/login" className="btn btn-ghost btn-sm">
          Admin sign in
        </Link>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-4 pt-6 pb-16 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-10">
        <div>
          <span className="chip">
            <ShieldCheck size={14} /> One voucher, one ballot
          </span>
          <h1 className="mt-6 text-[2.6rem] leading-[1.15] font-extrabold tracking-tight sm:text-6xl sm:leading-[1.12]">
            Celebrate the people who make <span className="highlight">DIGISOL</span> great.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            Cast your vote for this year&apos;s awards in under a minute, right from your phone.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/vote" className="btn btn-primary btn-lg">
              <Ticket size={20} /> Enter your voucher
            </Link>
            <div className="hidden self-center md:block sm:ml-auto lg:mr-10">
              <Bubble Icon={Vote} className="h-12 w-12 bg-sky/20 text-sky-text" />
            </div>
          </div>
        </div>

        {/* On xl the wrapper reserves a strip above and left of the card for the bubbles, so they never cover it. */}
        <div className="relative mx-auto w-full max-w-md xl:max-w-[30rem] xl:pt-16 xl:pl-12">
          <div className="hidden xl:block">
            <Bubble Icon={Trophy} className="absolute top-0 right-4 h-14 w-14 bg-gold/25 text-gold-text [animation-delay:1.2s]" />
            <Bubble Icon={Check} className="absolute top-1/2 left-0 h-9 w-9 bg-brand/10 text-brand [animation-delay:2s]" />
          </div>
          <div className="card relative w-full overflow-hidden p-6 pt-10 sm:p-8 sm:pt-12">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-sky" aria-hidden="true" />
            <PodiumIllustration />
            <p className="mt-6 text-center text-sm text-muted">Winners are revealed the moment voting closes.</p>
          </div>
        </div>
      </main>

      <section aria-label="How voting works" className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map(({ Icon, title, text }, i) => (
            <li key={title} className="card flex items-start gap-4 p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-tint text-brand">
                <Icon size={22} />
              </span>
              <div>
                <p className="font-bold">
                  <span className="mr-1.5 text-sky-text">{i + 1}.</span>
                  {title}
                </p>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <footer className="relative z-10 pb-8 text-center text-sm text-muted">© DIGISOL GROUP</footer>
    </div>
  );
}
