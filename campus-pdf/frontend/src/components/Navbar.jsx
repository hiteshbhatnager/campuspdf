import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Menu,
  X,
  User,
  LogOut,
  LayoutDashboard,
  ShoppingBag,
  History,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    setMobileOpen(false);
    toast.success('Signed out safely');
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'
    }`;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-navy-800 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg text-navy-900 tracking-tight">CampusPDF</span>
              <span className="hidden sm:block text-[11px] text-slate-500 -mt-1">
                Student Study Marketplace
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            <NavLink to="/marketplace" className={navClass}>
              Marketplace
            </NavLink>
            <NavLink to="/about" className={navClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={navClass}>
              Support
            </NavLink>

            {!user ? (
              <div className="flex items-center gap-3 pl-2">
                <Link to="/login" className="btn-secondary text-sm py-2 px-4">
                  Log In
                </Link>
                <Link to="/register" className="btn-primary text-sm py-2 px-4">
                  Create Account
                </Link>
              </div>
            ) : (
              <div className="relative pl-2">
                <button
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <span className="h-6 w-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                    {user.name?.charAt(0).toUpperCase()}
                  </span>
                  <span>{user.name?.split(' ')[0]}</span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </button>

                {menuOpen && (
                  <div
                    onMouseLeave={() => setMenuOpen(false)}
                    className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-50"
                  >
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>

                    {user.role === 'admin' ? (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <ShieldCheck className="h-4 w-4 text-indigo-600" /> Admin Panel
                      </Link>
                    ) : (
                      <>
                        <Link
                          to="/dashboard"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <LayoutDashboard className="h-4 w-4 text-slate-500" /> Student Dashboard
                        </Link>
                        <Link
                          to="/purchases"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <ShoppingBag className="h-4 w-4 text-slate-500" /> My Purchases
                        </Link>
                        <Link
                          to="/purchase-history"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <History className="h-4 w-4 text-slate-500" /> Purchase History
                        </Link>
                        <Link
                          to="/profile"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <User className="h-4 w-4 text-slate-500" /> Profile Settings
                        </Link>
                      </>
                    )}

                    <div className="my-1 border-t border-slate-100" />
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>

          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden py-4 border-t border-slate-100 space-y-2">
            <Link to="/marketplace" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
              Marketplace
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
              About
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
              Support
            </Link>
            {!user ? (
              <div className="flex gap-3 pt-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary flex-1 text-sm py-2">
                  Log In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary flex-1 text-sm py-2">
                  Sign Up
                </Link>
              </div>
            ) : (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                {user.role === 'admin' ? (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-indigo-700">
                    Admin Panel
                  </Link>
                ) : (
                  <>
                    <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
                      Dashboard
                    </Link>
                    <Link to="/purchases" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
                      My Purchases
                    </Link>
                    <Link to="/purchase-history" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
                      Purchase History
                    </Link>
                    <Link to="/profile" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
                      Profile
                    </Link>
                  </>
                )}
                <button onClick={handleLogout} className="block w-full text-left py-2 text-sm font-medium text-red-600">
                  Sign Out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;

