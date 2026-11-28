const Refund = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <h1 className="text-3xl font-bold text-navy-900 mb-2">Refund Policy</h1>
    <p className="text-sm text-slate-500 mb-8">Effective Date: November 2026</p>

    <div className="card p-6 sm:p-8 space-y-6 text-sm text-slate-600 leading-relaxed">
      <section>
        <h2 className="text-base font-semibold text-slate-900 mb-2">1. Digital Product Policy</h2>
        <p>
          Because PDFs are digital downloads unlocked immediately upon payment verification, orders are generally non-refundable once downloaded.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900 mb-2">2. Eligible Refund Cases</h2>
        <p>
          You are eligible for a full refund within 7 days of purchase if: (a) your payment was captured but the PDF was not unlocked, (b) duplicate payment occurred for the same PDF, or (c) the file is unreadable/corrupted or materially different from its listed description.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900 mb-2">3. How to Request a Refund</h2>
        <p>
          Email support@campuspdf.in with your registered email address and Razorpay Order ID. Verified refunds are processed back to the original payment method within 5–7 business days.
        </p>
      </section>
    </div>
  </div>
);

export default Refund;

