import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ref as dbRef, get, set, remove, query, orderByChild, equalTo, runTransaction } from 'firebase/database';
import { rtdb } from '../firebase/firebase';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';
import Markdown from 'react-markdown';
import { motion } from 'motion/react';
import { Heart, MessageCircle, Share2, Eye } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { CommentSection } from '../components/CommentSection';

export function BlogDetails() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hasLiked, setHasLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);

  useEffect(() => {
    async function fetchPost() {
      if (!slug) return;
      try {
        const postsRef = dbRef(rtdb, 'posts');
        const q = query(postsRef, orderByChild('slug'), equalTo(slug));
        const snapshot = await get(q);
        
        if (snapshot.exists()) {
          const postData = Object.entries(snapshot.val())[0];
          const [postId, postValues] = postData as [string, any];
          setPost({ id: postId, ...postValues });
          
          if (user) {
            // Check if user liked the post
            const likeRef = dbRef(rtdb, `likes/${postId}_${user.uid}`);
            const likeSnap = await get(likeRef);
            setHasLiked(likeSnap.exists());

            // Handle unique view logic
            const uniqueViewRef = dbRef(rtdb, `unique_views/${postId}/${user.uid}`);
            const uniqueViewSnap = await get(uniqueViewRef);
            
            if (!uniqueViewSnap.exists()) {
              // Mark as viewed for this user globally
              await set(uniqueViewRef, true);
              
              // Increment global view count safely
              const viewsRef = dbRef(rtdb, `posts/${postId}/views`);
              await runTransaction(viewsRef, (currentViews) => {
                return (currentViews || 0) + 1;
              });
              
              setPost(prev => prev ? { ...prev, views: (prev.views || 0) + 1 } : prev);
            }
          } else {
             // For guest users, use local storage as best-effort unique check
             const viewedPosts = JSON.parse(localStorage.getItem('viewed_posts') || '[]');
             if (!viewedPosts.includes(postId)) {
               const viewsRef = dbRef(rtdb, `posts/${postId}/views`);
               await runTransaction(viewsRef, (currentViews) => {
                 return (currentViews || 0) + 1;
               });
               viewedPosts.push(postId);
               localStorage.setItem('viewed_posts', JSON.stringify(viewedPosts));
               setPost(prev => prev ? { ...prev, views: (prev.views || 0) + 1 } : prev);
             }
          }
        }
      } catch (error) {
        console.error("Error fetching post:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPost();
  }, [slug, user]);

  const handleLike = async () => {
    if (!user || !post || likeLoading) return;
    setLikeLoading(true);
    
    try {
      const likeId = `${post.id}_${user.uid}`;
      const likeRef = dbRef(rtdb, `likes/${likeId}`);
      const postRef = dbRef(rtdb, `posts/${post.id}/likesCount`);
      
      if (hasLiked) {
        await remove(likeRef);
        await runTransaction(postRef, (currentLikes) => {
          return (currentLikes || 0) - 1;
        });
        setPost({ ...post, likesCount: post.likesCount - 1 });
        setHasLiked(false);
      } else {
        await set(likeRef, {
          postId: post.id,
          userId: user.uid,
          createdAt: new Date().toISOString()
        });
        await runTransaction(postRef, (currentLikes) => {
          return (currentLikes || 0) + 1;
        });
        setPost({ ...post, likesCount: post.likesCount + 1 });
        setHasLiked(true);
      }
    } catch (error) {
      console.error("Error toggling like:", error);
    } finally {
      setLikeLoading(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-3xl px-4 py-24 sm:px-6 lg:px-8 animate-pulse bg-zinc-100 dark:bg-zinc-800 h-96 rounded-xl" />;
  }

  if (!post) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-zinc-500">Post not found.</div>;
  }

  const date = post.publishedAt || post.createdAt;

  return (
    <motion.article 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mb-12 text-center">
        <div className="mb-6 flex items-center justify-center gap-2 text-sm text-zinc-500">
          <span className="rounded-full bg-zinc-100 px-3 py-1 font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
            {post.category}
          </span>
          <span>·</span>
          <time dateTime={date instanceof Date ? date.toISOString() : date}>{date instanceof Date ? format(date, 'MMMM d, yyyy') : format(new Date(date), 'MMMM d, yyyy')}</time>
        </div>
        
        <motion.h1 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="mb-8 text-4xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl lg:text-7xl bg-gradient-to-r from-zinc-900 to-zinc-500 bg-clip-text text-transparent dark:from-white dark:to-zinc-500"
        >
          {post.title}
        </motion.h1>
        
        <div className="flex items-center justify-center gap-4">
          <img 
            src={post.authorPhoto || `https://ui-avatars.com/api/?name=${post.authorName}`} 
            alt={post.authorName}
            className="h-12 w-12 rounded-full border border-zinc-200 dark:border-zinc-800"
          />
          <div className="text-left">
            <p className="font-medium text-zinc-900 dark:text-zinc-50">{post.authorName}</p>
            <p className="text-sm text-zinc-500">Author</p>
          </div>
        </div>
      </div>

      <div className="my-8 flex items-center justify-between border-y border-zinc-200 py-6 dark:border-zinc-800">
        <div className="flex items-center gap-8">
          <motion.button 
            whileHover={{ scale: 1.1, rotate: [0, -10, 10, 0] }}
            whileTap={{ scale: 0.9 }}
            onClick={handleLike}
            disabled={likeLoading || !user}
            className={`group flex flex-col items-center gap-1 transition-colors ${hasLiked ? 'text-red-500' : 'text-zinc-500 hover:text-red-500'}`}
          >
            <div className={`rounded-2xl p-3 transition-colors ${hasLiked ? 'bg-red-50 dark:bg-red-950/30' : 'bg-zinc-100 dark:bg-zinc-900 group-hover:bg-red-50 dark:group-hover:bg-red-950/20'}`}>
              <Heart className={`h-6 w-6 ${hasLiked ? 'fill-current' : ''}`} />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest">{post.likesCount || 0} Appreciation</span>
          </motion.button>

          <motion.div 
            whileHover={{ y: -2 }}
            className="flex flex-col items-center gap-1 text-zinc-500"
          >
            <div className="rounded-2xl bg-zinc-100 p-3 dark:bg-zinc-900">
              <MessageCircle className="h-6 w-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest">{post.commentsCount || 0} Discussions</span>
          </motion.div>

          <motion.div 
            whileHover={{ y: -2 }}
            className="flex flex-col items-center gap-1 text-zinc-500"
          >
            <div className="rounded-2xl bg-zinc-100 p-3 dark:bg-zinc-900">
              <Eye className="h-6 w-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest">{post.views || 0} Views</span>
          </motion.div>
        </div>
        
        <motion.button 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="rounded-full bg-zinc-900 p-3 text-white transition-transform hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900"
        >
          <Share2 className="h-5 w-5" />
        </motion.button>
      </div>

      {post.featuredImage && (
        <motion.figure 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.5 }}
          className="group relative mb-12 overflow-hidden rounded-3xl shadow-2xl shadow-zinc-200 dark:shadow-none"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent transition-opacity group-hover:opacity-0" />
          <img 
            src={post.featuredImage} 
            alt={post.title}
            className="w-full object-cover transition-transform duration-700 group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
        </motion.figure>
      )}

      <div className="prose prose-zinc mx-auto max-w-none dark:prose-invert prose-lg prose-headings:font-bold prose-a:text-zinc-900 dark:prose-a:text-zinc-100">
        <Markdown>{post.content}</Markdown>
      </div>

      {post.tags && post.tags.length > 0 && (
        <div className="mt-12 flex flex-wrap gap-2">
          {post.tags.map((tag: string) => (
            <span key={tag} className="rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <CommentSection 
        postId={post.id} 
        onCommentAdded={() => setPost({ ...post, commentsCount: post.commentsCount + 1 })}
        onCommentDeleted={() => setPost({ ...post, commentsCount: Math.max(0, post.commentsCount - 1) })}
      />
    </motion.article>
  );
}
