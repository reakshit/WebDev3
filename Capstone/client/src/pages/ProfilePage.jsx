import { useEffect, useState } from 'react';
import { User, MapPin, Lock, Plus, Trash2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import ConfirmModal from '../components/ConfirmModal';
import LoadingState from '../components/LoadingState';

const EMPTY_ADDRESS = {
  label: 'Home',
  fullName: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    avatarUrl: user?.avatarUrl || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState(null);

  const loadAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const res = await authService.getAddresses();
      setAddresses(res.addresses || []);
    } catch {
      setAddresses([]);
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile(profileForm);
      updateUser(res.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      toast.error(err.message || 'Password change failed.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      await authService.createAddress(addressForm);
      setAddressForm(EMPTY_ADDRESS);
      setShowAddForm(false);
      await loadAddresses();
      toast.success('Address added.');
    } catch (err) {
      toast.error(err.message || 'Could not save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await authService.setDefaultAddress(id);
      await loadAddresses();
      toast.success('Default address updated.');
    } catch (err) {
      toast.error(err.message || 'Failed to set default address.');
    }
  };

  const handleDeleteAddress = async () => {
    if (!addressToDelete) return;
    try {
      await authService.deleteAddress(addressToDelete._id);
      await loadAddresses();
      toast.success('Address deleted.');
    } catch (err) {
      toast.error(err.message || 'Could not delete address.');
    } finally {
      setAddressToDelete(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-sand/50 pb-5 dark:border-taupe/35">
        <h1 className="text-3xl font-extrabold text-espresso dark:text-cream">
          Account &amp; Saved Addresses
        </h1>
        <p className="mt-1 text-sm text-taupe dark:text-sand/75">
          Signed in as <strong className="text-espresso dark:text-cream">{user?.email}</strong> (
          {user?.role})
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-espresso dark:text-cream">
              <User className="h-5 w-5 text-roseaccent dark:text-wheat" />
              Profile Details
            </h2>
            <form onSubmit={handleProfileSave} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="input-field mt-1"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
              <button type="submit" disabled={savingProfile} className="btn-primary">
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-espresso dark:text-cream">
              <Lock className="h-5 w-5 text-roseaccent dark:text-wheat" />
              Change Password
            </h2>
            <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                  Current Password
                </label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                  className="input-field mt-1"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                  New Password
                </label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                  }
                  className="input-field mt-1"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                  }
                  className="input-field mt-1"
                  required
                />
              </div>
              <button type="submit" disabled={savingPassword} className="btn-secondary">
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </section>
        </div>

        <section className="card h-fit p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-espresso dark:text-cream">
              <MapPin className="h-5 w-5 text-roseaccent dark:text-wheat" />
              Saved Delivery Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="btn-secondary py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddForm ? 'Cancel' : 'Add Address'}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddAddress}
              className="mt-4 space-y-3 rounded-xl border border-sand/60 bg-wheat/20 p-4 dark:border-taupe/40 dark:bg-night/60"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Label (Home, Office)"
                  value={addressForm.label}
                  onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                  className="input-field"
                  required
                />
                <input
                  type="text"
                  placeholder="Recipient Full Name"
                  value={addressForm.fullName}
                  onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                  className="input-field"
                  required
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={addressForm.phone}
                  onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                  className="input-field"
                  required
                />
                <input
                  type="text"
                  placeholder="Country"
                  value={addressForm.country}
                  onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })}
                  className="input-field"
                  required
                />
                <input
                  type="text"
                  placeholder="Street Address"
                  value={addressForm.street}
                  onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                  className="input-field sm:col-span-2"
                  required
                />
                <input
                  type="text"
                  placeholder="City"
                  value={addressForm.city}
                  onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                  className="input-field"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="State"
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    className="input-field"
                    required
                  />
                  <input
                    type="text"
                    placeholder="PIN Code"
                    value={addressForm.postalCode}
                    onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-espresso/85 dark:text-cream/85">
                <input
                  type="checkbox"
                  checked={addressForm.isDefault}
                  onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                  className="h-4 w-4 rounded border-sand accent-taupe dark:border-taupe/50 dark:bg-night dark:accent-roseaccent"
                />
                Set as default delivery address
              </label>
              <button type="submit" disabled={savingAddress} className="btn-primary">
                {savingAddress ? 'Saving...' : 'Save Address'}
              </button>
            </form>
          )}

          <div className="mt-5 space-y-3">
            {loadingAddresses ? (
              <LoadingState message="Loading addresses..." />
            ) : addresses.length === 0 ? (
              <p className="text-sm text-taupe dark:text-sand/75">
                No saved addresses yet. Add one above for faster checkout.
              </p>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr._id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-sand/60 p-4 dark:border-taupe/40"
                >
                  <div className="text-xs leading-relaxed text-taupe dark:text-sand/80">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-espresso dark:text-cream">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="rounded-full bg-tea px-2 py-0.5 text-[10px] font-bold text-espresso dark:bg-tea/20 dark:text-tea">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-semibold text-espresso dark:text-cream">
                      {addr.fullName}
                    </p>
                    <p>{addr.street}</p>
                    <p>
                      {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                    </p>
                    <p className="text-taupe/80 dark:text-sand/60">{addr.phone}</p>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr._id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-wheat/55 px-2.5 py-1 text-xs font-semibold text-espresso hover:bg-wheat dark:bg-night/70 dark:text-sand dark:hover:bg-taupe/40"
                      >
                        <Check className="h-3 w-3" />
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAddressToDelete(addr)}
                      className="rounded-lg p-1.5 text-taupe hover:bg-roseaccent/15 hover:text-[#7c2e33] dark:hover:bg-roseaccent/20 dark:hover:text-roseaccent"
                      aria-label="Delete address"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(addressToDelete)}
        title="Delete saved address?"
        message={`Remove "${addressToDelete?.label}" (${addressToDelete?.street}) from your saved addresses?`}
        confirmLabel="Delete"
        onConfirm={handleDeleteAddress}
        onCancel={() => setAddressToDelete(null)}
      />
    </div>
  );
}
