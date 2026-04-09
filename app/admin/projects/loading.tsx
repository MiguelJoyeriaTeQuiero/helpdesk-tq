export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
      <div className="h-7 w-36 bg-slate-200 rounded-lg" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
            <div className="h-4 w-32 bg-slate-200 rounded mb-4" />
            {[...Array(3)].map((_, j) => (
              <div key={j} className="h-9 bg-slate-100 rounded-lg mb-2" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
