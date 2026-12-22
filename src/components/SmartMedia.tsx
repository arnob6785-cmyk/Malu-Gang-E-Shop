import React, { useEffect, useState } from 'react';
import { getCachedMediaUrl, isFsMediaUrl, resolveMediaUrl } from '../lib/storage';

export function useResolvedMediaUrl(url?: string | null): {
  src: string | null;
  loading: boolean;
} {
  const safeUrl = url?.trim() ?? '';
  const isFs = isFsMediaUrl(safeUrl);
  const immediate = safeUrl ? getCachedMediaUrl(safeUrl) : null;

  const [resolved, setResolved] = useState<string | null>(immediate);
  const [loading, setLoading] = useState<boolean>(Boolean(safeUrl && isFs && !immediate));

  useEffect(() => {
    if (!safeUrl) {
      setResolved(null);
      setLoading(false);
      return;
    }
    if (!isFs) {
      setResolved(safeUrl);
      setLoading(false);
      return;
    }

    const cached = getCachedMediaUrl(safeUrl);
    if (cached) {
      setResolved(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void resolveMediaUrl(safeUrl).then((dataUrl) => {
      if (cancelled) return;
      setResolved(dataUrl);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [safeUrl, isFs]);

  return { src: resolved, loading };
}

interface SmartImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallback?: React.ReactNode;
}

export function SmartImage({ src, fallback = null, alt = '', className = '', ...rest }: SmartImageProps) {
  const { src: resolved, loading } = useResolvedMediaUrl(src);

  if (loading) {
    return (
      <div
        aria-label={alt}
        className={`animate-pulse bg-hover-tint ${className}`}
      />
    );
  }

  if (!resolved) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      {...rest}
    />
  );
}

interface SmartVideoProps extends Omit<React.VideoHTMLAttributes<HTMLVideoElement>, 'src'> {
  src?: string | null;
}

export function SmartVideo({ src, className = '', ...rest }: SmartVideoProps) {
  const { src: resolved, loading } = useResolvedMediaUrl(src);

  if (loading) {
    return <div className={`animate-pulse bg-black/40 ${className}`} />;
  }

  if (!resolved) return null;

  return <video src={resolved} className={className} {...rest} />;
}
