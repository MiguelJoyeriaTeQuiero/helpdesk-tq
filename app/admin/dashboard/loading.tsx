export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
      {/* Header */}
      <div className="h-8 w-48 bg-slate-200 rounded-lg" />

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
            <div className="h-3 w-20 bg-slate-200 rounded mb-3" />
            <div className="h-8 w-14 bg-slate-200 rounded" />
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 h-56" />
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 h-56" />
      </div>

      {/* Projects */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
        <div className="h-4 w-32 bg-slate-200 rounded mb-4" />
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-8 bg-slate-100 rounded-lg mb-2" />
        ))}
      </div>
    </div>
  );
}
