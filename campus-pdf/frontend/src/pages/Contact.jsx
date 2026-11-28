import { useState } from 'react';
import { Mail, Clock, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', orderId: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Support request noted! You can also email support@campuspdf.in directly.');
    setForm({ name: '', email: '', orderId: '', message: '' });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-navy-900 mb-2">Contact &amp; Support</h1>
      <p className="text-slate-600 mb-8">
        Need help with a purchase, download link, or account issue? Reach out to our support team.
      </p>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="card p-5">
            <Mail className="h-5 w-5 text-indigo-700 mb-2" />
            <h2 className="font-semibold text-slate-900 text-sm">Email Support</h2>
            <p className="text-sm text-slate-600 mt-1">support@campuspdf.in</p>
          </div>
          <div className="card p-5">
            <Clock className="h-5 w-5 text-indigo-700 mb-2" />
            <h2 className="font-semibold text-slate-900 text-sm">Support Hours</h2>
            <p className="text-sm text-slate-600 mt-1">Mon – Sat, 9:00 AM – 6:00 PM IST</p>
          </div>
          <div className="card p-5">
            <MessageSquare className="h-5 w-5 text-indigo-700 mb-2" />
            <h2 className="font-semibold text-slate-900 text-sm">Response Time</h2>
            <p className="text-sm text-slate-600 mt-1">Typically within 24 business hours</p>
          </div>
        </div>

        <div className="md:col-span-2 card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Order ID (if applicable)
              </label>
              <input
                type="text"
                value={form.orderId}
                onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                placeholder="e.g. order_..."
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Message *</label>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="input-field"
                placeholder="Describe your question or issue..."
              />
            </div>

            <button type="submit" className="btn-primary w-full sm:w-auto">
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Contact;

