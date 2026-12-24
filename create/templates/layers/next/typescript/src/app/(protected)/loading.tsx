import PageSkeleton from "../../components/skeletons/common/PageSkeleton";

export default function ProtectedLoading() {
  return (
    <div className="p-4 md:p-6" aria-busy="true" aria-label="Loading page">
      <PageSkeleton />
    </div>
  );
}
