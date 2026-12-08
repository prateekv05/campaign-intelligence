// "No data" state (docs/UX.md): shown when no month has a previous month to compare with.
export function NoData({ title, issues }: { title: string; issues: number }) {
  return (
    <div className="space-y-2">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p>No data: at least two consecutive months of ad spend are needed to compare. Check the CSV files in the data folder.</p>
      {issues > 0 && <p className="text-sm">{issues} validation issue(s) were found when loading.</p>}
    </div>
  );
}
