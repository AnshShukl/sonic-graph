// client/src/App.jsx
import { useState, useRef } from 'react';
import { Upload, Play, Pause, X, Music, Disc } from 'lucide-react';
import Visualizer from './Visualizer';

function App() {
  const [audioUrl, setAudioUrl] = useState(null);
  const [fileName, setFileName] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const audioRef = useRef(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // 1. Clean up old memory
    if (audioUrl) URL.revokeObjectURL(audioUrl);

    // 2. Set Local URL (Instant Playback)
    const localUrl = URL.createObjectURL(file);
    setFileName(file.name.replace(/\.[^/.]+$/, ""));
    setAudioUrl(localUrl);
    setIsPlaying(true);

    // 3. Optional: Upload to Backend (Background Process)
    // We don't wait for this to finish, so the UI is fast.
    const formData = new FormData();
    formData.append('audio', file);
    try {
      fetch('http://localhost:3001/upload', { method: 'POST', body: formData });
    } catch (err) {
      console.error("Backend upload failed, but local playback still works.");
    }
  };

  const handleClose = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioUrl(null);
    setDuration(0);
    setCurrentTime(0);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (audioRef.current.paused) {
      audioRef.current.play();
      setIsPlaying(true);
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const formatTime = (time) => {
    if (!time || isNaN(time)) return "0:00";
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <div className="relative w-full h-screen bg-neutral-950 flex items-center justify-center overflow-hidden font-sans selection:bg-indigo-500/30">
      
      {/* Background Blobs */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-purple-900/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-indigo-900/20 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Glass Card */}
      <div className="relative z-10 w-full max-w-md mx-6 bg-neutral-900/40 backdrop-blur-2xl border border-white/10 rounded-[32px] p-8 shadow-2xl shadow-black/50 overflow-hidden flex flex-col gap-6 transition-all duration-500 hover:border-white/20">
        
        {/* Header */}
        <div className="flex justify-between items-center text-neutral-400">
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase">
            <Disc className={`w-4 h-4 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '3s' }} />
            Sonic Graph
          </div>
          {audioUrl && (
            <button onClick={handleClose} className="hover:text-white transition-colors">
              <X size={20} />
            </button>
          )}
        </div>

        {!audioUrl ? (
          /* Empty State */
          <div className="py-12 flex flex-col items-center text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center border border-white/5 shadow-inner">
              <Music size={32} className="text-neutral-500" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-medium text-white">No Track Loaded</h2>
              <p className="text-sm text-neutral-500">Upload a local MP3 to visualize frequencies</p>
            </div>
            <label className="cursor-pointer px-6 py-3 bg-white text-black text-sm font-semibold rounded-full hover:scale-105 transition-transform">
              Select File
              <input type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        ) : (
          /* Player State */
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            
            {/* Visualizer Window */}
            <div className="relative w-full h-40 bg-black/20 rounded-2xl overflow-hidden border border-white/5">
               {/* KEY PROP IS CRITICAL: Forces visualizer to remount on new song */}
               <Visualizer key={audioUrl} audioRef={audioRef} />
            </div>

            {/* Track Info */}
            <div className="text-center">
              <h1 className="text-white font-medium text-lg truncate w-full px-4">{fileName}</h1>
              <p className="text-neutral-500 text-xs mt-1 font-mono">{formatTime(currentTime)} / {formatTime(duration)}</p>
            </div>

            {/* Progress Bar */}
            <div className="flex items-center gap-4">
              <span className="text-xs text-neutral-500 font-mono w-10 text-right">{formatTime(currentTime)}</span>
              <div className="flex-1 h-1.5 bg-neutral-800 rounded-full relative group cursor-pointer">
                <div 
                  className="absolute top-0 left-0 h-full bg-indigo-500 rounded-full"
                  style={{ width: `${(currentTime / duration) * 100}%` }}
                />
                <input 
                  type="range" 
                  min="0" 
                  max={duration || 0} 
                  value={currentTime} 
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    audioRef.current.currentTime = val;
                    setCurrentTime(val);
                  }}
                  className="absolute inset-0 w-full opacity-0 cursor-pointer"
                />
              </div>
              <span className="text-xs text-neutral-500 font-mono w-10">{formatTime(duration)}</span>
            </div>

            {/* Play Button */}
            <div className="flex justify-center pt-2">
              <button 
                onClick={togglePlay}
                className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 hover:bg-neutral-200 transition-all shadow-lg shadow-white/10"
              >
                {isPlaying ? <Pause size={28} fill="black" /> : <Play size={28} fill="black" className="ml-1" />}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hidden Audio Element */}
      <audio 
        ref={audioRef} 
        src={audioUrl} 
        autoPlay
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => setIsPlaying(false)}
      />
    </div>
  );
}

export default App;