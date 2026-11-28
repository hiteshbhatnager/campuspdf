import { useState, useEffect } from 'react';
import api from '../../services/api';

const STATUS_BADGE = {
  paid: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700',
  failed: 'bg-red-50 text-red-700',
  refunded: 'bg-slate-100 text-slate-700',
};

const ManageOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1 });

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/orders', { params: { page, limit: 20, ...(status ? { status } : {}) } })
      .then(({ data }) => {
        setOrders(data.data || []);
        setPagination(data.pagination || { pages: 1 });
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [page, status]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Manage Orders</h1>
          <p className="text-sm text-slate-600 mt-1">Monitor Razorpay order lifecycle and payment confirmations</p>
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="input-field w-44"
        >
          <option value="">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {loading ? (
        <div className="card p-6 space-y-3">
          {Array(5).fill(0).map((_, i) => <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />)}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">PDF</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Razorpay Order</th>
                <th className="px-4 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-900">{order.user?.name || 'Unknown'}</p>
                    <p className="text-xs text-slate-500">{order.user?.email}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 max-w-xs truncate">
                    {order.pdf?.title || 'Deleted PDF'}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900">₹{order.amount}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${STATUS_BADGE[order.status]}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-500">{order.razorpayOrderId}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-500">
                    {new Date(order.createdAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-500">No orders match this filter.</div>
          )}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary text-xs py-2 px-4">
            Previous
          </button>
          <span className="text-sm text-slate-600 self-center">Page {page} of {pagination.pages}</span>
          <button disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)} className="btn-secondary text-xs py-2 px-4">
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ManageOrders;

