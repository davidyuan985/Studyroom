import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function CourseHomeLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Skeleton className="h-5 w-32" />
      <div className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-14 w-14 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="mt-3 h-4 w-2/3" />
          </div>
        </div>
        <Skeleton className="mt-5 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-3/4" />
      </div>
      <CardSkeleton lines={3} />
      <CardSkeleton lines={3} />
    </div>
  );
}
