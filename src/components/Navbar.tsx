import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/Button';
import { PenSquare, LogOut, LayoutDashboard, Moon, Sun } from 'lucide-react';

export function Navbar() {
  const { user, isAdmin, loginWithGoogle, logout } = useAuth();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (document.documentElement.classList.contains('dark')) {
      setIsDark(true);
    }
  }, []);

  const toggleDark = () => {
    document.documentElement.classList.toggle('dark');
    setIsDark(!isDark);
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-zinc-200/50 bg-white/70 backdrop-blur-xl dark:border-zinc-800/50 dark:bg-zinc-950/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <motion.div 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-6"
        >
          <Link to="/" className="text-2xl font-black tracking-tighter text-zinc-900 dark:text-zinc-50">
            PradsBlog<span className="text-zinc-400">.</span>
          </Link>
        </motion.div>

        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={toggleDark} className="h-8 w-8 p-0 rounded-full">
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {user ? (
            <>
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="hidden sm:flex gap-2">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Button>
              </Link>
              <Link to="/write">
                <Button variant="ghost" size="sm" className="hidden sm:flex gap-2">
                  <PenSquare className="h-4 w-4" />
                  Write
                </Button>
              </Link>
              <div className="flex items-center gap-3 pl-4 border-l border-zinc-200 dark:border-zinc-800">
                <motion.img
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`}
                  alt={user.displayName || 'User'}
                  className="h-9 w-9 rounded-full border-2 border-white shadow-lg dark:border-zinc-800"
                />
                <Button variant="ghost" size="sm" onClick={logout} className="gap-2 rounded-full hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30">
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </div>
            </>
          ) : (
            <Link to="/auth">
              <Button size="sm">
                Sign In
              </Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
