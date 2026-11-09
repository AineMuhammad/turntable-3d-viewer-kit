import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="content" className="relative mx-auto grid max-w-xl place-items-center px-4 py-28 text-center">
      <p className="text-gradient font-mono text-7xl font-semibold tracking-tighter">404</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-fg-muted">The page you are looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className="btn-primary mt-8 inline-flex min-h-11 items-center rounded-full px-6 font-medium">
        Back to home
      </Link>
    </main>
  );
}
