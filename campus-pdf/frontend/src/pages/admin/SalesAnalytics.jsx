import { useState, useEffect } from 'react';
import { BarChart3, Download, TrendingUp } from 'lucide-react';
import api from '../../services/api';

const SalesAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then(({ data }) => setAnalytics(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="h-8 bg-slate-200 rounded w-48 animate-pulse" />
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card h-64 animate-pulse bg-slate-100" />
          <div className="card h-64 animate-pulse bg-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Sales &amp; Download Analytics</h1>
        <p className="text-sm text-slate-600 mt-1">
          30-day revenue trends, top-performing study PDFs, and authorized download statistics
        </p>
      </div>

      {/* Order Status Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {(analytics?.statusBreakdown || []).map((item) => (
          <div key={item._id} className="card p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">{item._id} Orders</p>
            <p className="text-2xl font-bold text-navy-900 mt-1">{item.count}</p>
            <p className="text-xs text-slate-500 mt-0.5">₹{item.amount?.toLocaleString('en-IN')}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Daily Sales */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-700" />
            <h2 className="font-semibold text-slate-900 text-sm">Daily Revenue (Last 30 Days)</h2>
          </div>
          {!analytics?.dailySales?.length ? (
            <div className="p-8 text-center text-sm text-slate-500">No sales recorded in the last 30 days.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {analytics.dailySales.map((day) => (
                <div key={day._id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <span className="text-slate-600 font-medium">{day._id}</span>
                  <div className="text-right">
                    <span className="font-semibold text-emerald-700">₹{day.revenue.toLocaleString('en-IN')}</span>
                    <span className="text-xs text-slate-400 ml-2">({day.salesCount} sales)</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daily Downloads */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Download className="h-4 w-4 text-indigo-700" />
            <h2 className="font-semibold text-slate-900 text-sm">Daily Downloads (Last 30 Days)</h2>
          </div>
          {!analytics?.downloadStats?.length ? (
            <div className="p-8 text-center text-sm text-slate-500">No downloads logged in the last 30 days.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {analytics.downloadStats.map((day) => (
                <div key={day._id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <span className="text-slate-600 font-medium">{day._id}</span>
                  <span className="font-semibold text-navy-900">{day.downloads} downloads</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Selling PDFs */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-indigo-700" />
          <h2 className="font-semibold text-slate-900 text-sm">Top Selling &amp; Downloaded PDFs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">PDF Title</th>
                <th className="px-4 py-3 font-semibold">Subject / Course</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Purchases</th>
                <th className="px-4 py-3 font-semibold">Downloads</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(analytics?.topPDFs || []).map((pdf) => (
                <tr key={pdf._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{pdf.title}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{pdf.subject} • {pdf.course}</td>
                  <td className="px-4 py-3 font-semibold">₹{pdf.price}</td>
                  <td className="px-4 py-3 font-semibold text-indigo-700">{pdf.purchaseCount}</td>
                  <td className="px-4 py-3 text-slate-700">{pdf.downloadCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!analytics?.topPDFs?.length && (
            <div className="p-8 text-center text-sm text-slate-500">No PDF statistics available yet.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SalesAnalytics;

