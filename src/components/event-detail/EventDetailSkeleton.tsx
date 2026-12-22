export function EventDetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-10"
      role="status"
      aria-label="Loading event"
    >
      <div className="mb-5 h-4 w-64 animate-pulse rounded bg-(--es-track)" />
      <div className="h-[200px] animate-pulse rounded-[18px] bg-(--es-track) sm:h-[300px]" />
      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <div className="h-6 w-40 animate-pulse rounded bg-(--es-track)" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-(--es-track)" />
          <div className="h-16 animate-pulse rounded-[14px] bg-(--es-track)" />
          <div className="h-40 animate-pulse rounded-[14px] bg-(--es-track)" />
        </div>
        <div className="h-72 animate-pulse rounded-[14px] bg-(--es-track)" />
      </div>
    </div>
  );
}
