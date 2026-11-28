import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

const STATUS_BADGE = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-slate-100 text-slate-700 border-slate-200',
};

const PurchaseHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/purchases/history')
      .then(({ data }) => setOrders(data.data.orders || []))
      .catch(() => toast.error('Failed to load order history'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-900">Purchase History</h1>
        <p className="text-sm text-slate-600 mt-1">
          Complete record of your INR payment transactions and order statuses
        </p>
      </div>

      {loading ? (
        <div className="card p-6 space-y-3">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No transactions found"
          description="Your Razorpay orders and payment receipts will appear here."
          action={
            <Link to="/marketplace" className="btn-primary text-sm">
              Explore Marketplace
            </Link>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Material</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Razorpay Order ID</th>
                <th className="px-4 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order._id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5">
                    {order.pdf ? (
                      <Link
                        to={`/pdfs/${order.pdf._id}`}
                        className="font-medium text-slate-900 hover:text-indigo-700"
                      >
                        {order.pdf.title}
                      </Link>
                    ) : (
                      <span className="text-slate-400">Deleted PDF</span>
                    )}
                    {order.pdf && (
                      <p className="text-xs text-slate-500">{order.pdf.subject}</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900">
                    ₹{order.amount} {order.currency}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block border text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                        STATUS_BADGE[order.status] || STATUS_BADGE.pending
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                    {order.razorpayOrderId}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(order.createdAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PurchaseHistory;

