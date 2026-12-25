import { RefreshCw, ImageOff } from 'lucide-react';
import { VectorIllustration, VectorShape } from '../types/game';

interface VectorArtworkProps {
  word: string;
  illustration: VectorIllustration | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function renderShape(shape: VectorShape, idx: number) {
  const key = `${shape.kind}-${idx}`;
  const commonProps = {
    opacity: shape.opacity ?? 1,
  };

  switch (shape.kind) {
    case 'rect': {
      const transform = shape.rotate
        ? `rotate(${shape.rotate} ${shape.x + shape.width / 2} ${shape.y + shape.height / 2})`
        : undefined;
      return (
        <rect
          key={key}
          x={shape.x}
          y={shape.y}
          width={shape.width}
          height={shape.height}
          rx={shape.rx}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke && shape.stroke !== 'none' ? shape.stroke : undefined}
          strokeWidth={shape.strokeWidth}
          transform={transform}
          {...commonProps}
        />
      );
    }
    case 'circle':
      return (
        <circle
          key={key}
          cx={shape.cx}
          cy={shape.cy}
          r={shape.r}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke && shape.stroke !== 'none' ? shape.stroke : undefined}
          strokeWidth={shape.strokeWidth}
          {...commonProps}
        />
      );
    case 'ellipse': {
      const transform = shape.rotate
        ? `rotate(${shape.rotate} ${shape.cx} ${shape.cy})`
        : undefined;
      return (
        <ellipse
          key={key}
          cx={shape.cx}
          cy={shape.cy}
          rx={shape.rx}
          ry={shape.ry}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke && shape.stroke !== 'none' ? shape.stroke : undefined}
          strokeWidth={shape.strokeWidth}
          transform={transform}
          {...commonProps}
        />
      );
    }
    case 'line':
      return (
        <line
          key={key}
          x1={shape.x1}
          y1={shape.y1}
          x2={shape.x2}
          y2={shape.y2}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth ?? 2}
          strokeLinecap="round"
          {...commonProps}
        />
      );
    case 'polygon':
      return (
        <polygon
          key={key}
          points={shape.points}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke && shape.stroke !== 'none' ? shape.stroke : undefined}
          strokeWidth={shape.strokeWidth}
          strokeLinejoin="round"
          {...commonProps}
        />
      );
    case 'path': {
      const transform = shape.rotate ? `rotate(${shape.rotate} 200 150)` : undefined;
      return (
        <path
          key={key}
          d={shape.d}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke && shape.stroke !== 'none' ? shape.stroke : undefined}
          strokeWidth={shape.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          transform={transform}
          {...commonProps}
        />
      );
    }
    default:
      return null;
  }
}

export function VectorArtwork({ word, illustration, loading, error, onRetry }: VectorArtworkProps) {
  if (loading) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-md border border-[#E0DBD1] bg-[#EFECE4] p-6 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D5CFC2] border-t-[#2446B8]" />
        <p className="mt-4 text-sm font-medium text-[#1B1F24]">
          Illustrating &ldquo;{word}&rdquo;
        </p>
        <p className="mt-1 text-xs text-[#57606A]">
          Generating editorial vector artwork
        </p>
      </div>
    );
  }

  if (error || !illustration) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-md border border-[#E0DBD1] bg-[#F6F4EF] p-6 text-center">
        <ImageOff className="h-7 w-7 text-[#57606A]" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-[#1B1F24]">
          Illustration unavailable
        </p>
        <p className="mt-1 max-w-xs text-xs text-[#57606A]">
          {error ?? 'Could not generate artwork for this word right now.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#CFC8BA] bg-white px-3.5 py-2 text-xs font-medium text-[#1B1F24] transition-colors hover:bg-[#EEEBE4] cursor-pointer min-h-[36px]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry Illustration
        </button>
      </div>
    );
  }

  const gradId = `gwc-bg-${word.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;

  return (
    <figure className="w-full animate-gwc-reveal">
      <div className="overflow-hidden rounded-md border border-[#E0DBD1] bg-white">
        <svg
          viewBox="0 0 400 300"
          className="block aspect-[4/3] w-full"
          role="img"
          aria-label={`${illustration.title}: ${illustration.caption}`}
        >
          <defs>
            {illustration.accentBackground && (
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={illustration.background} />
                <stop offset="100%" stopColor={illustration.accentBackground} />
              </linearGradient>
            )}
          </defs>
          <rect
            x="0"
            y="0"
            width="400"
            height="300"
            fill={illustration.accentBackground ? `url(#${gradId})` : illustration.background}
          />
          {illustration.shapes.map((shape, index) => renderShape(shape, index))}
        </svg>
      </div>
      <figcaption className="mt-2.5 flex items-baseline justify-between gap-4 text-xs text-[#57606A]">
        <span className="font-medium text-[#1B1F24]">{illustration.title}</span>
        <span className="truncate text-right">{illustration.caption}</span>
      </figcaption>
    </figure>
  );
}
