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
        <div className="relative border border-line-strong">
          <img src={assetUrl(previewUrl)} alt="Cover preview" className="aspect-[16/9] w-full object-cover" />
          <button type="button" onClick={onClear} className="btn-secondary btn-sm btn-icon absolute right-2 top-2 bg-void" aria-label="Remove cover image">
            <X size={14} />
          </button>
          <p className="micro border-t border-line-strong px-3 py-2 text-ink-faint">Fig. 01 · cover image</p>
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
          className="dotgrid flex aspect-[16/9] w-full flex-col items-center justify-center gap-3 border border-dashed border-line-strong bg-sunken text-ink-muted transition-colors duration-fast ease-step hover:border-channel hover:text-ink"
        >
          <ImagePlus size={24} />
          <span className="log">{busy ? <>Uploading<span className="spin" /></> : 'Drop a screenshot or click to choose'}</span>
          <span className="micro text-ink-faint">PNG · JPEG · WebP · GIF · max 3 MB</span>
        </button>
      )}
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => handle(e.target.files[0])} />
      {error && <p className="mt-2 text-[12px] font-medium leading-4 text-signal" role="alert">ERR · {error}</p>}
    </div>
  );
}
