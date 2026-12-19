import { FeaturedSkeleton } from "@/components/skeletons/FeaturedSkeleton";
import { SkeletonGrid } from "@/components/skeletons/CardSkeleton";

export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      <FeaturedSkeleton />
      <SkeletonGrid count={6} />
    </div>
  );
}