import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ref as dbRef, get, update } from 'firebase/database';
import { rtdb } from '../../firebase/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { motion } from 'motion/react';

export function EditPost() {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: '',
    tags: '',
    featuredImage: '',
    status: 'draft'
  });

  useEffect(() => {
    async function fetchPost() {
      if (!id || !user) return;
      try {
        const snapshot = await get(dbRef(rtdb, `posts/${id}`));
        if (snapshot.exists()) {
          const data = snapshot.val();
          
          if (data.authorId !== user.uid && !isAdmin) {
            navigate('/dashboard');
            return;
          }

          setFormData({
            title: data.title || '',
            content: data.content || '',
            category: data.category || '',
            tags: data.tags ? data.tags.join(', ') : '',
            featuredImage: data.featuredImage || '',
            status: data.status || 'draft'
          });
        } else {
          navigate('/dashboard');
        }
      } catch (error) {
        console.error("Error fetching post:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPost();
  }, [id, user, isAdmin, navigate]);

  if (!user) {
    return <div className="p-12 text-center text-red-500 font-bold">Please sign in to edit a post.</div>;
  }

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id) return;
    setSaving(true);

    try {
      let imageUrl = formData.featuredImage;

      if (imageFile) {
        imageUrl = await fileToBase64(imageFile);
      }

      const slug = generateSlug(formData.title);
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
      
      const postData = {
        title: formData.title,
        slug,
        content: formData.content,
        category: formData.category,
        tags: tagsArray,
        featuredImage: imageUrl,
        status: formData.status,
        updatedAt: new Date().toISOString(),
        ...(formData.status === 'published' ? { publishedAt: new Date().toISOString() } : {})
      };

      await update(dbRef(rtdb, `posts/${id}`), postData);
      navigate('/dashboard');
    } catch (error) {
      console.error("Error updating post:", error);
      alert("Failed to update post. Check console for details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-zinc-500">Loading post...</div>;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mb-12 text-center"
      >
        <h1 className="text-4xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-6xl bg-gradient-to-br from-zinc-900 via-zinc-600 to-zinc-400 bg-clip-text text-transparent dark:from-white dark:via-zinc-400 dark:to-zinc-600">
          Refine your story.
        </h1>
        <p className="mt-4 text-lg text-zinc-500">Update your content for your readers.</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className="rounded-3xl border border-zinc-200/50 bg-white/50 p-8 backdrop-blur-xl dark:border-zinc-800/50 dark:bg-zinc-950/50 shadow-2xl shadow-zinc-200/50 dark:shadow-none"
      >
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Title</label>
              <Input 
                id="title"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="mt-1 text-lg font-semibold"
                placeholder="Title"
              />
            </div>

            <div>
              <label htmlFor="featuredImage" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Featured Image</label>
              <div className="mt-1 flex items-center gap-4">
                <Input 
                  id="imageFile"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="flex-1"
                />
                <span className="text-sm text-zinc-500">OR</span>
                <Input 
                  id="featuredImage"
                  value={formData.featuredImage}
                  onChange={(e) => setFormData({ ...formData, featuredImage: e.target.value })}
                  className="flex-1"
                  placeholder="Image URL"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Category</label>
                <Input 
                  id="category"
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="mt-1"
                  placeholder="Technology"
                />
              </div>
              <div>
                <label htmlFor="tags" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Tags (comma separated)</label>
                <Input 
                  id="tags"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="mt-1"
                  placeholder="react, web, design"
                />
              </div>
            </div>

            <div>
              <label htmlFor="content" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Content (Markdown)</label>
              <textarea
                id="content"
                required
                rows={15}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="mt-1 block w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300"
                placeholder="Write your story here..."
              />
            </div>

            <div>
              <label htmlFor="status" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Status</label>
              <select
                id="status"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="mt-1 block w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus-visible:ring-zinc-300"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-8">
            <Button type="button" variant="outline" onClick={() => navigate('/dashboard')} className="rounded-full px-8">
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="rounded-full px-8 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 hover:scale-105 transition-transform active:scale-95">
              {saving ? 'Updating...' : 'Update Story'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
