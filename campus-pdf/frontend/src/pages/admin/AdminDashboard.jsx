import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, ShoppingCart, IndianRupee, Download, Plus } from 'lucide-react';
import api from '../../services/api';

const StatCard = ({ icon: Icon, label, value, accent }) => (
  <div className="card p-5">
    <div className="flex items-center justify-between mb-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</span>
      <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${accent}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
    <p className="text-2xl font-bold text-navy-900">{value}</p>
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then(({ data }) => setStats(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Admin Overview</h1>
          <p className="text-sm text-slate-600 mt-1">
            Platform sales, inventory, and student download metrics
          </p>
        </div>
        <Link to="/admin/pdfs/upload" className="btn-primary text-sm">
          <Plus className="h-4 w-4" /> Upload New PDF
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array(5).fill(0).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            icon={IndianRupee}
            label="Total Revenue"
            value={`₹${(stats?.totalRevenue || 0).toLocaleString('en-IN')}`}
            accent="bg-emerald-50 text-emerald-700"
          />
          <StatCard
            icon={ShoppingCart}
            label="Total Sales"
            value={stats?.paidOrders || 0}
            accent="bg-indigo-50 text-indigo-700"
          />
          <StatCard
            icon={FileText}
            label="PDFs Listed"
            value={`${stats?.publishedPDFs || 0}/${stats?.totalPDFs || 0}`}
            accent="bg-blue-50 text-blue-700"
          />
          <StatCard
            icon={Users}
            label="Students"
            value={stats?.totalStudents || 0}
            accent="bg-amber-50 text-amber-700"
          />
          <StatCard
            icon={Download}
            label="Downloads"
            value={stats?.totalDownloads || 0}
            accent="bg-slate-100 text-slate-700"
          />
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Paid Transactions</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-indigo-700 hover:underline">
            View all orders
          </Link>
        </div>

        {!stats?.recentOrders?.length ? (
          <div className="p-8 text-center text-sm text-slate-500">No paid transactions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">PDF Title</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{order.user?.name}</p>
                      <p className="text-xs text-slate-500">{order.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{order.pdf?.title}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">₹{order.amount}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;

