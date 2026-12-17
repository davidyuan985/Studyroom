import { Skeleton } from "@/components/ui/skeleton";

export default function ResourceReaderLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-8 pb-24 sm:px-6 sm:py-10 lg:pb-10">
      <Skeleton className="h-5 w-28" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="min-w-0 space-y-5">
          <div className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="mt-4 h-8 w-3/4" />
            <div className="mt-4 flex gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-5 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
          <div className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5 shadow-sm">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="mt-3 h-20 w-full rounded-xl" />
          <Skeleton className="mt-3 h-10 w-full rounded-xl" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-4/5" />
        </div>
      </div>
    </div>
  );
}
