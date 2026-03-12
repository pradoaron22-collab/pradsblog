import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ref as dbRef, query, orderByChild, get, remove, equalTo, update } from 'firebase/database';
import { rtdb } from '../../firebase/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import { PenSquare, Trash2, Edit, Plus, FileText, Eye, Heart, MessageCircle, RotateCcw } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPosts() {
      if (!user) return;
      try {
        const postsRef = dbRef(rtdb, 'posts');
        const q = isAdmin 
          ? query(postsRef, orderByChild('createdAt'))
          : query(postsRef, orderByChild('authorId'), equalTo(user.uid));
        
        const snapshot = await get(q);
        
        if (snapshot.exists()) {
          const fetchedPosts: any[] = [];
          snapshot.forEach((childSnap) => {
            fetchedPosts.push({
              id: childSnap.key,
              ...childSnap.val()
            });
          });
          // Sort descending
          fetchedPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setPosts(fetchedPosts);
        } else {
          setPosts([]);
        }
      } catch (error) {
        console.error("Error fetching posts:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPosts();
  }, [user, isAdmin]);

  const handleResetInsights = async (postId: string) => {
    if (!window.confirm('Reset all insights (Views, Appreciation, Discussions) for this post? This will NOT delete comments, just the counters.')) return;
    
    try {
      // 1. Reset counters on the post
      await update(dbRef(rtdb, `posts/${postId}`), {
        views: 0,
        likesCount: 0,
        commentsCount: 0
      });
      
      // 2. Clear unique views for this post
      await remove(dbRef(rtdb, `unique_views/${postId}`));
      
      // 3. Clear likes for this post
      // (Actually clearing likes would require querying all likes by postId, let's just reset the counter for now to be safe)
      
      // Update local state
      setPosts(posts.map(p => p.id === postId ? { ...p, views: 0, likesCount: 0, commentsCount: 0 } : p));
    } catch (error) {
      console.error("Error resetting insights:", error);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    
    try {
      await remove(dbRef(rtdb, `posts/${postId}`));
      setPosts(posts.filter(p => p.id !== postId));
    } catch (error) {
      console.error("Error deleting post:", error);
    }
  };

  if (!user) {
    return <div className="p-12 text-center text-red-500">Please sign in to view your dashboard.</div>;
  }

  const totalPosts = posts.length;
  const publishedPosts = posts.filter(p => p.status === 'published').length;
  const totalAppreciation = posts.reduce((acc, p) => acc + (p.likesCount || 0), 0);
  const totalViews = posts.reduce((acc, p) => acc + (p.views || 0), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Dashboard</h1>
          <p className="text-zinc-500">Manage your blog posts and content.</p>
        </div>
        <Link to="/write">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New Post
          </Button>
        </Link>
      </div>

      <div className="mb-12 grid grid-cols-1 gap-6 sm:grid-cols-4">
        {[
          { label: 'Total Content', value: totalPosts, icon: FileText, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/20' },
          { label: 'Total Views', value: totalViews, icon: Eye, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-950/20' },
          { label: 'Published', value: publishedPosts, icon: PenSquare, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-950/20' },
          { label: 'Appreciation', value: totalAppreciation, icon: Heart, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-950/20' },
        ].map((stat, i) => (
          <motion.div 
            key={stat.label}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ 
              scale: 1.05, 
              rotateX: 5, 
              rotateY: -5,
              z: 50
            }}
            transition={{ delay: i * 0.1, type: "spring", stiffness: 300 }}
            className="group relative flex items-center gap-4 overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-200/50 dark:border-zinc-800 dark:bg-zinc-950 dark:shadow-none"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div className={`rounded-2xl p-4 transition-transform group-hover:scale-110 ${stat.bg} ${stat.color}`}>
              <stat.icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-zinc-400 uppercase">{stat.label}</p>
              <p className="text-3xl font-black text-zinc-900 dark:text-zinc-50">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-600 dark:text-zinc-400">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50">
              <tr>
                <th className="px-6 py-4 font-medium">Post</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium">Stats</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">Loading posts...</td>
                </tr>
              ) : posts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">No posts found. Create one!</td>
                </tr>
              ) : (
                posts.map((post) => (
                  <tr key={post.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">{post.title}</div>
                      <div className="text-xs text-zinc-500">{post.category}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        post.status === 'published' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                      }`}>
                        {post.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {post.createdAt ? format(new Date(post.createdAt), 'MMM d, yyyy') : ''}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3 text-xs">
                        <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {post.views || 0}</span>
                        <span className="flex items-center gap-1"><Heart className="h-3 w-3" /> {post.likesCount || 0}</span>
                        <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" /> {post.commentsCount || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/edit/${post.id}`}>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        <motion.button 
                          whileHover={{ scale: 1.1, rotate: 180 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleResetInsights(post.id)}
                          className="h-8 w-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                          title="Reset Insights"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </motion.button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleDelete(post.id)}
                          className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
