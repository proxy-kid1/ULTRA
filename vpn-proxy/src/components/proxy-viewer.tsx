import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Lock, Globe, ServerCrash, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface ProxyViewerProps {
  url: string;
  onNavigate: (newUrl: string) => void;
  onLoadingChange: (isLoading: boolean) => void;
  onTitleChange: (title: string) => void;
}

export function ProxyViewer({ url, onNavigate, onLoadingChange, onTitleChange }: ProxyViewerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Register the proxy service worker once.
  // Scope /api/browse/ means it only intercepts fetches from proxied pages —
  // this catches 100% of cross-origin requests (dynamic JS, images, workers, etc.)
  // that our JS-injection approach would miss.
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/proxy-sw.js', { scope: '/api/browse/' })
        .catch((err) => console.warn('[NetRunner] SW registration failed:', err));
    }
  }, []);

  // Build the src URL using path-based browse proxy.
  // "/api/browse/https/example.com/path" lets the browser resolve relative URLs
  // naturally — no JS interception needed for those.
  const proxyUrl = url
    ? `/api/browse/${url.replace('://', '/')}`
    : '';

  // Reset state whenever the target URL changes
  useEffect(() => {
    if (url) {
      setIsLoading(true);
      setHasError(false);
      setErrorMsg('');
    }
  }, [url]);

  // Propagate loading state up
  useEffect(() => {
    onLoadingChange(isLoading);
  }, [isLoading, onLoadingChange]);

  // When the iframe finishes loading, read its actual URL and title
  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
    try {
      const iframe = iframeRef.current;
      if (!iframe) return;

      // Read title from the loaded document
      const title = iframe.contentDocument?.title;
      if (title) onTitleChange(title);

      // Read the final proxied URL from the iframe's browse-path location
      const iframeHref = iframe.contentWindow?.location?.href;
      if (iframeHref) {
        try {
          const parsed = new URL(iframeHref);
          // Path is like /api/browse/https/example.com/path
          const m = parsed.pathname.match(/^\/api\/browse\/(https?)\/(.+)/);
          if (m) {
            const finalUrl = `${m[1]}://${m[2]}${parsed.search}${parsed.hash}`;
            if (finalUrl !== url) onNavigate(finalUrl);
          }
        } catch { /* cross-origin access denied — fine */ }
      }
    } catch { /* cross-origin access denied — fine */ }
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
    setErrorMsg('The target host refused the connection or is unreachable.');
  };

  // Listen for postMessage from the click-interceptor script injected by the backend
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PROXY_NAVIGATE' && event.data.url) {
        onNavigate(event.data.url);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onNavigate]);

  // ── EMPTY STATE ──────────────────────────────────────────────────────────────
  if (!url) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center relative overflow-hidden bg-background">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: `url(${import.meta.env.BASE_URL}images/cyberpunk-grid.png)`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 flex flex-col items-center text-center max-w-md p-8 border border-primary/20 bg-background/80 backdrop-blur-sm"
        >
          <div className="w-24 h-24 mb-6 opacity-80">
            <img
              src={`${import.meta.env.BASE_URL}images/hacker-mascot.png`}
              alt="Netrunner Mascot"
              className="w-full h-full object-contain filter drop-shadow-[0_0_8px_rgba(0,255,255,0.8)]"
            />
          </div>
          <h1 className="text-3xl font-bold text-primary mb-2 uppercase tracking-wider">
            NetRunner Proxy
          </h1>
          <p className="text-muted-foreground font-mono text-sm mb-6 leading-relaxed">
            Enter a target URL or search query to bypass corporate firewalls and
            establish a secure, anonymous connection matrix.
          </p>
          <div className="flex items-center gap-4 text-xs font-mono text-primary/60">
            <span className="flex items-center gap-1">
              <Lock size={14} /> ENCRYPTED
            </span>
            <span className="text-muted-foreground">|</span>
            <span className="flex items-center gap-1">
              <Globe size={14} /> DECENTRALIZED
            </span>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── ERROR STATE ──────────────────────────────────────────────────────────────
  if (hasError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background/95 p-6 relative">
        <div className="max-w-xl w-full border border-destructive/50 bg-destructive/5 p-8 relative overflow-hidden">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-destructive/20 text-destructive rounded-sm">
              <ServerCrash size={32} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-destructive uppercase mb-2">
                Connection Terminated
              </h2>
              <p className="text-foreground font-mono text-sm mb-4">
                {errorMsg}
              </p>
              <div className="bg-black/50 p-4 font-mono text-xs text-destructive/80 border-l-2 border-destructive overflow-x-auto">
                <p>TARGET: {url}</p>
                <p className="mt-1">ERROR_CODE: ERR_CONNECTION_REFUSED</p>
              </div>
              <button
                onClick={() => { setHasError(false); setIsLoading(true); }}
                className="mt-4 px-4 py-2 bg-primary/10 border border-primary/30 text-primary text-xs font-mono uppercase hover:bg-primary/20 transition-colors"
              >
                Retry Connection
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── CONTENT STATE ────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 relative flex flex-col" style={{ minHeight: 0 }}>
      {/* Loading overlay shown over old content while new page loads */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/90 pointer-events-none">
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div
              className="absolute inset-0 border-2 border-primary/20 border-t-primary rounded-full animate-spin"
              style={{ animationDuration: '1.5s' }}
            />
            <div
              className="absolute inset-3 border-2 border-secondary/20 border-b-secondary rounded-full animate-spin"
              style={{ animationDuration: '1s', animationDirection: 'reverse' }}
            />
            <Lock className="text-primary" size={20} />
          </div>
          <p className="mt-4 font-mono text-primary text-xs uppercase tracking-widest animate-pulse">
            Establishing Link...
          </p>
        </div>
      )}

      <iframe
        ref={iframeRef}
        key={proxyUrl}
        src={proxyUrl}
        onLoad={handleLoad}
        onError={handleError}
        className="flex-1 w-full border-none"
        style={{ height: '100%', display: 'block' }}
        title={`Proxy view of ${url}`}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-pointer-lock allow-storage-access-by-user-activation"
      />

      {/* Top border accent */}
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary to-transparent opacity-50 pointer-events-none" />
    </div>
  );
}
