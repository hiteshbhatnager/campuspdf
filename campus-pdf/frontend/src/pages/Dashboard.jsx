import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  BookOpen,
  User,
  Search,
  Download,
  ArrowRight,
  History,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import PDFCard from '../components/PDFCard';
import SkeletonCard from '../components/SkeletonCard';
import toast from 'react-hot-toast';

const CATEGORIES = ['All', 'Assignment', 'Lab Manual', 'Lecture Notes', 'Question Bank', 'Project Report'];

const Dashboard = () => {
  const { user } = useAuth();
  const [purchases, setPurchases] = useState([]);
  const [availablePdfs, setAvailablePdfs] = useState([]);
  const [loadingPurchases, setLoadingPurchases] = useState(true);
  const [loadingPdfs, setLoadingPdfs] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    api
      .get('/purchases/my')
      .then(({ data }) => setPurchases(data.data.purchases || []))
      .catch(() => setPurchases([]))
      .finally(() => setLoadingPurchases(false));
  }, []);

  const fetchAvailable = useCallback(() => {
    setLoadingPdfs(true);
    const params = { limit: 6, sort: 'newest' };
    if (search.trim()) params.search = search.trim();
    if (category !== 'All') params.category = category;

    api
      .get('/pdfs', { params })
      .then(({ data }) => setAvailablePdfs(data.data || []))
      .catch(() => setAvailablePdfs([]))
      .finally(() => setLoadingPdfs(false));
  }, [search, category]);

  useEffect(() => {
    const timer = setTimeout(fetchAvailable, 200);
    return () => clearTimeout(timer);
  }, [fetchAvailable]);

  const handleQuickDownload = async (pdfId) => {
    setDownloadingId(pdfId);
    try {
      const { data } = await api.get(`/downloads/${pdfId}`);
      window.open(data.data.downloadUrl, '_blank', 'noopener,noreferrer');
      toast.success(`Download started (expires in ${data.data.expiresIn}s)`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to download');
    } finally {
      setDownloadingId(null);
    }
  };

  const recentPurchases = purchases.slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {user?.course ? `${user.course}${user.semester ? ` • Sem ${user.semester}` : ''}` : 'Manage your study materials and explore new resources'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/purchases" className="btn-secondary text-sm py-2 px-4">
            <ShoppingBag className="h-4 w-4" /> My Purchases
          </Link>
          <Link to="/profile" className="btn-secondary text-sm py-2 px-4">
            <User className="h-4 w-4" /> Profile
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="card p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
            <ShoppingBag className="h-6 w-6 text-indigo-700" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Purchased PDFs
            </p>
            <p className="text-2xl font-bold text-navy-900 mt-0.5">
              {loadingPurchases ? '—' : purchases.length}
            </p>
          </div>
        </div>

        <Link to="/purchase-history" className="card p-5 flex items-center gap-4 hover:border-indigo-200 transition-colors">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
            <History className="h-6 w-6 text-emerald-700" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Purchase History
            </p>
            <p className="text-sm font-semibold text-indigo-700 mt-1 flex items-center gap-1">
              View Invoices &amp; Orders <ArrowRight className="h-3.5 w-3.5" />
            </p>
          </div>
        </Link>

        <Link to="/marketplace" className="card p-5 flex items-center gap-4 hover:border-indigo-200 transition-colors">
          <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center">
            <BookOpen className="h-6 w-6 text-navy-800" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Explore Library
            </p>
            <p className="text-sm font-semibold text-indigo-700 mt-1 flex items-center gap-1">
              Full Marketplace <ArrowRight className="h-3.5 w-3.5" />
            </p>
          </div>
        </Link>
      </div>

      {/* Recently Purchased */}
      <section className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recently Purchased PDFs</h2>
          <Link to="/purchases" className="text-xs font-semibold text-indigo-700 hover:underline flex items-center gap-1">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingPurchases ? (
          <div className="p-5 space-y-3">
            {Array(3).fill(0).map((_, i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : recentPurchases.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500 mb-3">You haven&apos;t purchased any PDFs yet.</p>
            <Link to="/marketplace" className="btn-primary text-xs py-2 px-4">
              Browse Study Materials
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentPurchases.map((p) => (
              <div
                key={p._id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <Link
                    to={`/pdfs/${p.pdf?._id}`}
                    className="font-medium text-sm text-slate-900 hover:text-indigo-700 truncate block"
                  >
                    {p.pdf?.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {p.pdf?.subject} • {p.pdf?.course} • Purchased{' '}
                    {new Date(p.purchasedAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <button
                  onClick={() => handleQuickDownload(p.pdf?._id)}
                  disabled={downloadingId === p.pdf?._id}
                  className="btn-primary text-xs py-2 px-3.5 flex-shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingId === p.pdf?._id ? 'Preparing...' : 'Download'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Available Assignments with Search & Category Filter */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-navy-900">Available Assignments &amp; Notes</h2>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assignments or subjects..."
              className="input-field pl-9"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-indigo-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loadingPdfs ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array(3).fill(0).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : availablePdfs.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">
            No matching assignments found.{' '}
            <Link to="/marketplace" className="text-indigo-700 font-medium hover:underline">
              Explore full marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {availablePdfs.map((pdf) => <PDFCard key={pdf._id} pdf={pdf} />)}
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;

