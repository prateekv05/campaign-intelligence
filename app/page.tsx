import Image from "next/image";
import Link from "next/link";
import { Instrument_Sans } from "next/font/google";
import { SyntheticBanner } from "@/components/SyntheticBanner";

const font = Instrument_Sans({ subsets: ["latin"] });

// Every image is a screenshot of this app, so it shows synthetic data only. Retake them if the screens change.
const FEATURES = [
  { img: "changed", title: "What changed", text: "This month's numbers next to last month's." },
  { img: "waterfall", title: "Likely contributors", text: "Which funnel steps contributed to the change." },
  { img: "unknowns", title: "What is unknown", text: "Gaps the data can't fill, stated up front." },
  { img: "draft", title: "Client draft", text: "A plain explanation you edit and approve." },
  { img: "experiment", title: "One experiment", text: "A single test to run next." },
  { img: "opportunities", title: "Opportunities", text: "Places to look, flagged by fixed rules." },
];

const TRUST = [
  { title: "Code does the math", text: "Every figure is calculated from the records. The AI never does arithmetic." },
  { title: "AI output is checked", text: "Its numbers are compared with the calculated ones. If the check fails twice, you see the calculated version." },
  { title: "You stay in charge", text: "Nothing is sent or changed without your approval." },
];

const LIMITS = [
  "It has not been tested with real users.",
  "All the data is made up.",
  "It cannot prove what caused a change.",
  "The number check is partial: it can miss a correct number used wrongly.",
];

const pill = "rounded-full px-5 py-2.5 text-sm font-semibold transition";
const primary = `${pill} bg-brand text-white shadow-sm hover:-translate-y-0.5 hover:shadow-lg`;

function Heading({ kicker, title, rest }: { kicker: string; title: string; rest: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold text-brand-light">{kicker}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {title} <span className="block text-slate-400">{rest}</span>
      </h2>
    </div>
  );
}

// Landing page for someone arriving cold. Static: it loads no data and calls no model.
export default function Landing() {
  return (
    <div className={`${font.className} min-h-screen overflow-x-clip bg-canvas`}>
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-4">
        <p className="font-bold">Campaign Copilot</p>
        <nav className="flex items-center gap-4">
          <a href="#how" className="hidden text-sm text-slate-600 hover:text-slate-900 sm:block">How it works</a>
          <Link href="/why" className={`${pill} bg-white shadow-sm hover:shadow-md`}>Open the tool</Link>
        </nav>
      </header>

      <main>
        <section className="rise px-5 pt-14 text-center sm:pt-20">
          <p className="text-sm font-semibold text-brand-light">For car dealer advertising</p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-semibold tracking-tighter text-balance sm:text-6xl">
            Why did cost per sale change? <span className="block text-slate-400">Get an answer you can check.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-slate-600">
            Cost per sale is advertising spend divided by the cars sold from it. This tool shows what moved, what is unknown and what to test next.
          </p>
          <div className="mt-8"><Link href="/why" className={primary}>Try it →</Link></div>
        </section>

        <div className="rise mx-auto mt-12 max-w-6xl px-3 [animation-delay:150ms] sm:px-5">
          <div className="rounded-3xl bg-linear-to-br from-[#cfe3da] via-[#e8e4f0] to-[#f8c9a8] p-3 shadow-xl shadow-slate-900/5 sm:p-10">
            <div className="mb-3 flex gap-2 sm:mb-6" aria-hidden>
              {[0, 1, 2].map((i) => <span key={i} className="size-3 rounded-full bg-white/80" />)}
            </div>
            <Image src="/landing/hero.png" width={2560} height={1520} priority sizes="(min-width: 1152px) 1032px, 100vw"
              alt="The Performance screen: cost per sale, headline numbers and spend by channel" className="rounded-xl shadow-2xl shadow-slate-900/20" />
          </div>
          <div className="mx-auto mt-5 w-fit"><SyntheticBanner /></div>
        </div>

        <section id="how" className="mx-auto max-w-5xl scroll-mt-6 px-5 pt-28">
          <Heading kicker="What you get" title="From a number that moved" rest="to a next step." />
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.img} className="overflow-hidden rounded-3xl border-2 border-white bg-white/60 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                <div className="mask-b-from-60% pt-5 pl-5">
                  <Image src={`/landing/${f.img}.png`} width={1280} height={800} alt="" sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                    className="aspect-16/10 rounded-tl-xl bg-white object-cover object-left-top shadow-md" />
                </div>
                <div className="p-5 pt-2">
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-5xl px-5 pt-28">
          <Heading kicker="Why trust it" title="Checked by design." rest="Approved by you." />
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {TRUST.map((t) => (
              <li key={t.title} className="rounded-3xl bg-white p-6 shadow-sm">
                <h3 className="font-semibold">{t.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{t.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-5xl px-5 pt-28">
          <Heading kicker="Limits" title="What it can't do." rest="Worth knowing first." />
          <ul className="mx-auto mt-10 max-w-xl divide-y divide-slate-200">
            {LIMITS.map((t) => <li key={t} className="py-3 text-center text-slate-600">{t}</li>)}
          </ul>
        </section>

        <section className="mx-auto max-w-5xl px-5 py-28">
          <div className="rounded-3xl bg-brand px-6 py-16 text-center text-white">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">See what moved.</h2>
            <p className="mt-3 text-white/70">No sign-up. The sample data is already loaded.</p>
            <div className="mt-8"><Link href="/why" className={`${pill} bg-white text-brand hover:shadow-lg`}>Try it →</Link></div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 px-5 py-8 text-center text-sm text-slate-500">
        Campaign Intelligence Copilot, a prototype. Summit Motors is fictional.
      </footer>
    </div>
  );
}
