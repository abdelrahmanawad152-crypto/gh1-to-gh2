export default function DocsLoading() {
  return (
    <main
      id="main-content"
      aria-busy="true"
      aria-label="Loading Grasshopper 2 Documentation Archive"
      className="drafting-plane min-h-screen overflow-x-clip px-4 sm:px-6 pt-20 md:pt-24 pb-24 md:pb-28 md:px-12"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#141517]/12 pb-8">
          <div className="w-full max-w-3xl space-y-3">
            <div className="h-3.5 w-64 rounded-full bg-[#059669]/20 motion-safe:animate-pulse" />
            <div className="h-11 w-72 sm:w-96 rounded-2xl bg-[#141517]/10 motion-safe:animate-pulse" />
            <div className="h-4 w-full max-w-xl rounded-full bg-[#141517]/8 motion-safe:animate-pulse" />
          </div>
          <div className="h-8 w-36 rounded-xl bg-[#141517]/8 motion-safe:animate-pulse" />
        </header>

        <section className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="h-11 w-full md:max-w-lg rounded-full border border-[#141517]/10 bg-white/80 motion-safe:animate-pulse" />
            <div className="h-5 w-32 rounded-full bg-[#141517]/8 motion-safe:animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            {[112, 98, 92, 96].map((w, idx) => (
              <div
                key={idx}
                style={{ width: w }}
                className="h-8 shrink-0 rounded-full border border-[#141517]/10 bg-white/75 motion-safe:animate-pulse"
              />
            ))}
          </div>
        </section>

        <div className="divide-y divide-[#141517]/10 border-y border-[#141517]/14 bg-[#F4F3EE]">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-14 rounded-full bg-[#059669]/15 motion-safe:animate-pulse" />
                  <div className="h-5 w-48 sm:w-64 rounded-lg bg-[#141517]/10 motion-safe:animate-pulse" />
                </div>
                <div className="h-3.5 w-full max-w-2xl rounded-full bg-[#141517]/7 motion-safe:animate-pulse" />
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <div className="h-7 w-24 rounded-full bg-[#059669]/12 motion-safe:animate-pulse" />
                <div className="h-7 w-20 rounded-full bg-[#141517]/8 motion-safe:animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
