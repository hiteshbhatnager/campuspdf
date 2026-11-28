import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const DEFAULT_COURSES = ['B.Tech CSE', 'B.Tech ECE', 'B.Tech ME', 'BCA', 'MCA', 'B.Sc CS'];
const DEFAULT_CATEGORIES = ['Assignment', 'Lab Manual', 'Lecture Notes', 'Question Bank', 'Project Report'];
const SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];

const UploadPDF = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState(DEFAULT_COURSES);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);

  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: '',
    course: 'B.Tech CSE',
    semester: '1',
    college: '',
    category: 'Assignment',
    price: '',
    pageCount: '',
    previewExcerpt: '',
    isPublished: true,
  });

  const [pdfFile, setPdfFile] = useState(null);
  const [thumbFile, setThumbFile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get('/pdfs/meta')
      .then(({ data }) => {
        if (data.data.courses?.length) setCourses(data.data.courses);
        if (data.data.categories?.length) setCategories(data.data.categories);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pdfFile) {
      toast.error('Please attach a valid PDF file');
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append('pdf', pdfFile);
      if (thumbFile) fd.append('thumbnail', thumbFile);

      await api.post('/admin/pdfs', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('PDF uploaded to private storage!');
      navigate('/admin/pdfs');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Upload New PDF</h1>
        <p className="text-sm text-slate-600 mt-1">
          Uploaded files are validated, encrypted in private S3 storage, and paired with a watermarked 1-page preview
        </p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">PDF Document *</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-6 cursor-pointer hover:border-indigo-500 bg-slate-50/50 transition-colors">
              {pdfFile ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-indigo-700">
                  <FileText className="h-5 w-5" />
                  <span>{pdfFile.name} ({(pdfFile.size / (1024 * 1024)).toFixed(2)} MB)</span>
                </div>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-slate-400 mb-2" />
                  <span className="text-sm font-medium text-slate-700">Click to choose PDF file</span>
                  <span className="text-xs text-slate-500 mt-1">Max size 50 MB • .pdf only</span>
                </>
              )}
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Thumbnail Cover Image (Optional)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={setField('title')}
              placeholder="e.g. Data Structures Assignment Solutions (Units 1–5)"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={setField('description')}
              placeholder="Describe covered topics, syllabus alignment, and contents..."
              className="input-field"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Subject *</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={setField('subject')}
                placeholder="e.g. Data Structures"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Course / Branch *</label>
              <select value={form.course} onChange={setField('course')} className="input-field">
                {courses.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Semester *</label>
              <select value={form.semester} onChange={setField('semester')} className="input-field">
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Price (₹ INR) *</label>
              <input
                type="number"
                min="1"
                required
                value={form.price}
                onChange={setField('price')}
                placeholder="49"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Page Count (Auto if blank)</label>
              <input
                type="number"
                min="1"
                value={form.pageCount}
                onChange={setField('pageCount')}
                placeholder="Auto-detected"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
              <select value={form.category} onChange={setField('category')} className="input-field">
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">College / University (Optional)</label>
              <input
                type="text"
                value={form.college}
                onChange={setField('college')}
                placeholder="e.g. VTU / SPPU"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Safe Preview Excerpt (Optional)
            </label>
            <textarea
              rows={2}
              value={form.previewExcerpt}
              onChange={setField('previewExcerpt')}
              placeholder="Short sample syllabus summary displayed in the preview modal"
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
            Publish to Marketplace immediately
          </label>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate('/admin/pdfs')} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Uploading Securely...' : 'Upload PDF'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadPDF;

