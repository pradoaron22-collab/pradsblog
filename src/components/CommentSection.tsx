import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ref as dbRef, get, set, push, remove, query, orderByChild, equalTo, runTransaction } from 'firebase/database';
import { rtdb } from '../firebase/firebase';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';
import { Button } from './ui/Button';
import { Trash2 } from 'lucide-react';

interface CommentSectionProps {
  postId: string;
  onCommentAdded: () => void;
  onCommentDeleted: () => void;
}

export function CommentSection({ postId, onCommentAdded, onCommentDeleted }: CommentSectionProps) {
  const { user, isAdmin } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchComments() {
      try {
        const commentsRef = dbRef(rtdb, 'comments');
        const q = query(commentsRef, orderByChild('postId'), equalTo(postId));
        const snapshot = await get(q);
        
        if (snapshot.exists()) {
          const fetchedComments: any[] = [];
          snapshot.forEach((childSnap) => {
            fetchedComments.push({
              id: childSnap.key,
              ...childSnap.val()
            });
          });
          fetchedComments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setComments(fetchedComments);
        } else {
          setComments([]);
        }
      } catch (error) {
        console.error("Error fetching comments:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchComments();
  }, [postId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;
    setSubmitting(true);

    try {
      const commentData = {
        postId,
        authorId: user.uid,
        authorName: user.displayName || 'Anonymous',
        authorPhoto: user.photoURL || '',
        content: newComment.trim(),
        createdAt: new Date().toISOString()
      };

      const newCommentRef = push(dbRef(rtdb, 'comments'));
      await set(newCommentRef, commentData);
      
      // Update post comments count
      const postCommentsRef = dbRef(rtdb, `posts/${postId}/commentsCount`);
      await runTransaction(postCommentsRef, (currentCount) => {
        return (currentCount || 0) + 1;
      });

      // Optimistically add to UI
      setComments([{ id: newCommentRef.key, ...commentData }, ...comments]);
      setNewComment('');
      onCommentAdded();
    } catch (error) {
      console.error("Error adding comment:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    
    try {
      await remove(dbRef(rtdb, `comments/${commentId}`));
      
      // Update post comments count
      const postCommentsRef = dbRef(rtdb, `posts/${postId}/commentsCount`);
      await runTransaction(postCommentsRef, (currentCount) => {
        return Math.max(0, (currentCount || 0) - 1);
      });

      setComments(comments.filter(c => c.id !== commentId));
      onCommentDeleted();
    } catch (error) {
      console.error("Error deleting comment:", error);
    }
  };

  return (
    <div className="mt-16 border-t border-zinc-200 pt-12 dark:border-zinc-800">
      <h3 className="mb-8 text-2xl font-bold text-zinc-900 dark:text-zinc-50">Discussions ({comments.length})</h3>

      {user ? (
        <form onSubmit={handleSubmit} className="mb-12">
          <div className="flex items-start gap-4">
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              alt={user.displayName || 'User'}
              className="h-10 w-10 rounded-full"
            />
            <div className="flex-1">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="What are your thoughts?"
                className="w-full resize-none rounded-xl border border-zinc-200 bg-white p-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:ring-zinc-300"
                rows={3}
              />
              <div className="mt-2 flex justify-end">
                <Button type="submit" disabled={!newComment.trim() || submitting} size="sm">
                  {submitting ? 'Posting...' : 'Respond'}
                </Button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="mb-12 rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
          <p className="text-zinc-600 dark:text-zinc-400">Sign in to leave a response.</p>
        </div>
      )}

      <div className="space-y-6">
        {loading ? (
          <p className="text-zinc-500">Loading discussion...</p>
        ) : comments.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-zinc-100 p-12 text-center dark:border-zinc-900">
            <p className="text-zinc-500">No discussions yet. Be the first to start the conversation!</p>
          </div>
        ) : (
          comments.map((comment, index) => (
            <motion.div 
              key={comment.id} 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="group flex gap-4 rounded-2xl border border-transparent p-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
            >
              <img 
                src={comment.authorPhoto || `https://ui-avatars.com/api/?name=${comment.authorName}`} 
                alt={comment.authorName}
                className="h-10 w-10 rounded-full border border-zinc-100 dark:border-zinc-800"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">{comment.authorName || 'Guest User'}</span>
                    <span className="mx-2 text-zinc-300 dark:text-zinc-700">·</span>
                    <span className="text-xs font-medium text-zinc-400">
                      {comment.createdAt ? format(new Date(comment.createdAt), 'MMM d, yyyy') : 'Just now'}
                    </span>
                  </div>
                  {(user?.uid === comment.authorId || isAdmin) && (
                    <motion.button 
                      whileHover={{ scale: 1.1, color: '#ef4444' }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleDelete(comment.id)}
                      className="text-zinc-300 transition-colors group-hover:text-zinc-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </motion.button>
                  )}
                </div>
                <p className="mt-1 leading-relaxed text-zinc-700 dark:text-zinc-300">{comment.content}</p>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
