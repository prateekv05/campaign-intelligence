import type { WhyReport } from "@/lib/why";

export function Unknowns({ report }: { report: WhyReport }) {
  return (
    <div className="space-y-3">
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {report.unknowns.map((u) => <li key={u.id}>{u.text}</li>)}
      </ul>
      {report.small_sample_labels.length > 0 && (
        <p className="text-sm">
          <strong>Small samples</strong> (fewer than 10 events in at least one month): {report.small_sample_labels.join(", ")}. Treat these changes as possible noise.
        </p>
      )}
    </div>
  );
}
