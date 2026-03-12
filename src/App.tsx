import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Home } from './pages/Home';
import { BlogDetails } from './pages/BlogDetails';
import { AdminDashboard } from './pages/dashboard/AdminDashboard';
import { CreatePost } from './pages/dashboard/CreatePost';
import { EditPost } from './pages/dashboard/EditPost';
import { Auth } from './pages/Auth';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex min-h-screen flex-col bg-white text-zinc-900 selection:bg-zinc-200 dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-800">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/blog/:slug" element={<BlogDetails />} />
              <Route path="/dashboard" element={<AdminDashboard />} />
              <Route path="/write" element={<CreatePost />} />
              <Route path="/edit/:id" element={<EditPost />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}
