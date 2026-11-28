const Privacy = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <h1 className="text-3xl font-bold text-navy-900 mb-2">Privacy Policy</h1>
    <p className="text-sm text-slate-500 mb-8">Effective Date: November 2026</p>

    <div className="card p-6 sm:p-8 space-y-6 text-sm text-slate-600 leading-relaxed">
      <section>
        <h2 className="text-base font-semibold text-slate-900 mb-2">1. Information We Collect</h2>
        <p>
          We collect account registration details (name, email, optional college/course/semester), order records, and download access logs required to verify ownership and prevent unauthorized file distribution.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900 mb-2">2. Payment Security</h2>
        <p>
          CampusPDF does not store credit/debit card numbers, UPI PINs, or banking credentials. All INR transactions are processed directly by Razorpay with server-side cryptographic verification.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900 mb-2">3. Authentication Cookies</h2>
        <p>
          We use strict HTTP-only cookies to maintain secure login sessions and protect against cross-site scripting and CSRF attacks. Authentication tokens are never stored in browser localStorage.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900 mb-2">4. Contact</h2>
        <p>For privacy inquiries or account deletion requests, email privacy@campuspdf.in.</p>
      </section>
    </div>
  </div>
);

export default Privacy;

