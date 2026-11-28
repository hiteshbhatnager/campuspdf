import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  FileText,
  Download,
  CheckCircle2,
  Eye,
  ShieldCheck,
  ArrowLeft,
  X,
  BookOpen,
  GraduationCap,
  Building2,
} from 'lucide-react';
import api, { getBackendOrigin } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const PAYMENTS_ENABLED = import.meta.env.VITE_PAYMENTS_ENABLED === 'true';

const PDFDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [pdf, setPdf] = useState(null);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/pdfs/${id}`)
      .then(({ data }) => {
        setPdf(data.data.pdf);
        setHasPurchased(data.data.hasPurchased);
      })
      .catch(() => {
        toast.error('Study material not found');
        navigate('/marketplace');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleOpenPreview = async () => {
    setPreviewOpen(true);
    if (previewData) return;
    setPreviewLoading(true);
    try {
      const { data } = await api.get(`/pdfs/${id}/preview`);
      setPreviewData(data.data);
    } catch {
      setPreviewData({
        title: pdf?.title,
        pageCount: pdf?.pageCount,
        previewExcerpt: pdf?.previewExcerpt || 'Sample preview unavailable until storage is configured.',
        previewUrl: null,
        notice: 'Sample preview only. Purchase to unlock the complete PDF.',
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleBuyNow = async () => {
    if (!PAYMENTS_ENABLED) {
      toast.error('Purchases are temporarily unavailable.');
      return;
    }

    if (!user) {
      toast('Please sign in to purchase this PDF');
      navigate('/login', { state: { from: { pathname: `/pdfs/${id}` } } });
      return;
    }

    if (typeof window.Razorpay === 'undefined') {
      toast.error('Razorpay checkout failed to load. Refresh the page and try again.');
      return;
    }

    setBuying(true);
    try {
      const { data } = await api.post('/orders', { pdfId: id });
      const { orderId, amount, currency, dbOrderId, keyId } = data.data;

      const rzpKey = keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;
      if (!rzpKey) {
        toast.error('Payment gateway is not configured yet.');
        setBuying(false);
        return;
      }

      const options = {
        key: rzpKey,
        amount,
        currency,
        name: 'CampusPDF',
        description: pdf.title,
        order_id: orderId,
        handler: async (response) => {
          try {
            await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              dbOrderId,
            });
            setHasPurchased(true);
            toast.success('Payment verified! You can now download this PDF.');
          } catch (verifyErr) {
            toast.error(
              verifyErr.response?.data?.message ||
                'Payment verification failed. Contact support with your Order ID.'
            );
          }
        },
        prefill: {
          name: user.name,
          email: user.email,
        },
        theme: { color: '#4338ca' },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on('payment.failed', () => {
        toast.error('Payment was not completed. No charges were confirmed.');
      });
      razorpay.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to start checkout');
    } finally {
      setBuying(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const { data } = await api.get(`/downloads/${id}`);
      const link = document.createElement('a');
      link.href = data.data.downloadUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Download link opened (valid for ${data.data.expiresIn}s)`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Download authorization failed');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-pulse space-y-6">
        <div className="h-5 bg-slate-200 rounded w-32" />
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-4">
            <div className="h-8 bg-slate-200 rounded w-3/4" />
            <div className="h-24 bg-slate-200 rounded" />
          </div>
          <div className="h-72 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!pdf) return null;

  const thumbSrc = pdf.thumbnail
    ? pdf.thumbnail.startsWith('http')
      ? pdf.thumbnail
      : `${getBackendOrigin()}${pdf.thumbnail}`
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <Link
        to="/marketplace"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700 mb-6"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-semibold px-2.5 py-1 rounded-md">
                {pdf.subject}
              </span>
              <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-1 rounded-md">
                {pdf.category || 'Assignment'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 mb-3">{pdf.title}</h1>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line">{pdf.description}</p>
          </div>

          <div className="card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <GraduationCap className="h-3.5 w-3.5" /> Course
              </span>
              <p className="font-semibold text-slate-900 mt-1">{pdf.course}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Semester</span>
              <p className="font-semibold text-slate-900 mt-1">Semester {pdf.semester}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <BookOpen className="h-3.5 w-3.5" /> Length
              </span>
              <p className="font-semibold text-slate-900 mt-1">{pdf.pageCount} pages</p>
            </div>
            <div>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" /> College
              </span>
              <p className="font-semibold text-slate-900 mt-1">{pdf.college || 'All Colleges'}</p>
            </div>
          </div>

          {pdf.previewExcerpt && (
            <div className="card p-5 bg-slate-50/70">
              <h2 className="text-sm font-semibold text-slate-900 mb-2">Content Overview</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{pdf.previewExcerpt}</p>
            </div>
          )}

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs sm:text-sm text-amber-900">
            <strong>Academic Integrity Reminder:</strong> Use this PDF strictly as a reference and study aid. Follow your college&apos;s honor code and do not submit purchased materials as your own original work where prohibited.
          </div>
        </div>

        {/* Purchase Box */}
        <div>
          <div className="card p-5 sticky top-24 space-y-4">
            {thumbSrc ? (
              <img
                src={thumbSrc}
                alt={pdf.title}
                className="w-full h-44 object-cover rounded-lg border border-slate-100"
              />
            ) : (
              <div className="w-full h-44 bg-slate-100 rounded-lg flex flex-col items-center justify-center text-indigo-300">
                <FileText className="h-14 w-14" />
                <span className="text-xs text-slate-400 mt-1">{pdf.pageCount} Pages • PDF</span>
              </div>
            )}

            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-3xl font-bold text-navy-900">₹{pdf.price}</span>
                <span className="text-xs text-slate-500 ml-1">INR (Inclusive)</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenPreview}
              className="btn-secondary w-full text-sm py-2.5"
            >
              <Eye className="h-4 w-4" /> Safe Sample Preview
            </button>

            {hasPurchased ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  <span>Purchased — Ready for Download</span>
                </div>
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="btn-primary w-full py-3"
                >
                  <Download className="h-4 w-4" />
                  {downloading ? 'Authorizing link...' : 'Download Full PDF'}
                </button>
              </div>
            ) : PAYMENTS_ENABLED ? (
              <button
                onClick={handleBuyNow}
                disabled={buying}
                className="btn-primary w-full py-3"
              >
                {buying ? 'Preparing Checkout...' : `Buy Now • ₹${pdf.price}`}
              </button>
            ) : (
              <div className="rounded-lg bg-slate-100 border border-slate-200 p-3 text-center text-xs text-slate-600">
                Online purchases are temporarily paused while payment integration is being finalized.
              </div>
            )}

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 pt-1">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>
                {PAYMENTS_ENABLED
                  ? 'Razorpay Verified • Private Signed Delivery'
                  : 'Private Signed Delivery'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Safe Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 text-sm sm:text-base">
                  Safe Preview — {pdf.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Watermarked first-page preview only. Full PDF unlocks after purchase.
                </p>
              </div>
              <button
                onClick={() => setPreviewOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {previewLoading ? (
                <div className="h-72 flex items-center justify-center">
                  <div className="h-8 w-8 rounded-full border-4 border-indigo-200 border-t-indigo-700 animate-spin" />
                </div>
              ) : (
                <>
                  {previewData?.previewUrl ? (
                    <iframe
                      title="Watermarked PDF Preview"
                      src={`${previewData.previewUrl}#toolbar=0`}
                      className="w-full h-[55vh] rounded-lg border border-slate-200"
                    />
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                        Sample Excerpt ({pdf.pageCount} total pages)
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {previewData?.previewExcerpt || pdf.description}
                      </p>
                    </div>
                  )}
                  <p className="text-xs text-slate-500 text-center">
                    {previewData?.notice}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PDFDetail;

