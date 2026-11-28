import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Search } from 'lucide-react';
import api from '../services/api';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

const MyPurchases = () => {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    api
      .get('/purchases/my')
      .then(({ data }) => setPurchases(data.data.purchases || []))
      .catch(() => toast.error('Unable to load purchased PDFs'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = async (pdfId, title) => {
    setDownloadingId(pdfId);
    try {
      const { data } = await api.get(`/downloads/${pdfId}`);
      const link = document.createElement('a');
      link.href = data.data.downloadUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Download link opened for "${title}" (valid ${data.data.expiresIn}s)`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Download failed');
    } finally {
      setDownloadingId(null);
    }
  };

  const filtered = purchases.filter((p) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      p.pdf?.title?.toLowerCase().includes(q) ||
      p.pdf?.subject?.toLowerCase().includes(q) ||
      p.pdf?.course?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Purchases</h1>
          <p className="text-sm text-slate-600 mt-1">
            Download your unlocked study materials anytime using private signed links
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter your PDFs..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="card h-20 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={purchases.length === 0 ? 'No purchased PDFs yet' : 'No matching purchases'}
          description={
            purchases.length === 0
              ? 'Explore the marketplace to find assignment guides and study notes.'
              : 'Try a different search keyword.'
          }
          action={
            purchases.length === 0 && (
              <Link to="/marketplace" className="btn-primary text-sm">
                Browse Marketplace
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item._id}
              className="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="h-11 w-11 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center flex-shrink-0">
                  <FileText className="h-5 w-5 text-indigo-700" />
                </div>
                <div className="min-w-0">
                  <Link
                    to={`/pdfs/${item.pdf?._id}`}
                    className="font-semibold text-slate-900 hover:text-indigo-700 text-sm sm:text-base truncate block"
                  >
                    {item.pdf?.title || 'Unavailable PDF'}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.pdf?.subject} • {item.pdf?.course} • Sem {item.pdf?.semester} •{' '}
                    {item.pdf?.pageCount} pages
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Purchased on{' '}
                    {new Date(item.purchasedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 flex-shrink-0">
                <span className="text-sm font-semibold text-slate-700">
                  ₹{item.order?.amount ?? item.pdf?.price}
                </span>
                <button
                  onClick={() => handleDownload(item.pdf?._id, item.pdf?.title)}
                  disabled={downloadingId === item.pdf?._id || !item.pdf}
                  className="btn-primary text-xs py-2.5 px-4"
                >
                  <Download className="h-4 w-4" />
                  {downloadingId === item.pdf?._id ? 'Generating Link...' : 'Download PDF'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyPurchases;

