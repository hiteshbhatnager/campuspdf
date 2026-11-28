import { BookOpen, ShieldCheck, GraduationCap } from 'lucide-react';

const About = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <h1 className="text-3xl font-bold text-navy-900 mb-4">About CampusPDF</h1>
    <p className="text-slate-600 text-base leading-relaxed mb-8">
      CampusPDF is a dedicated educational PDF marketplace built for college and university students. Our goal is to make structured study guides, lab manuals, and reference assignment solutions affordable and accessible across campuses.
    </p>

    <div className="grid sm:grid-cols-3 gap-5 mb-10">
      <div className="card p-5">
        <BookOpen className="h-6 w-6 text-indigo-700 mb-3" />
        <h2 className="font-semibold text-slate-900 mb-1">Structured Learning</h2>
        <p className="text-sm text-slate-600">Materials organized cleanly by course, semester, and subject.</p>
      </div>
      <div className="card p-5">
        <ShieldCheck className="h-6 w-6 text-indigo-700 mb-3" />
        <h2 className="font-semibold text-slate-900 mb-1">Secure Access</h2>
        <p className="text-sm text-slate-600">Private encrypted storage and verified Razorpay INR checkout.</p>
      </div>
      <div className="card p-5">
        <GraduationCap className="h-6 w-6 text-indigo-700 mb-3" />
        <h2 className="font-semibold text-slate-900 mb-1">Academic Honesty</h2>
        <p className="text-sm text-slate-600">Designed strictly as reference material to support genuine learning.</p>
      </div>
    </div>

    <div className="card p-6 bg-amber-50/60 border-amber-200">
      <h2 className="font-semibold text-amber-900 mb-2">Educational Integrity Commitment</h2>
      <p className="text-sm text-amber-900 leading-relaxed">
        We encourage students to use CampusPDF guides to learn problem-solving approaches, review lab procedures, and verify their understanding. Always adhere to your college or university&apos;s academic integrity rules and do not submit reference PDFs as your own work where prohibited.
      </p>
    </div>
  </div>
);

export default About;

