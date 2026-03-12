export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white py-12 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          © {new Date().getFullYear()} PradsBlog. All rights reserved.
        </p>
        <div className="flex gap-4 text-sm text-zinc-500 dark:text-zinc-400">
          <a href="#" className="hover:text-zinc-900 dark:hover:text-zinc-50">Twitter</a>
          <a href="#" className="hover:text-zinc-900 dark:hover:text-zinc-50">GitHub</a>
          <a href="#" className="hover:text-zinc-900 dark:hover:text-zinc-50">LinkedIn</a>
        </div>
      </div>
    </footer>
  );
}
