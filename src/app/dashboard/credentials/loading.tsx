export default function CredentialsLoading() {
  return (
    <div className="flex-1 flex flex-col w-full h-full min-h-0 px-4 sm:px-8 py-6 bg-parchment-50 animate-pulse">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-lg bg-parchment-200" />
          <div className="h-4 w-64 rounded-md bg-parchment-200/70" />
        </div>
        <div className="h-9 w-36 rounded-xl bg-parchment-200" />
      </div>
      <div className="flex-1 rounded-2xl bg-white border border-espresso-900/10 p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-9 w-72 rounded-xl bg-parchment-100" />
          <div className="h-9 w-56 rounded-xl bg-parchment-100" />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-14 rounded-xl bg-parchment-50 border border-espresso-900/5" />
          ))}
        </div>
      </div>
    </div>
  );
}
