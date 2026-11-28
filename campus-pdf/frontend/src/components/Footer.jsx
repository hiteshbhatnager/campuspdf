import { Link } from 'react-router-dom';
import { BookOpen, ShieldCheck } from 'lucide-react';

const CURRENT_YEAR = new Date().getFullYear();

const Footer = () => (
  <footer className="bg-navy-900 text-slate-300 mt-20">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 text-white font-bold text-lg mb-3">
            <BookOpen className="h-5 w-5 text-indigo-400" />
            <span>CampusPDF</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Affordable, curated reference study materials, lab manuals, and assignment guides for college students.
          </p>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Private Encrypted Delivery</span>
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Platform</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/marketplace" className="hover:text-white transition-colors">Browse PDFs</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">About CampusPDF</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact & Support</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Policies</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">Terms & Conditions</Link></li>
            <li><Link to="/refund" className="hover:text-white transition-colors">Refund Policy</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Academic Integrity</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            All materials are provided strictly as reference guides and study aids. Always follow your institution&apos;s academic integrity guidelines.
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-400">
        <p>© {CURRENT_YEAR} CampusPDF Educational Marketplace. All rights reserved.</p>
        <p>Payments processed securely in INR via Razorpay.</p>
      </div>
    </div>
  </footer>
);

export default Footer;
