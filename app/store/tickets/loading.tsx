export default function Loading() {
  return (
    <div className="max-w-3xl mx-auto space-y-4 animate-pulse">
      <div className="h-7 w-40 bg-slate-200 rounded-lg" />
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
            <div>
              <div className="h-4 w-52 bg-slate-200 rounded mb-1.5" />
              <div className="h-3 w-28 bg-slate-100 rounded" />
            </div>
            <div className="flex gap-2">
              <div className="h-5 w-14 bg-slate-200 rounded-full" />
              <div className="h-5 w-16 bg-slate-200 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
