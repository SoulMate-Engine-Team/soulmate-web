// Gameplay GIF shown at one fixed size. GIFs come in many shapes (799x874, 1200x1200, 16:9 ...), so the
// frame has a fixed height and object-contain scales every GIF to fit it without cropping or stretching.
// Leftover space shows the sunken well colour.
export default function GameGif({ src, title, className = '' }) {
  return (
    <div className={`flex h-[320px] items-center justify-center overflow-hidden bg-sunken sm:h-[480px] ${className}`} data-channel="games">
      <img src={src} alt={`${title} gameplay`} className="h-full w-full object-contain" loading="lazy" />
    </div>
  );
}
