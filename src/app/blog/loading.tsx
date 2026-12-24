export default function BlogLoading() {
  return (
    <section className="animate-pulse" aria-busy="true">
      <div className="h-9 w-40 rounded bg-slate-200" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {["first", "second", "third"].map((card) => (
          <div key={card} className="space-y-3 rounded border border-slate-200 p-4">
            <div className="h-5 w-3/4 rounded bg-slate-200" />
            <div className="h-4 w-full rounded bg-slate-200" />
            <div className="h-4 w-5/6 rounded bg-slate-200" />
            <div className="h-3 w-1/3 rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </section>
  );
}
