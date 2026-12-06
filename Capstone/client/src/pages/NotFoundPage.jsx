import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-wheat/65 text-espresso dark:bg-[#2b2223] dark:text-wheat">
        <Compass className="h-8 w-8" />
      </div>
      <h1 className="mt-6 text-4xl font-extrabold text-espresso dark:text-cream">
        404 — Page Not Found
      </h1>
      <p className="mt-2 text-sm text-taupe dark:text-sand/75">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">
          Go Home
        </Link>
        <Link to="/products" className="btn-secondary">
          Browse Shop
        </Link>
      </div>
    </div>
  );
}
