import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Plus,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldAlert,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import { orderService } from '../services/orderService';
import { useCart } from '../context/CartContext';
import LoadingState from '../components/LoadingState';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/formatters';

const INITIAL_ADDR = {
  label: 'Home',
  fullName: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: true,
};

export default function CheckoutPage() {
  const { cart, cartLoading, refreshCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState(INITIAL_ADDR);
  const [savingAddress, setSavingAddress] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('SandboxCard');
  const [simulateOutcome, setSimulateOutcome] = useState('success');
  const [paymentFailureBanner, setPaymentFailureBanner] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      try {
        const res = await authService.getAddresses();
        if (active) {
          const list = res.addresses || [];
          setAddresses(list);
          const defaultAddr = list.find((a) => a.isDefault) || list[0];
          if (defaultAddr) setSelectedAddressId(defaultAddr._id);
          else setShowNewAddressForm(true);
        }
      } catch {
        // handled cleanly
      } finally {
        if (active) setLoadingAddresses(false);
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, []);

  if (cartLoading || loadingAddresses) {
    return <LoadingState message="Preparing checkout..." fullScreen />;
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-espresso dark:text-cream">Your cart is empty</h2>
        <p className="mt-2 text-sm text-taupe dark:text-sand/75">
          Add products to your cart before proceeding to checkout.
        </p>
        <Link to="/products" className="btn-primary mt-6">
          Browse Storefront
        </Link>
      </div>
    );
  }

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      const res = await authService.createAddress(newAddress);
      const created = res.address;
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created._id);
      setShowNewAddressForm(false);
      setNewAddress(INITIAL_ADDR);
      toast.success('Delivery address saved.');
    } catch (err) {
      toast.error(err.message || 'Could not save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select or add a delivery address.');
      return;
    }

    setPaymentFailureBanner('');
    setPlacingOrder(true);
    try {
      const res = await orderService.createOrder({
        addressId: selectedAddressId,
        paymentMethod,
        simulateOutcome: paymentMethod === 'COD' ? 'success' : simulateOutcome,
      });
      await refreshCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${res.order._id}/confirmation`, { state: { order: res.order } });
    } catch (err) {
      if (err.status === 402) {
        setPaymentFailureBanner(err.message);
        toast.error('Mock payment declined.');
      } else {
        toast.error(err.message || 'Failed to place order.');
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  const { totals } = cart;

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-sand/50 pb-5 dark:border-taupe/35 sm:flex-row sm:items-center">
        <h1 className="text-3xl font-extrabold text-espresso dark:text-cream">Checkout</h1>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Link to="/cart" className="text-taupe hover:text-espresso dark:text-sand/75 dark:hover:text-cream">
            1. Bag
          </Link>
          <span className="text-sand dark:text-taupe">/</span>
          <span className="rounded-full bg-taupe px-3 py-1 text-white dark:bg-roseaccent dark:text-night">
            2. Address &amp; Payment
          </span>
          <span className="text-sand dark:text-taupe">/</span>
          <span className="text-taupe/70 dark:text-sand/55">3. Confirmation</span>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-8">
          <section className="card p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-espresso dark:text-cream">
                <MapPin className="h-5 w-5 text-roseaccent dark:text-wheat" />
                1. Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddressForm((prev) => !prev)}
                className="inline-flex items-center gap-1 text-sm font-semibold text-espresso hover:text-roseaccent dark:text-wheat dark:hover:text-tea"
              >
                <Plus className="h-4 w-4" />
                {showNewAddressForm ? 'Cancel' : 'Add New Address'}
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={`cursor-pointer rounded-xl border p-4 transition ${
                      selectedAddressId === addr._id
                        ? 'border-taupe bg-wheat/30 ring-2 ring-taupe/15 dark:border-roseaccent dark:bg-roseaccent/10 dark:ring-roseaccent/25'
                        : 'border-sand/60 hover:border-taupe/60 dark:border-taupe/40 dark:hover:border-sand/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="deliveryAddress"
                          checked={selectedAddressId === addr._id}
                          onChange={() => setSelectedAddressId(addr._id)}
                          className="h-4 w-4 accent-taupe focus:ring-taupe dark:accent-roseaccent"
                        />
                        <span className="text-sm font-bold text-espresso dark:text-cream">
                          {addr.label}
                        </span>
                      </div>
                      {addr.isDefault && (
                        <span className="rounded-full bg-tea px-2 py-0.5 text-[10px] font-semibold text-espresso dark:bg-tea/20 dark:text-tea">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="mt-2 pl-6 text-xs leading-relaxed text-taupe dark:text-sand/80">
                      <p className="font-semibold text-espresso dark:text-cream">
                        {addr.fullName}
                      </p>
                      <p>{addr.street}</p>
                      <p>
                        {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p>{addr.country}</p>
                      <p className="mt-1 text-taupe/80 dark:text-sand/60">{addr.phone}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {showNewAddressForm && (
              <form
                onSubmit={handleSaveNewAddress}
                className="mt-5 space-y-4 rounded-xl border border-sand/60 bg-wheat/20 p-4 dark:border-taupe/40 dark:bg-night/60"
              >
                <h3 className="text-sm font-bold text-espresso dark:text-cream">
                  New Delivery Address
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-espresso/85 dark:text-cream/85">Address Label</label>
                    <input
                      type="text"
                      value={newAddress.label}
                      onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                      placeholder="Home / Office"
                      className="input-field mt-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-espresso/85 dark:text-cream/85">Recipient Name</label>
                    <input
                      type="text"
                      value={newAddress.fullName}
                      onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                      placeholder="Full name"
                      className="input-field mt-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-espresso/85 dark:text-cream/85">Phone</label>
                    <input
                      type="text"
                      value={newAddress.phone}
                      onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="input-field mt-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-espresso/85 dark:text-cream/85">Country</label>
                    <input
                      type="text"
                      value={newAddress.country}
                      onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                      className="input-field mt-1"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-espresso/85 dark:text-cream/85">Street Address</label>
                    <input
                      type="text"
                      value={newAddress.street}
                      onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                      placeholder="42 MG Road, Indiranagar"
                      className="input-field mt-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-espresso/85 dark:text-cream/85">City</label>
                    <input
                      type="text"
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      className="input-field mt-1"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-espresso/85 dark:text-cream/85">State</label>
                      <input
                        type="text"
                        value={newAddress.state}
                        onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                        className="input-field mt-1"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-espresso/85 dark:text-cream/85">PIN Code</label>
                      <input
                        type="text"
                        value={newAddress.postalCode}
                        onChange={(e) =>
                          setNewAddress({ ...newAddress, postalCode: e.target.value })
                        }
                        className="input-field mt-1"
                        required
                      />
                    </div>
                  </div>
                </div>
                <button type="submit" disabled={savingAddress} className="btn-primary">
                  {savingAddress ? 'Saving...' : 'Save Address'}
                </button>
              </form>
            )}
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-espresso dark:text-cream">
              <CreditCard className="h-5 w-5 text-roseaccent dark:text-wheat" />
              2. Sandbox Payment Simulation
            </h2>

            <div className="mt-3 flex items-start gap-3 rounded-xl border border-sand/80 bg-wheat/45 p-3.5 text-xs text-espresso dark:border-wheat/30 dark:bg-wheat/10 dark:text-wheat">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-taupe dark:text-wheat" />
              <p>
                <strong>Demo Sandbox Mode:</strong> This is a simulated payment gateway for
                academic evaluation. Never enter real credit card numbers or banking credentials.
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: 'SandboxCard',
                  label: 'Mock RuPay / Card',
                  desc: 'Instant sandbox auth',
                  icon: CreditCard,
                },
                {
                  id: 'SandboxUPI',
                  label: 'Mock UPI (GPay / PhonePe)',
                  desc: 'Simulated instant UPI pay',
                  icon: Smartphone,
                },
                {
                  id: 'COD',
                  label: 'Cash on Delivery',
                  desc: 'Pay upon arrival',
                  icon: Banknote,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(opt.id);
                      setPaymentFailureBanner('');
                    }}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-taupe bg-wheat/30 ring-2 ring-taupe/15 dark:border-roseaccent dark:bg-roseaccent/10 dark:ring-roseaccent/25'
                        : 'border-sand/60 hover:border-taupe/60 dark:border-taupe/40 dark:hover:border-sand/50'
                    }`}
                  >
                    <Icon className="h-5 w-5 text-taupe dark:text-wheat" />
                    <span className="mt-2 text-sm font-bold text-espresso dark:text-cream">
                      {opt.label}
                    </span>
                    <span className="text-xs text-taupe dark:text-sand/75">{opt.desc}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod !== 'COD' && (
              <div className="mt-5 rounded-xl border border-sand/60 bg-wheat/20 p-4 dark:border-taupe/40 dark:bg-night/60">
                <p className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                  Test Payment Outcome (Demo Control)
                </p>
                <div className="mt-2.5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setSimulateOutcome('success')}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      simulateOutcome === 'success'
                        ? 'border-taupe bg-tea/75 text-espresso dark:border-tea dark:bg-tea/20 dark:text-tea'
                        : 'border-sand bg-white text-espresso/80 dark:border-taupe/50 dark:bg-[#2b2223] dark:text-sand'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Simulate Approved Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulateOutcome('fail')}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      simulateOutcome === 'fail'
                        ? 'border-roseaccent bg-roseaccent/20 text-[#7c2e33] dark:border-roseaccent dark:bg-roseaccent/20 dark:text-roseaccent'
                        : 'border-sand bg-white text-espresso/80 dark:border-taupe/50 dark:bg-[#2b2223] dark:text-sand'
                    }`}
                  >
                    <XCircle className="h-4 w-4" />
                    Simulate Declined Payment
                  </button>
                </div>
              </div>
            )}

            {paymentFailureBanner && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-roseaccent/60 bg-roseaccent/15 p-4 text-sm text-[#7c2e33] dark:border-roseaccent/40 dark:bg-roseaccent/20 dark:text-roseaccent">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-roseaccent" />
                <div>
                  <p className="font-bold">Mock Payment Result: Declined</p>
                  <p className="mt-0.5 text-xs">{paymentFailureBanner}</p>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-28">
          <h2 className="text-lg font-bold text-espresso dark:text-cream">Order Review</h2>

          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <div key={item._id} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3">
                  <img
                    src={item.product.images?.[0] || FALLBACK_IMAGE}
                    alt={item.product.name}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="h-12 w-12 rounded-lg bg-wheat/30 object-cover dark:bg-night/60"
                  />
                  <div>
                    <p className="line-clamp-1 font-semibold text-espresso dark:text-cream">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-taupe dark:text-sand/75">
                      Qty {item.quantity}
                      {item.selectedSize ? ` • ${item.selectedSize}` : ''}
                      {item.selectedColor ? ` • ${item.selectedColor}` : ''}
                    </p>
                  </div>
                </div>
                <span className="price-tabular font-bold text-espresso dark:text-cream">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-sand/50 pt-4 text-sm dark:border-taupe/35">
            <div className="flex justify-between text-taupe dark:text-sand/80">
              <span>Subtotal</span>
              <span className="price-tabular font-semibold text-espresso dark:text-cream">
                {formatCurrency(totals.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-taupe dark:text-sand/80">
              <span>Shipping</span>
              <span className="price-tabular font-semibold text-espresso dark:text-cream">
                {totals.shippingFee === 0 ? 'Free' : formatCurrency(totals.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-taupe dark:text-sand/80">
              <span>GST (18%)</span>
              <span className="price-tabular font-semibold text-espresso dark:text-cream">
                {formatCurrency(totals.tax)}
              </span>
            </div>
            <div className="price-tabular flex justify-between border-t border-sand/50 pt-3 text-base font-extrabold text-espresso dark:border-taupe/35 dark:text-cream">
              <span>Grand Total</span>
              <span>{formatCurrency(totals.grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={placingOrder || !selectedAddressId}
            className="btn-primary w-full py-3.5"
          >
            {placingOrder
              ? 'Processing Order...'
              : paymentMethod === 'COD'
              ? `Place COD Order (${formatCurrency(totals.grandTotal)})`
              : `Complete Mock Payment (${formatCurrency(totals.grandTotal)})`}
          </button>
        </aside>
      </div>
    </div>
  );
}
