import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { gameService } from '../../services/gameService';
import { assetUrl } from '../../services/api';

// Uploads a cover image to the API and reports back { id, url }
export default function ImageUpload({ previewUrl, onUploaded, onClear }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handle = async (file) => {
    if (!file) return;
    setError('');
    if (file.size > 3 * 1024 * 1024) return setError('Image is larger than 3 MB.');
    setBusy(true);
    try {
      onUploaded(await gameService.uploadImage(file));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {previewUrl ? (
        <div className="relative overflow-hidden rounded-lg border border-ink-600">
          <img src={assetUrl(previewUrl)} alt="Cover preview" className="aspect-[16/9] w-full object-cover" />
          <button type="button" onClick={onClear} className="absolute right-2 top-2 rounded-full bg-ink-950/80 p-1.5 text-paper hover:bg-ink-950" aria-label="Remove cover image">
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handle(e.dataTransfer.files[0]);
          }}
          className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-ink-500 bg-ink-950 text-paper-muted hover:border-lilac-400 hover:text-paper"
        >
          <ImagePlus size={24} />
          <span className="text-sm">{busy ? 'Uploading…' : 'Drop a screenshot or click to choose'}</span>
          <span className="text-xs text-paper-faint">PNG, JPEG, WebP or GIF, up to 3 MB</span>
        </button>
      )}
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => handle(e.target.files[0])} />
      {error && <p className="mt-1 text-xs text-coral">{error}</p>}
    </div>
  );
}
