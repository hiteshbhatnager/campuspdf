import { Link } from 'react-router-dom';
import { FileText, GraduationCap, BookOpen, Building2 } from 'lucide-react';
import { getBackendOrigin } from '../services/api';

const PAYMENTS_ENABLED = import.meta.env.VITE_PAYMENTS_ENABLED === 'true';

const PDFCard = ({ pdf }) => {
  const thumbSrc = pdf.thumbnail
    ? pdf.thumbnail.startsWith('http')
      ? pdf.thumbnail
      : `${getBackendOrigin()}${pdf.thumbnail}`
    : null;

  return (
    <article className="card hover:shadow-md hover:border-indigo-200 transition-all duration-200 flex flex-col overflow-hidden">
      <div className="relative h-40 bg-slate-100 flex items-center justify-center overflow-hidden border-b border-slate-100">
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={pdf.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center text-indigo-300">
            <FileText className="h-14 w-14" />
            <span className="text-[11px] font-medium text-slate-400 mt-1 uppercase tracking-wider">
              {pdf.category || 'Study PDF'}
            </span>
          </div>
        )}
        <span className="absolute top-3 left-3 bg-navy-800/90 text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
          {pdf.subject}
        </span>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-slate-900 text-base leading-snug line-clamp-2 mb-1.5">
          {pdf.title}
        </h3>
        <p className="text-xs text-slate-600 line-clamp-2 mb-3 leading-relaxed">
          {pdf.description}
        </p>

        <div className="mt-auto space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
              {pdf.course}
            </span>
            <span>Sem {pdf.semester}</span>
            <span className="inline-flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5 text-slate-400" />
              {pdf.pageCount} pages
            </span>
          </div>

          {pdf.college && (
            <div className="flex items-center gap-1 text-xs text-slate-500 truncate">
              <Building2 className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
              <span className="truncate">{pdf.college}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div>
              <span className="text-lg font-bold text-navy-900">₹{pdf.price}</span>
              <span className="text-[11px] text-slate-400 ml-1">INR</span>
            </div>
            <Link to={`/pdfs/${pdf._id}`} className="btn-primary text-xs py-2 px-3.5">
              {PAYMENTS_ENABLED ? 'View & Buy' : 'View Details'}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};

export default PDFCard;

