import { useEffect, useState } from 'react';
import { ref as dbRef, query, orderByChild, equalTo, get } from 'firebase/database';
import { rtdb } from '../firebase/firebase';
import { BlogCard } from '../components/BlogCard';
import { motion } from 'motion/react';

export function Home() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPosts() {
      try {
        const postsRef = dbRef(rtdb, 'posts');
        const q = query(
          postsRef,
          orderByChild('status'),
          equalTo('published')
        );
        const snapshot = await get(q);
        
        if (snapshot.exists()) {
          const fetchedPosts: any[] = [];
          snapshot.forEach((childSnapshot) => {
            fetchedPosts.push({
              id: childSnapshot.key,
              ...childSnapshot.val()
            });
          });
          
          // Sort by createdAt desc manually since RTDB can only order by one field
          fetchedPosts.sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();
            return dateB - dateA;
          });
          
          setPosts(fetchedPosts.slice(0, 10)); // limit to 10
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
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-16 border-b border-zinc-200 pb-12 dark:border-zinc-800"
      >
        <h1 className="text-5xl font-bold tracking-tighter text-zinc-900 dark:text-zinc-50 sm:text-7xl">
          Stay curious.
        </h1>
        <p className="mt-6 max-w-2xl text-xl text-zinc-600 dark:text-zinc-400">
          Discover stories, thinking, and expertise from writers on any topic.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-3 lg:gap-8">
        <div className="lg:col-span-2">
          {loading ? (
            <div className="space-y-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
              ))}
            </div>
          ) : posts.length > 0 ? (
            <div className="flex flex-col">
              {posts.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <p className="text-zinc-500">No posts found.</p>
          )}
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-24 space-y-8">
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Discover more of what matters to you</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Technology', 'Design', 'Culture', 'Programming', 'Productivity', 'Business'].map((tag) => (
                  <span key={tag} className="rounded-full bg-zinc-100 px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 cursor-pointer transition-colors">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
