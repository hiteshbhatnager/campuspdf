import { useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const ManageStudents = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1 });

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', {
        params: { page, limit: 20, ...(search.trim() ? { search: search.trim() } : {}) },
      });
      setStudents(data.data || []);
      setPagination(data.pagination || { pages: 1 });
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 200);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const toggleStatus = async (student) => {
    try {
      const { data } = await api.patch(`/admin/users/${student._id}/toggle-status`);
      setStudents((prev) =>
        prev.map((s) => (s._id === student._id ? { ...s, isActive: data.data.user.isActive } : s))
      );
      toast.success(`Student ${data.data.user.isActive ? 'activated' : 'deactivated'}`);
    } catch {
      toast.error('Could not update student status');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Manage Students</h1>
        <p className="text-sm text-slate-600 mt-1">View registered student accounts and purchase activity</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search name or email..."
          className="input-field pl-9"
        />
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
                <th className="px-4 py-3 font-semibold">Course / College</th>
                <th className="px-4 py-3 font-semibold">Purchases</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => (
                <tr key={student._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-900">{student.name}</p>
                    <p className="text-xs text-slate-500">{student.email}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    <p>{student.course || '—'}</p>
                    <p className="text-slate-400">{student.college || ''}</p>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900">
                    {student.purchaseCount || 0}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500">
                    {new Date(student.createdAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        student.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {student.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      onClick={() => toggleStatus(student)}
                      className="text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      {student.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {students.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-500">No students found.</div>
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

export default ManageStudents;

