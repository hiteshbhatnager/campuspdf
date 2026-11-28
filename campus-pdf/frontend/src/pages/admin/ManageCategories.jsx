import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const ManageCategories = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [type, setType] = useState('subject');
  const [submitting, setSubmitting] = useState(false);

  const loadItems = () => {
    setLoading(true);
    api
      .get('/admin/categories')
      .then(({ data }) => setItems(data.data.items || []))
      .catch(() => toast.error('Failed to load categories'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/admin/categories', { name: name.trim(), type });
      setItems((prev) => [...prev, data.data.item]);
      setName('');
      toast.success('Added successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      setItems((prev) => prev.filter((item) => item._id !== id));
      toast.success('Removed');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const grouped = {
    category: items.filter((i) => i.type === 'category'),
    subject: items.filter((i) => i.type === 'subject'),
    course: items.filter((i) => i.type === 'course'),
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Subjects, Courses &amp; Categories</h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure marketplace filter options and upload dropdowns
        </p>
      </div>

      <form onSubmit={handleAdd} className="card p-5 flex flex-col sm:flex-row gap-3">
        <select value={type} onChange={(e) => setType(e.target.value)} className="input-field sm:w-44">
          <option value="subject">Subject</option>
          <option value="category">Category</option>
          <option value="course">Course / Branch</option>
        </select>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter name (e.g. Compiler Design)"
          className="input-field flex-1"
        />
        <button type="submit" disabled={submitting} className="btn-primary text-sm">
          <Plus className="h-4 w-4" /> Add
        </button>
      </form>

      {loading ? (
        <div className="grid md:grid-cols-3 gap-5">
          {Array(3).fill(0).map((_, i) => <div key={i} className="card h-48 animate-pulse bg-slate-100" />)}
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-5">
          {[
            { key: 'category', title: 'Categories' },
            { key: 'subject', title: 'Subjects' },
            { key: 'course', title: 'Courses / Branches' },
          ].map(({ key, title }) => (
            <div key={key} className="card overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-semibold text-sm text-slate-900">
                {title} ({grouped[key].length})
              </div>
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {grouped[key].length === 0 ? (
                  <p className="p-4 text-xs text-slate-500">No items added yet.</p>
                ) : (
                  grouped[key].map((item) => (
                    <div key={item._id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                      <span className="text-slate-700">{item.name}</span>
                      <button
                        onClick={() => handleDelete(item._id)}
                        className="p-1 text-slate-400 hover:text-red-600"
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageCategories;

