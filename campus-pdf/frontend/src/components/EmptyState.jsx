import { FileQuestion } from 'lucide-react';

const EmptyState = ({ title, description, action }) => (
  <div className="card p-12 text-center">
    <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
      <FileQuestion className="h-6 w-6 text-slate-400" />
    </div>
    <h3 className="text-base font-semibold text-slate-900 mb-1">{title}</h3>
    <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">{description}</p>
    {action}
  </div>
);

export default EmptyState;

