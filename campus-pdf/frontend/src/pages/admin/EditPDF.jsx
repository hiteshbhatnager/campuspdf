import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

const DEFAULT_COURSES = ['B.Tech CSE', 'B.Tech ECE', 'B.Tech ME', 'BCA', 'MCA', 'B.Sc CS'];
const DEFAULT_CATEGORIES = ['Assignment', 'Lab Manual', 'Lecture Notes', 'Question Bank', 'Project Report'];
const SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];

const EditPDF = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [courses, setCourses] = useState(DEFAULT_COURSES);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [form, setForm] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [thumbFile, setThumbFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/admin/pdfs/${id}`),
      api.get('/pdfs/meta').catch(() => ({ data: { data: {} } })),
    ])
      .then(([pdfRes, metaRes]) => {
        const pdf = pdfRes.data.data.pdf;
        const meta = metaRes.data.data || {};
        if (meta.courses?.length) setCourses(meta.courses);
        if (meta.categories?.length) setCategories(meta.categories);

        setForm({
          title: pdf.title || '',
          description: pdf.description || '',
          subject: pdf.subject || '',
          course: pdf.course || 'B.Tech CSE',
          semester: pdf.semester || '1',
          college: pdf.college || '',
          category: pdf.category || 'Assignment',
          price: pdf.price ?? '',
          pageCount: pdf.pageCount ?? '',
          previewExcerpt: pdf.previewExcerpt || '',
          isPublished: Boolean(pdf.isPublished),
        });
      })
      .catch(() => {
        toast.error('PDF not found');
        navigate('/admin/pdfs');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (pdfFile) fd.append('pdf', pdfFile);
      if (thumbFile) fd.append('thumbnail', thumbFile);

      await api.put(`/admin/pdfs/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('PDF updated successfully');
      navigate('/admin/pdfs');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="card p-6 h-96 animate-pulse bg-slate-100" />
      </div>
    );
  }

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Edit PDF Details</h1>
        <p className="text-sm text-slate-600 mt-1">
          Update pricing, metadata, or publishing visibility
        </p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
            <input type="text" required value={form.title} onChange={setField('title')} className="input-field" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description *</label>
            <textarea required rows={3} value={form.description} onChange={setField('description')} className="input-field" />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Subject *</label>
              <input type="text" required value={form.subject} onChange={setField('subject')} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Course *</label>
              <select value={form.course} onChange={setField('course')} className="input-field">
                {courses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Semester *</label>
              <select value={form.semester} onChange={setField('semester')} className="input-field">
                {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Price (₹) *</label>
              <input type="number" min="1" required value={form.price} onChange={setField('price')} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Pages *</label>
              <input type="number" min="1" required value={form.pageCount} onChange={setField('pageCount')} className="input-field" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
              <select value={form.category} onChange={setField('category')} className="input-field">
                {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">College</label>
              <input type="text" value={form.college} onChange={setField('college')} className="input-field" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Safe Preview Excerpt</label>
            <textarea rows={2} value={form.previewExcerpt} onChange={setField('previewExcerpt')} className="input-field" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Replace PDF File (Optional)
            </label>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Replace Thumbnail (Optional)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
              className="input-field"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm((prev) => ({ ...prev, isPublished: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-indigo-700"
            />
            Published in Marketplace
          </label>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate('/admin/pdfs')} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPDF;

