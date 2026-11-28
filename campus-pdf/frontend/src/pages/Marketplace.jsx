import { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal, X, AlertCircle } from 'lucide-react';
import api from '../services/api';
import PDFCard from '../components/PDFCard';
import SkeletonCard from '../components/SkeletonCard';
import EmptyState from '../components/EmptyState';

const DEFAULT_COURSES = ['B.Tech CSE', 'B.Tech ECE', 'B.Tech ME', 'BCA', 'MCA', 'B.Sc CS'];
const DEFAULT_CATEGORIES = ['Assignment', 'Lab Manual', 'Lecture Notes', 'Question Bank', 'Project Report'];
const SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];

const Marketplace = () => {
  const [pdfs, setPdfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [meta, setMeta] = useState({ courses: DEFAULT_COURSES, categories: DEFAULT_CATEGORIES, subjects: [] });

  const [filters, setFilters] = useState({
    search: '',
    course: '',
    semester: '',
    subject: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    sort: 'newest',
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .get('/pdfs/meta')
      .then(({ data }) => {
        const d = data.data;
        setMeta({
          courses: d.courses?.length ? d.courses : DEFAULT_COURSES,
          categories: d.categories?.length ? d.categories : DEFAULT_CATEGORIES,
          subjects: d.subjects || [],
        });
      })
      .catch(() => {});
  }, []);

  const fetchPDFs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const activeParams = Object.fromEntries(
        Object.entries(filters).filter(([, val]) => val !== '' && val !== null)
      );
      const { data } = await api.get('/pdfs', {
        params: { page, limit: 12, ...activeParams },
      });
      setPdfs(data.data || []);
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load study materials right now.');
      setPdfs([]);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    const timer = setTimeout(fetchPDFs, 200);
    return () => clearTimeout(timer);
  }, [fetchPDFs]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      course: '',
      semester: '',
      subject: '',
      category: '',
      minPrice: '',
      maxPrice: '',
      sort: 'newest',
    });
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.course ||
      filters.semester ||
      filters.subject ||
      filters.category ||
      filters.minPrice ||
      filters.maxPrice
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">Study Material Marketplace</h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse verified college assignments, lab manuals, and reference notes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="text-xs font-medium text-slate-500">
            Sort by:
          </label>
          <select
            id="sort"
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="input-field py-2 w-44"
          >
            <option value="newest">Newest First</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card p-4 sm:p-5 mb-8 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Search &amp; Filters
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Search title, subject, course..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={filters.course}
            onChange={(e) => updateFilter('course', e.target.value)}
            className="input-field"
          >
            <option value="">All Courses</option>
            {meta.courses.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={filters.semester}
            onChange={(e) => updateFilter('semester', e.target.value)}
            className="input-field"
          >
            <option value="">All Semesters</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>Semester {s}</option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="input-field"
          >
            <option value="">All Categories</option>
            {meta.categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          {meta.subjects.length > 0 ? (
            <select
              value={filters.subject}
              onChange={(e) => updateFilter('subject', e.target.value)}
              className="input-field"
            >
              <option value="">All Subjects</option>
              {meta.subjects.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={filters.subject}
              onChange={(e) => updateFilter('subject', e.target.value)}
              placeholder="Subject"
              className="input-field"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Price (₹):</span>
            <input
              type="number"
              min="0"
              placeholder="Min"
              value={filters.minPrice}
              onChange={(e) => updateFilter('minPrice', e.target.value)}
              className="input-field py-1.5 w-24 text-xs"
            />
            <span className="text-slate-400">–</span>
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={filters.maxPrice}
              onChange={(e) => updateFilter('maxPrice', e.target.value)}
              className="input-field py-1.5 w-24 text-xs"
            />
          </div>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
            >
              <X className="h-3.5 w-3.5" /> Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {error ? (
        <div className="card p-8 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-medium text-red-800 mb-3">{error}</p>
          <button onClick={fetchPDFs} className="btn-secondary text-xs py-2 px-4">
            Try Again
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array(8).fill(0).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : pdfs.length === 0 ? (
        <EmptyState
          title="No study materials match your filters"
          description="Try clearing some filters or searching with broader subject keywords."
          action={
            hasActiveFilters && (
              <button onClick={clearFilters} className="btn-secondary text-sm">
                Clear All Filters
              </button>
            )
          }
        />
      ) : (
        <>
          <p className="text-xs font-medium text-slate-500 mb-4">
            Showing {pdfs.length} of {pagination.total} materials
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {pdfs.map((pdf) => <PDFCard key={pdf._id} pdf={pdf} />)}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-10">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="btn-secondary py-2 px-4 text-sm"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600 font-medium">
                Page {page} of {pagination.pages}
              </span>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary py-2 px-4 text-sm"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Marketplace;

