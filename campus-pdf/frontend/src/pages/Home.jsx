import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ShieldCheck,
  Download,
  GraduationCap,
  ArrowRight,
  Lock,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import PDFCard from '../components/PDFCard';
import SkeletonCard from '../components/SkeletonCard';

const highlights = [
  {
    icon: BookOpen,
    title: 'Curated Academic Resources',
    desc: 'Structured assignment guides, lab manuals, and semester notes reviewed for clarity.',
  },
  {
    icon: Lock,
    title: 'Private & Verified Delivery',
    desc: 'Files are stored in private encrypted storage and unlocked with time-limited download links.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Razorpay Checkout',
    desc: 'Pay in INR securely with UPI, cards, or netbanking with server-side payment verification.',
  },
  {
    icon: Download,
    title: 'Instant Library Access',
    desc: 'Every purchase stays in your student dashboard for quick, authorized re-downloads anytime.',
  },
];

const Home = () => {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/pdfs', { params: { limit: 4, sort: 'popular' } })
      .then(({ data }) => setFeatured(data.data || []))
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-navy-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-navy-700/80 border border-indigo-400/30 px-4 py-1.5 text-xs font-medium text-indigo-200 mb-6">
              <GraduationCap className="h-4 w-4 text-indigo-300" />
              <span>Trusted Digital Study Library for College Students</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-5">
              Understand Complex Topics Faster with{' '}
              <span className="text-indigo-300">Verified Reference PDFs</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 mb-8 leading-relaxed">
              Browse affordable semester notes, lab manuals, and solved reference assignments organized by course, branch, and subject.
            </p>

            <div className="flex flex-col sm:flex-row gap-3.5 justify-center">
              <Link
                to="/marketplace"
                className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-7 py-3 rounded-lg transition-colors"
              >
                Explore Marketplace <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold px-7 py-3 rounded-lg transition-colors"
              >
                Create Student Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Integrity Banner */}
      <div className="bg-amber-50 border-b border-amber-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 text-center text-xs sm:text-sm text-amber-900">
          <strong>Academic Integrity Notice:</strong> CampusPDF materials are strictly study and reference guides. Please respect your college&apos;s academic integrity policy and never submit reference work as your own where prohibited.
        </div>
      </div>

      {/* Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 mb-3">
            Built for Serious Students
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Clean access, transparent INR pricing, and dependable academic reference materials.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {highlights.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6">
              <div className="h-11 w-11 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-4">
                <Icon className="h-5 w-5 text-indigo-700" />
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured PDFs */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700 mb-1">
                <Sparkles className="h-3.5 w-3.5" /> Popular Materials
              </div>
              <h2 className="text-2xl font-bold text-navy-900">Featured Study PDFs</h2>
            </div>
            <Link to="/marketplace" className="text-sm font-semibold text-indigo-700 hover:text-indigo-800 inline-flex items-center gap-1">
              View all materials <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : featured.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featured.map((pdf) => <PDFCard key={pdf._id} pdf={pdf} />)}
            </div>
          ) : (
            <div className="card p-10 text-center bg-slate-50">
              <p className="text-slate-600 text-sm mb-4">
                Study materials will appear here once published by administrators.
              </p>
              <Link to="/marketplace" className="btn-primary text-sm">
                Go to Marketplace
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="rounded-2xl bg-indigo-50 border border-indigo-100 p-8 sm:p-12 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 mb-3">
            Ready to Prepare with Confidence?
          </h2>
          <p className="text-slate-600 max-w-xl mx-auto mb-6 text-sm sm:text-base">
            Filter materials by semester, branch, and subject. Preview before you buy and download securely in seconds.
          </p>
          <Link to="/marketplace" className="btn-primary px-8 py-3">
            Browse All PDFs
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;

