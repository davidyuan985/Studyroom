import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function TopicDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8 sm:px-6 sm:py-10">
      <Skeleton className="h-5 w-32" />
      <div className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-7">
        <div className="flex gap-2">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="mt-4 h-8 w-3/4" />
        <div className="mt-4 flex items-center gap-2">
          <Skeleton className="h-7 w-7 rounded-full" />
          <Skeleton className="h-4 w-36" />
        </div>
        <div className="mt-5 space-y-2.5 border-t border-line/70 pt-5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      <CardSkeleton lines={2} />
    </div>
  );
}
