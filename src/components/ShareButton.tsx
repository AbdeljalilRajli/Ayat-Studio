import { useEffect, useRef, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import type { WallpaperSettings } from '../state/settings';
import { shareUrl } from '../lib/share';

interface ShareButtonProps {
  settings: WallpaperSettings;
  className: string;
  /** Tells the user something the button alone can't, like a photo being left out. */
  onNotice: (message: string | null) => void;
}

/** Copies a link that opens this exact design. */
export function ShareButton({ settings, className, onNotice }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      const url = await shareUrl(settings);
      await navigator.clipboard.writeText(url);
      window.clearTimeout(timer.current);
      setCopied(true);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
      onNotice(settings.backgroundImage
        ? 'Link copied. Photos stay on this device, so the link opens with the background colour instead.'
        : null);
    } catch {
      onNotice('The link could not be copied. Your browser may have blocked the clipboard.');
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? 'Link copied' : 'Copy a link to this design'}
      title="Copy a link to this design"
      className={className}
    >
      {copied
        ? <Check key="done" className="size-4 text-gold motion-lean" strokeWidth={2} />
        : <Link2 key="idle" className="size-4" strokeWidth={1.5} />}
    </button>
  );
}
