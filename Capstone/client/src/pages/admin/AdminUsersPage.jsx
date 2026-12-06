import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from '../../components/AdminLayout';
import LoadingState from '../../components/LoadingState';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await adminService.getAllUsers();
      setUsers(res.users || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleActive = async (targetUser) => {
    try {
      const res = await adminService.toggleUserStatus(targetUser.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, isActive: res.user.isActive } : u))
      );
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message || 'Could not update user status.');
    }
  };

  return (
    <AdminLayout
      title="Users & Customers"
      subtitle="View registered accounts, purchase activity, and manage account access."
    >
      <div className="card p-5">
        {loading ? (
          <LoadingState message="Loading user accounts..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-sand/50 text-xs font-bold uppercase tracking-wider text-taupe/80 dark:border-taupe/35 dark:text-sand/60">
                  <th className="py-3 pr-4">User</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Orders</th>
                  <th className="py-3 pr-4">Total Spent</th>
                  <th className="py-3 pr-4">Joined</th>
                  <th className="py-3 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/35 dark:divide-taupe/25">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-wheat/20 dark:hover:bg-night/40">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-espresso dark:text-cream">{u.name}</p>
                      <p className="text-xs text-taupe dark:text-sand/75">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          u.role === 'admin'
                            ? 'bg-roseaccent/20 text-[#7c2e33] dark:bg-roseaccent/25 dark:text-roseaccent'
                            : 'bg-wheat/55 text-espresso dark:bg-night/70 dark:text-sand'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-espresso/85 dark:text-sand">{u.orderCount}</td>
                    <td className="price-tabular py-3 pr-4 font-semibold text-espresso dark:text-cream">
                      {formatCurrency(u.totalSpent)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-taupe dark:text-sand/75">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="py-3 text-right">
                      {u.id === currentUser?.id ? (
                        <span className="text-xs font-semibold text-taupe/70 dark:text-sand/55">
                          Current Admin
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            u.isActive
                              ? 'bg-tea/80 text-espresso hover:bg-roseaccent/20 hover:text-[#7c2e33] dark:bg-tea/20 dark:text-tea dark:hover:bg-roseaccent/25 dark:hover:text-roseaccent'
                              : 'bg-roseaccent/20 text-[#7c2e33] hover:bg-tea/80 hover:text-espresso dark:bg-roseaccent/20 dark:text-roseaccent dark:hover:bg-tea/25 dark:hover:text-tea'
                          }`}
                        >
                          {u.isActive ? 'Active (Disable)' : 'Disabled (Enable)'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
