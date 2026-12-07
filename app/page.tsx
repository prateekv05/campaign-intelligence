import Link from "next/link";

const GIVES = [
  ["What changed", "This month's numbers next to last month's."],
  ["Likely contributors", "Which steps contributed to the change, with the records behind them."],
  ["What is unknown", "Gaps the data can't fill, such as leads with no recorded status."],
  ["A client draft", "A plain explanation you can edit and approve."],
  ["One experiment", "A single test to run next."],
];

const TRUST = [
  "Code does all the math. The AI never calculates.",
  "The AI only words the explanation, and the tool works without it.",
  "Numbers in the AI's wording are checked against the calculated ones.",
  "Nothing is sent or changed without your approval.",
];

const LIMITS = [
  "It has not been tested with real users.",
  "All the data is made up.",
  "It cannot prove what caused a change.",
  "The number check is partial: it can miss a correct number used wrongly.",
];

function TryIt() {
  return <Link href="/why" className="btn-primary inline-block px-6 py-2 font-semibold">Try it →</Link>;
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="card space-y-2">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="list-disc space-y-1 pl-5">{items.map((t) => <li key={t}>{t}</li>)}</ul>
    </section>
  );
}

// Landing page for someone arriving cold. Static: it loads no data and calls no model.
export default function Landing() {
  return (
    <div className="space-y-4">
      <header className="space-y-4 py-10 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Why did cost per sale change?</h1>
        <p className="text-lg text-slate-600">A tool that helps explain a car dealer&apos;s advertising results.</p>
        <TryIt />
      </header>
      <section className="card space-y-2">
        <h2 className="text-xl font-bold">The question</h2>
        <p>Cost per sale is the money spent on advertising divided by the cars sold from it.</p>
        <p>When it moves, the answer is spread across ad, customer and sales records, and it is easy to blame the wrong thing.</p>
      </section>
      <section className="card space-y-2">
        <h2 className="text-xl font-bold">What you get</h2>
        <dl className="space-y-2">
          {GIVES.map(([term, text]) => (
            <div key={term}>
              <dt className="font-semibold">{term}</dt>
              <dd className="text-slate-600">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <List title="Why trust it" items={TRUST} />
      <List title="What it can't do" items={LIMITS} />
      <div className="py-6 text-center"><TryIt /></div>
    </div>
  );
}
