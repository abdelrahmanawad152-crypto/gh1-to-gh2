export default function RosettaLoading() {
  return (
    <main
      id="main-content"
      aria-busy="true"
      aria-label="Loading GH1 to GH2 Rosetta Stone"
      className="min-h-screen overflow-x-clip bg-[#F4F3EE] px-4 sm:px-6 md:px-10 lg:px-12 pt-20 md:pt-24 pb-24 md:pb-28"
    >
      <div className="mx-auto max-w-6xl space-y-6 md:space-y-7">
        <header className="flex flex-col gap-5 border-b border-[rgba(20,21,23,0.08)] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="h-3.5 w-60 rounded-full bg-[#059669]/20 motion-safe:animate-pulse" />
            <div className="h-10 w-72 sm:w-96 rounded-2xl bg-[#141517]/10 motion-safe:animate-pulse" />
            <div className="h-4 w-72 sm:w-[420px] rounded-full bg-[#141517]/8 motion-safe:animate-pulse" />
          </div>
          <div className="h-[68px] w-full rounded-2xl border border-[rgba(20,21,23,0.08)] bg-[#FAF9F5] lg:w-[330px] motion-safe:animate-pulse" />
        </header>

        <section className="liquid-glass-panel rounded-[22px] p-3 space-y-2.5">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="h-10 flex-1 rounded-full bg-[#FAF9F5] motion-safe:animate-pulse" />
            <div className="flex items-center gap-2">
              <div className="h-9 w-32 rounded-full bg-[#FAF9F5] motion-safe:animate-pulse" />
              <div className="h-9 w-44 rounded-full bg-[#EAE8E1] motion-safe:animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 overflow-hidden">
            {[72, 128, 108, 118, 96, 112].map((w, idx) => (
              <div
                key={idx}
                style={{ width: w }}
                className="h-7 shrink-0 rounded-full bg-[#FAF9F5] motion-safe:animate-pulse"
              />
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-[20px] border border-[rgba(20,21,23,0.08)] bg-[#FAF9F5] p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-32 rounded-full bg-[#141517]/10 motion-safe:animate-pulse" />
                <div className="h-6 w-20 rounded-full bg-[#059669]/12 motion-safe:animate-pulse" />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="h-14 rounded-xl bg-[#D97706]/8 motion-safe:animate-pulse" />
                <div className="h-14 rounded-xl bg-[#059669]/10 motion-safe:animate-pulse" />
              </div>
              <div className="h-10 rounded-xl bg-[#F4F3EE] motion-safe:animate-pulse" />
              <div className="h-12 rounded-lg bg-[#141517]/6 motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
