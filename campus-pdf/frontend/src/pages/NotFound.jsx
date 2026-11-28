import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center">
    <p className="text-7xl font-extrabold text-indigo-100 mb-3">404</p>
    <h1 className="text-2xl font-bold text-navy-900 mb-2">Page Not Found</h1>
    <p className="text-sm text-slate-600 max-w-md mb-6">
      The page you are looking for does not exist or may have been moved.
    </p>
    <div className="flex gap-3">
      <Link to="/" className="btn-primary text-sm">
        Go Home
      </Link>
      <Link to="/marketplace" className="btn-secondary text-sm">
        Browse Marketplace
      </Link>
    </div>
  </div>
);

export default NotFound;

