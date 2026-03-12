import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import { Heart, MessageCircle, Eye } from 'lucide-react';

interface BlogCardProps {
  post: {
    id: string;
    title: string;
    slug: string;
    content: string;
    authorName: string;
    authorPhoto?: string;
    category: string;
    featuredImage?: string;
    publishedAt?: any;
    createdAt: any;
    likesCount: number;
    commentsCount: number;
  };
}

export function BlogCard({ post }: BlogCardProps) {
  const dateValue = post.publishedAt || post.createdAt;
  const date = dateValue ? new Date(dateValue) : new Date();
  
  return (
    <motion.article 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01, z: 10 }}
      className="group relative flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10 border-b border-zinc-200 dark:border-zinc-800 py-12 transition-all first:pt-0"
    >
      <div className="flex-1 space-y-4">
        <div className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
          <img 
            src={post.authorPhoto || `https://ui-avatars.com/api/?name=${post.authorName}`} 
            alt={post.authorName}
            className="h-6 w-6 rounded-full"
          />
          <span className="font-medium text-zinc-900 dark:text-zinc-100">{post.authorName}</span>
          <span>·</span>
          <time dateTime={date.toISOString()}>{format(date, 'MMM d, yyyy')}</time>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
            {post.category}
          </span>
        </div>
        
        <Link to={`/blog/${post.slug}`} className="block">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 group-hover:underline">
            {post.title}
          </h2>
          <p className="mt-2 line-clamp-2 text-zinc-600 dark:text-zinc-400">
            {post.content.replace(/[#*`_]/g, '').substring(0, 150)}...
          </p>
        </Link>
        
        <div className="flex items-center gap-6 text-sm text-zinc-500">
          <span className="flex items-center gap-1.5 font-medium transition-colors group-hover:text-red-500">
            <Heart className="h-4 w-4" />
            {post.likesCount || 0} Appreciation
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <MessageCircle className="h-4 w-4" />
            {post.commentsCount || 0} Discussions
          </span>
        </div>
      </div>
      
      {post.featuredImage && (
        <Link to={`/blog/${post.slug}`} className="block sm:w-2/5">
          <motion.div 
            whileHover={{ rotateY: -10, rotateX: 5 }}
            className="aspect-[16/10] w-full overflow-hidden rounded-3xl bg-zinc-100 shadow-xl shadow-zinc-200/50 dark:bg-zinc-800 dark:shadow-none"
            style={{ perspective: 1000 }}
          >
            <img 
              src={post.featuredImage} 
              alt={post.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
          </motion.div>
        </Link>
      )}
    </motion.article>
  );
}
