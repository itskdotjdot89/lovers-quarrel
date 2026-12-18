import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Lock, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { ALBUM_BUCKET, db } from '@/lib/db';
import { groupByMonth } from '@/lib/months';
import { hapticSuccess } from '@/lib/haptics';

interface Photo {
  id: string;
  user_id: string;
  storage_path: string;
  caption: string | null;
  created_at: string;
  url?: string;
}

/** Shrink a photo to at most 1600px on its long side before uploading. */
async function prepareImage(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

const Album = ({ userId }: { userId: string }) => {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ file: File; preview: string } | null>(null);
  const [caption, setCaption] = useState('');
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);

  const photos = useQuery({
    queryKey: ['album', userId],
    retry: false,
    queryFn: async () => {
      const { data, error } = await db
        .from('album_photos')
        .select('id, user_id, storage_path, caption, created_at')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(300);
      if (error) throw error;
      const rows = (data ?? []) as Photo[];
      if (rows.length === 0) return rows;
      // Private bucket: photos are only reachable through short-lived signed links.
      const { data: signed, error: signError } = await db.storage.from(ALBUM_BUCKET).createSignedUrls(rows.map((r) => r.storage_path), 3600);
      if (signError) throw signError;
      const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
      return rows.map((r) => ({ ...r, url: urls.get(r.storage_path) }));
    },
  });
  const list = photos.data ?? [];

  useEffect(() => () => { if (pending) URL.revokeObjectURL(pending.preview); }, [pending]);

  const upload = useMutation({
    mutationFn: async () => {
      if (!pending) return;
      const blob = await prepareImage(pending.file);
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await db.storage.from(ALBUM_BUCKET).upload(path, blob, { contentType: blob.type || 'image/jpeg' });
      if (upErr) throw upErr;
      const { error } = await db.from('album_photos').insert({ user_id: userId, storage_path: path, caption: caption.trim() || null });
      if (error) {
        await db.storage.from(ALBUM_BUCKET).remove([path]);
        throw error;
      }
    },
    onSuccess: () => {
      setPending(null);
      setCaption('');
      hapticSuccess();
      toast.success('Photo added to your album');
      queryClient.invalidateQueries({ queryKey: ['album'] });
    },
    onError: (e) => {
      console.error('Album upload error', e);
      toast.error('Could not upload that photo. Please try again.');
    },
  });

  const remove = useMutation({
    mutationFn: async (photo: Photo) => {
      const { error } = await db.from('album_photos').delete().eq('id', photo.id);
      if (error) throw error;
      await db.storage.from(ALBUM_BUCKET).remove([photo.storage_path]);
    },
    onSuccess: () => {
      setOpenIndex(null);
      queryClient.invalidateQueries({ queryKey: ['album'] });
    },
    onError: () => toast.error('Could not delete that photo.'),
  });

  const step = (dir: 1 | -1) => setOpenIndex((i) => (i === null ? i : Math.min(list.length - 1, Math.max(0, i + dir))));
  const open = openIndex !== null ? list[openIndex] : null;
  const groups = groupByMonth(list, (p) => p.created_at);

  return (
    <div className="space-y-5">
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Choose a photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          if (file.size > 25 * 1024 * 1024) return toast.error('That photo is too large (25 MB max).');
          setPending({ file, preview: URL.createObjectURL(file) });
        }}
      />

      {pending ? (
        <div className="glass-card p-4 space-y-3">
          <img src={pending.preview} alt="Selected photo preview" className="w-full max-h-72 object-cover rounded-xl" />
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={300}
            placeholder="Add a caption (optional)"
            aria-label="Caption"
            className="w-full h-11 rounded-xl bg-black/30 border border-white/10 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-crimson-vivid/60"
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => { setPending(null); setCaption(''); }} className="press btn-ghost-glass flex-1 h-11 rounded-xl text-sm">Cancel</button>
            <button type="button" disabled={upload.isPending} onClick={() => upload.mutate()} className="press btn-crimson flex-1 h-11 rounded-xl font-semibold flex items-center justify-center gap-2">
              {upload.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Add to album
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => fileInput.current?.click()} className="press glass-card w-full p-5 flex items-center gap-4 text-left">
          <span className="w-12 h-12 rounded-xl bg-crimson-vivid/20 flex items-center justify-center shrink-0">
            <ImagePlus className="w-6 h-6 text-crimson-glow" />
          </span>
          <span>
            <span className="block font-display text-lg text-foreground">Add a photo</span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="w-3 h-3" /> Private: only the two of you can see it</span>
          </span>
        </button>
      )}

      {photos.isLoading ? (
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
      ) : photos.isError ? (
        <p className="glass-card p-5 text-center text-sm text-muted-foreground">The album can't be loaded right now. Please try again in a moment.</p>
      ) : groups.length === 0 ? (
        <p className="glass-card p-6 text-center text-sm text-muted-foreground">No photos yet. Add the first memory.</p>
      ) : (
        groups.map((group) => (
          <section key={group.label} className="space-y-3">
            <h2 className="font-display text-lg text-crimson-soft">{group.label}</h2>
            <div className="grid grid-cols-3 gap-2">
              {group.rows.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setOpenIndex(list.indexOf(photo))}
                  className="press aspect-square rounded-xl overflow-hidden bg-white/5 border border-white/10"
                  aria-label={photo.caption || 'Open photo'}
                >
                  {photo.url && <img src={photo.url} alt={photo.caption || 'Album photo'} loading="lazy" className="w-full h-full object-cover" />}
                </button>
              ))}
            </div>
          </section>
        ))
      )}

      {open && openIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col pt-safe pb-safe"
          role="dialog"
          aria-modal="true"
          aria-label="Photo"
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (dx < -50) step(1);
            else if (dx > 50) step(-1);
          }}
        >
          <div className="flex items-center justify-between px-4">
            <button type="button" aria-label="Close" onClick={() => setOpenIndex(null)} className="press w-10 h-10 rounded-full btn-ghost-glass flex items-center justify-center">
              <X className="w-5 h-5" />
            </button>
            <span className="text-xs text-muted-foreground">{openIndex + 1} / {list.length}</span>
            {open.user_id === userId ? (
              <button
                type="button"
                aria-label="Delete photo"
                onClick={() => window.confirm('Delete this photo for both of you?') && remove.mutate(open)}
                className="press w-10 h-10 rounded-full btn-ghost-glass flex items-center justify-center"
              >
                {remove.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              </button>
            ) : <span className="w-10" />}
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center relative px-2">
            {open.url && <img key={open.id} src={open.url} alt={open.caption || 'Album photo'} className="max-w-full max-h-full object-contain page-enter" />}
            {openIndex > 0 && (
              <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className="press absolute left-2 w-10 h-10 rounded-full btn-ghost-glass flex items-center justify-center">
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {openIndex < list.length - 1 && (
              <button type="button" aria-label="Next photo" onClick={() => step(1)} className="press absolute right-2 w-10 h-10 rounded-full btn-ghost-glass flex items-center justify-center">
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
          <div className="px-5 pt-3 text-center">
            {open.caption && <p className="font-card text-lg text-foreground">{open.caption}</p>}
            <p className="text-xs text-muted-foreground">{new Date(open.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Album;
