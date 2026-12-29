import React, { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { getSignedMediaUrl, uploadPrivateMedia } from '../../lib/storage';
import { useApp } from '../../context/AppContext';
import { PolaroidCard } from './EditorialPrimitives';

export function PrivatePhotoGallery({
  paths,
  folder,
  onChange,
  captionPrefix = 'Moment',
}: {
  paths: string[];
  folder: string;
  onChange: (nextPaths: string[]) => void;
  captionPrefix?: string;
}) {
  const { user } = useApp();
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function resolveUrls() {
      const entries: Array<[string, string]> = [];
      for (const p of paths) {
        if (urls[p]) {
          entries.push([p, urls[p]]);
          continue;
        }
        const signed = await getSignedMediaUrl(p);
        if (signed) entries.push([p, signed]);
      }
      if (active) {
        setUrls(Object.fromEntries(entries));
      }
    }
    if (paths.length > 0) void resolveUrls();
    else setUrls({});
    return () => {
      active = false;
    };
  }, [paths]);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length || !user) return;
    setUploading(true);
    setError(null);
    const added: string[] = [];
    for (const file of files) {
      const res = await uploadPrivateMedia(user.id, folder, file);
      if (res.error) {
        setError(res.error);
      } else if (res.path) {
        added.push(res.path);
      }
    }
    if (added.length > 0) {
      onChange([...paths, ...added]);
    }
    setUploading(false);
    e.target.value = '';
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-muted)]">
          Private Photos ({paths.length})
        </span>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-plum)] transition hover:bg-[var(--bg-pink)]">
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-cherry)]" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5 text-[var(--accent-cherry)]" />
          )}
          <span>{uploading ? 'Uploading...' : 'Add Photo'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            className="hidden"
            onChange={(e) => void handleFileSelect(e)}
          />
        </label>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      {paths.length > 0 && (
        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          {paths.map((p, idx) => (
            <PolaroidCard
              key={p}
              caption={`${captionPrefix} #${idx + 1}`}
              tilt={idx % 2 === 0 ? 'left' : 'right'}
            >
              <div className="relative aspect-[4/3] w-full bg-[var(--bg-pink)]">
                {urls[p] ? (
                  <img
                    src={urls[p]}
                    alt={`${captionPrefix} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                    Loading photo...
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onChange(paths.filter((item) => item !== p))}
                  aria-label="Remove photo"
                  className="absolute top-2 right-2 rounded-full bg-black/55 p-1.5 text-white transition hover:bg-[var(--accent-cherry)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </PolaroidCard>
          ))}
        </div>
      )}
    </div>
  );
}
