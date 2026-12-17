const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "MyApp";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <p className="font-semibold text-slate-700">{APP_NAME}</p>
        <p>&copy; {new Date().getFullYear()} {APP_NAME}. Built with Next.js starter.</p>
      </div>
    </footer>
  );
}
