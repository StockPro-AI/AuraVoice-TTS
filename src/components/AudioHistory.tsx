import React, { useEffect, useState } from 'react';
import { getSavedAudios, deleteAudio, SavedAudio } from '../store/audioStore';
import { Play, Trash2, Clock, Loader2, AlertCircle } from 'lucide-react';

export function AudioHistory({ onPlay }: { onPlay: (audio: SavedAudio) => void }) {
  const [history, setHistory] = useState<SavedAudio[]>([]);

  const loadHistory = async () => {
    try {
      const data = await getSavedAudios();
      setHistory(data);
    } catch (e) {
      console.error("Failed to load history", e);
    }
  };

  useEffect(() => {
    loadHistory();
    window.addEventListener('history_updated', loadHistory);
    
    // Poll history every 5 seconds to update statuses
    const interval = setInterval(loadHistory, 5000);
    
    return () => {
      window.removeEventListener('history_updated', loadHistory);
      clearInterval(interval);
    };
  }, []);

  const handleDelete = async (id: string) => {
    await deleteAudio(id);
    loadHistory();
  };

  return (
    <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4 h-full max-h-[600px] overflow-y-auto">
      <div className="flex items-center gap-2 border-b border-[var(--color-glass-border)] pb-4 sticky top-0 bg-[var(--color-bg-dark)]/80 backdrop-blur-md z-10">
        <Clock className="w-5 h-5 text-[#C0C0C0]" />
        <h2 className="text-lg font-semibold silver-text tracking-wide">Verlauf</h2>
      </div>
      
      {history.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)] text-center py-8">Keine gespeicherten Audios vorhanden.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {history.map((item) => (
            <div key={item.id} className="bg-black/40 border border-[var(--color-glass-border)] rounded-xl p-3 flex flex-col gap-2">
              <p className="text-sm text-[var(--text-main)] line-clamp-2" title={item.text}>{item.text}</p>
              <div className="flex items-center justify-between mt-2">
                <div className="flex gap-2 text-xs text-[var(--text-muted)] flex-wrap items-center">
                  <span className="bg-white/5 px-2 py-1 rounded">{item.voiceName}</span>
                  {item.preset && item.preset !== 'none' && (
                    <span className="bg-[#FFD700]/10 text-[#FFD700] px-2 py-1 rounded capitalize">{item.preset}</span>
                  )}
                  {item.status === 'QUEUED' && (
                    <span className="text-blue-400 flex items-center gap-1"><Clock className="w-3 h-3"/> Warteschlange</span>
                  )}
                  {item.status === 'PROCESSING' && (
                    <span className="text-yellow-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Wird verarbeitet</span>
                  )}
                  {item.status === 'FAILED' && (
                    <span className="text-red-400 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Fehlgeschlagen</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {item.status === 'COMPLETED' && (
                    <button onClick={() => onPlay(item)} className="p-2 hover:bg-[#FFD700]/20 rounded-lg text-[#FFD700] transition-colors" title="Abspielen">
                      <Play className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => handleDelete(item.id)} className="p-2 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors" title="Löschen">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
