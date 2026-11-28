const SkeletonCard = () => (
  <div className="card overflow-hidden animate-pulse">
    <div className="h-40 bg-slate-200" />
    <div className="p-4 space-y-3">
      <div className="h-4 bg-slate-200 rounded w-4/5" />
      <div className="h-3 bg-slate-200 rounded w-full" />
      <div className="h-3 bg-slate-200 rounded w-2/3" />
      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <div className="h-5 bg-slate-200 rounded w-14" />
        <div className="h-8 bg-slate-200 rounded w-24" />
      </div>
    </div>
  </div>
);

export default SkeletonCard;

