import React, { useState, useRef, useEffect } from 'react';
import { Play, Square, Pause, Download, Share2, Wand2, Loader2, AudioLines, AlertTriangle } from 'lucide-react';
import { CostDashboard } from './components/CostDashboard';
import { VoiceSettings, VoiceConfig } from './components/VoiceSettings';
import { AudioHistory } from './components/AudioHistory';
import { SavedAudio } from './store/audioStore';
import { AppError, parseError } from './utils/errors';

export default function App() {
  const [activeTab, setActiveTab] = useState<'settings' | 'history'>('settings');
  const [text, setText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [appError, setAppError] = useState<AppError | null>(null);

  const [voiceConfig, setVoiceConfig] = useState<VoiceConfig>({
    language: 'de-DE',
    voiceName: 'Kore',
    speed: 1.0,
    pitch: 0.0,
    preset: 'none',
    isSSML: false,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = voiceConfig.speed;
    }
  }, [voiceConfig.speed]);

  const handleOptimize = async () => {
    if (!text.trim()) return;
    setIsOptimizing(true);
    setAppError(null);
    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      
      if (!res.ok) {
        const errorData = await parseError(res);
        throw errorData;
      }
      
      const data = await res.json();
      setText(data.text);
    } catch (err: any) {
      if (err.code) {
        setAppError(err as AppError);
      } else {
        setAppError({
          code: 'INTERNAL_ERROR',
          message: err.message || 'Ein unerwarteter Fehler ist aufgetreten.',
          action: 'Bitte laden Sie die Seite neu.'
        });
      }
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setIsGenerating(true);
    setAppError(null);
    setAudioUrl(null);
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          text, 
          voiceName: voiceConfig.voiceName,
          preset: voiceConfig.preset,
          isSSML: voiceConfig.isSSML
        }),
      });
      
      if (!res.ok) {
        const errorData = await parseError(res);
        throw errorData;
      }
      
      const data = await res.json();
      const { jobId, id: ttsRequestId } = data;

      // Poll for job status
      let isCompleted = false;
      while (!isCompleted) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // Poll every 2 seconds
        
        const statusRes = await fetch(`/api/jobs/status/${ttsRequestId}`);
        if (!statusRes.ok) {
          throw new Error('Fehler beim Abrufen des Job-Status.');
        }
        
        const statusData = await statusRes.json();
        
        if (statusData.status === 'COMPLETED') {
          isCompleted = true;
          setAudioUrl(statusData.audioUrl);
          
          // Notify components to refresh data
          window.dispatchEvent(new Event('cost_updated'));
          window.dispatchEvent(new Event('history_updated'));

          // Auto-play
          setTimeout(() => {
            if (audioRef.current) {
              audioRef.current.play().catch(console.error);
            }
          }, 100);
        } else if (statusData.status === 'FAILED') {
          isCompleted = true;
          throw new Error(statusData.failureReason || 'Die Generierung ist fehlgeschlagen.');
        }
      }

    } catch (err: any) {
      if (err.code) {
        setAppError(err as AppError);
      } else {
        setAppError({
          code: 'JOB_ERROR',
          message: err.message || 'Ein unerwarteter Fehler ist aufgetreten.',
          action: 'Bitte versuchen Sie es erneut.'
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(console.error);
    }
  };

  const stopPlay = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setIsPlaying(false);
  };

  const handleDownload = () => {
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `tts-output-${Date.now()}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleShare = async () => {
    if (!audioUrl) return;
    try {
      const response = await fetch(audioUrl);
      const blob = await response.blob();
      const file = new File([blob], 'tts-output.wav', { type: 'audio/wav' });
      if (navigator.share) {
        await navigator.share({
          title: 'Generiertes Audio',
          files: [file]
        });
      } else {
        alert('Teilen wird auf diesem Gerät nicht unterstützt. Bitte herunterladen.');
      }
    } catch (err) {
      console.error('Share failed', err);
    }
  };

  const handlePlayHistory = (item: SavedAudio) => {
    setAudioUrl(item.audioUrl);
    setText(item.text.replace('...', '')); // Restore partial text
    setVoiceConfig(prev => ({ 
      ...prev, 
      voiceName: item.voiceName, 
      preset: item.preset === 'none' ? undefined : item.preset,
      isSSML: item.isSSML || false
    }));
    
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.play().catch(console.error);
        setIsPlaying(true);
      }
    }, 100);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold gold-text flex items-center gap-3">
            <AudioLines className="w-8 h-8 text-[#FFD700]" />
            AuraVoice TTS
          </h1>
          <p className="text-[var(--text-muted)] mt-1">Premium Text-to-Speech Synthese</p>
        </div>
        <CostDashboard />
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Input */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="glass-panel p-1 rounded-2xl flex-1 flex flex-col relative group">
            <div className="absolute inset-0 gold-glow opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl pointer-events-none" />
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Geben Sie hier Ihren Text ein..."
              className="w-full h-full min-h-[300px] bg-transparent text-lg p-6 resize-none focus:outline-none text-[var(--text-main)] placeholder:text-gray-600"
            />
            <div className="absolute bottom-4 right-4 flex items-center gap-4">
              <span className="text-xs font-mono text-[var(--text-muted)]">
                {text.length} Zeichen
              </span>
              <button
                onClick={handleOptimize}
                disabled={isOptimizing || !text.trim()}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-black/40 border border-[var(--color-glass-border)] hover:bg-[#FFD700]/10 hover:border-[#FFD700]/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm silver-text"
              >
                {isOptimizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                Text Optimieren
              </button>
            </div>
          </div>

          {appError && (
            <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 backdrop-blur-md flex flex-col gap-2 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
              <div className="flex items-center gap-2 text-red-400 font-semibold">
                <AlertTriangle className="w-5 h-5" />
                <span>{appError.message}</span>
              </div>
              {appError.action && (
                <div className="text-sm text-red-300/80 pl-7">
                  <span className="font-medium">Aktion:</span> {appError.action}
                </div>
              )}
              <div className="text-xs text-red-500/50 pl-7 font-mono">
                Fehlercode: {appError.code}
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="glass-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !text.trim()}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#FDB931] text-black font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(255,215,0,0.3)]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generiere...
                </>
              ) : (
                <>
                  <AudioLines className="w-5 h-5" />
                  Audio Generieren
                </>
              )}
            </button>

            {audioUrl && (
              <div className="flex items-center gap-2 flex-1 md:flex-none justify-end">
                <button
                  onClick={togglePlay}
                  className="p-3 rounded-xl bg-black/40 border border-[var(--color-glass-border)] hover:bg-[#FFD700]/10 hover:border-[#FFD700]/50 transition-all text-[#FFD700]"
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
                <button
                  onClick={stopPlay}
                  className="p-3 rounded-xl bg-black/40 border border-[var(--color-glass-border)] hover:bg-white/10 transition-all text-[#C0C0C0]"
                >
                  <Square className="w-5 h-5" />
                </button>
                <div className="w-px h-8 bg-[var(--color-glass-border)] mx-2" />
                <button
                  onClick={handleDownload}
                  className="p-3 rounded-xl bg-black/40 border border-[var(--color-glass-border)] hover:bg-white/10 transition-all text-[#C0C0C0] flex items-center gap-2"
                  title="Herunterladen"
                >
                  <Download className="w-5 h-5" />
                </button>
                <button
                  onClick={handleShare}
                  className="p-3 rounded-xl bg-black/40 border border-[var(--color-glass-border)] hover:bg-white/10 transition-all text-[#C0C0C0]"
                  title="Teilen"
                >
                  <Share2 className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Settings & History */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          <div className="flex bg-black/40 p-1 rounded-xl border border-[var(--color-glass-border)]">
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'settings' ? 'bg-[#FFD700] text-black shadow-md' : 'text-[var(--text-muted)] hover:text-white'}`}
            >
              Einstellungen
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'history' ? 'bg-[#FFD700] text-black shadow-md' : 'text-[var(--text-muted)] hover:text-white'}`}
            >
              Verlauf
            </button>
          </div>
          
          {activeTab === 'settings' ? (
            <VoiceSettings config={voiceConfig} onChange={setVoiceConfig} />
          ) : (
            <AudioHistory onPlay={handlePlayHistory} />
          )}
        </div>
      </main>

      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}
    </div>
  );
}
