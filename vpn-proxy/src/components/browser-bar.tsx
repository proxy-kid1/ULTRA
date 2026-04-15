import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Shield, ShieldAlert, Search, Terminal } from 'lucide-react';
import { cn, parseInputToUrl } from '@/lib/utils';

interface BrowserBarProps {
  currentUrl: string;
  onNavigate: (url: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  isLoading: boolean;
  isSecure?: boolean;
}

export function BrowserBar({
  currentUrl,
  onNavigate,
  onBack,
  onForward,
  onReload,
  canGoBack,
  canGoForward,
  isLoading,
  isSecure = true
}: BrowserBarProps) {
  const [input, setInput] = useState(currentUrl);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setInput(currentUrl);
    }
  }, [currentUrl, isFocused]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    const targetUrl = parseInputToUrl(input);
    onNavigate(targetUrl);
    (document.activeElement as HTMLElement)?.blur();
  };

  return (
    <div className="relative z-20 flex items-center gap-2 p-2 sm:p-3 bg-card/80 backdrop-blur-md border-b border-primary/30 shadow-[0_4px_30px_rgba(0,255,255,0.1)]">
      
      {/* Decorative Cyberpunk corner */}
      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary pointer-events-none opacity-50"></div>
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-secondary pointer-events-none opacity-50"></div>

      {/* Brand / Logo mark */}
      <div className="hidden sm:flex items-center justify-center w-10 h-10 bg-primary/10 border border-primary/30 rounded-sm clip-path-slant mr-2 text-primary">
        <Terminal size={20} />
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={onBack}
          disabled={!canGoBack}
          className={cn(
            "p-2 rounded-sm transition-all duration-200",
            canGoBack 
              ? "text-primary hover:bg-primary/20 hover:glow-cyan active:scale-95" 
              : "text-muted-foreground opacity-50 cursor-not-allowed"
          )}
          title="Go Back"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          onClick={onForward}
          disabled={!canGoForward}
          className={cn(
            "p-2 rounded-sm transition-all duration-200",
            canGoForward 
              ? "text-primary hover:bg-primary/20 hover:glow-cyan active:scale-95" 
              : "text-muted-foreground opacity-50 cursor-not-allowed"
          )}
          title="Go Forward"
        >
          <ChevronRight size={20} />
        </button>
        <button
          onClick={onReload}
          disabled={!currentUrl}
          className={cn(
            "p-2 rounded-sm transition-all duration-200",
            currentUrl
              ? "text-secondary hover:bg-secondary/20 hover:glow-magenta active:scale-95"
              : "text-muted-foreground opacity-50 cursor-not-allowed",
            isLoading && "animate-spin text-primary"
          )}
          title="Reload"
        >
          <RotateCcw size={18} />
        </button>
      </div>

      {/* Address Bar */}
      <form 
        onSubmit={handleSubmit} 
        className={cn(
          "flex-1 flex items-center relative h-10 bg-background/50 border transition-all duration-300 clip-path-slant",
          isFocused ? "border-primary glow-cyan bg-background/80" : "border-border hover:border-primary/50"
        )}
      >
        <div className="pl-3 pr-2 flex items-center justify-center shrink-0">
          {currentUrl ? (
             isSecure ? (
               <Shield size={16} className="text-primary opacity-80" />
             ) : (
               <ShieldAlert size={16} className="text-destructive opacity-80" />
             )
          ) : (
            <Search size={16} className="text-muted-foreground" />
          )}
        </div>
        
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="Search or enter URL..."
          className="w-full h-full bg-transparent border-none outline-none text-foreground font-mono text-sm placeholder:text-muted-foreground placeholder:font-sans"
          autoComplete="off"
          spellCheck="false"
        />

        {/* Loading Indicator inside input */}
        {isLoading && (
          <div className="absolute right-3 flex space-x-1">
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        )}
      </form>
    </div>
  );
}
