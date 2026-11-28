import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, EyeOff, Search } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const ManagePDFs = () => {
  const [pdfs, setPdfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const fetchPDFs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/pdfs', {
        params: search.trim() ? { search: search.trim() } : {},
      });
      setPdfs(data.data || []);
    } catch {
      toast.error('Failed to load PDFs');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(fetchPDFs, 200);
    return () => clearTimeout(timer);
  }, [fetchPDFs]);

  const togglePublish = async (pdf) => {
    try {
      await api.put(`/admin/pdfs/${pdf._id}`, { isPublished: !pdf.isPublished });
      setPdfs((prev) =>
        prev.map((p) => (p._id === pdf._id ? { ...p, isPublished: !p.isPublished } : p))
      );
      toast.success(pdf.isPublished ? 'PDF unpublished' : 'PDF published to marketplace');
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (pdf) => {
    if (!window.confirm(`Permanently delete "${pdf.title}" and its private S3 files?`)) return;
    setDeletingId(pdf._id);
    try {
      await api.delete(`/admin/pdfs/${pdf._id}`);
      setPdfs((prev) => prev.filter((p) => p._id !== pdf._id));
      toast.success('PDF deleted');
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Manage PDFs</h1>
          <p className="text-sm text-slate-600 mt-1">
            Publish, edit pricing, or remove digital study materials
          </p>
        </div>
        <Link to="/admin/pdfs/upload" className="btn-primary text-sm">
          <Plus className="h-4 w-4" /> Upload PDF
        </Link>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search PDFs..."
          className="input-field pl-9"
        />
      </div>

      {loading ? (
        <div className="card p-6 space-y-3">
          {Array(5).fill(0).map((_, i) => (
            <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Subject / Course</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Sales / DL</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pdfs.map((pdf) => (
                <tr key={pdf._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 max-w-xs">
                    <p className="font-medium text-slate-900 truncate">{pdf.title}</p>
                    <p className="text-xs text-slate-500">
                      {pdf.category} • {pdf.pageCount} pages
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    <p>{pdf.subject}</p>
                    <p className="text-xs text-slate-400">
                      {pdf.course} • Sem {pdf.semester}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900">₹{pdf.price}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    {pdf.purchaseCount} sold / {pdf.downloadCount} dl
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        pdf.isPublished
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {pdf.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => togglePublish(pdf)}
                        title={pdf.isPublished ? 'Unpublish' : 'Publish'}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-700"
                      >
                        {pdf.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <Link
                        to={`/admin/pdfs/edit/${pdf._id}`}
                        title="Edit PDF"
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(pdf)}
                        disabled={deletingId === pdf._id}
                        title="Delete PDF"
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pdfs.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-500">
              No PDFs uploaded yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ManagePDFs;

