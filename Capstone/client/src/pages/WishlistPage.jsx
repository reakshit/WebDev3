import { Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';

export default function WishlistPage() {
  const { wishlist, cartLoading } = useCart();

  if (cartLoading) return <LoadingState message="Loading your saved items..." fullScreen />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-sand/50 pb-5 dark:border-taupe/35">
        <h1 className="text-3xl font-extrabold text-espresso dark:text-cream">Saved Wishlist</h1>
        <p className="mt-1 text-sm text-taupe dark:text-sand/75">
          {wishlist.length} product{wishlist.length === 1 ? '' : 's'} saved for later
        </p>
      </div>

      <div className="mt-8">
        {wishlist.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart icon on any product to save it here for quick access."
            actionLabel="Discover Products"
            actionTo="/products"
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {wishlist.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
