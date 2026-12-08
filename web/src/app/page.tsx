import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-black text-white font-mono">
      <main className="flex flex-col items-center gap-6 px-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-[#22FF88]">RunD</h1>
        <p className="max-w-md text-sm text-zinc-400">
          Turn your Android phone into a node on the RunD network.
        </p>
        <Link
          href="/add-phone"
          className="rounded-md bg-[#22FF88] px-6 py-3 text-sm font-semibold text-black transition hover:bg-[#1edc77]"
        >
          + Add phone
        </Link>
      </main>
    </div>
  );
}
