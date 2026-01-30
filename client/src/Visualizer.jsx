import { useEffect, useRef } from 'react';

// GLOBAL SINGLETON
let audioCtx = null;
let analyser = null;
let source = null;

const Visualizer = ({ audioRef }) => {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);

  useEffect(() => {
    // 1. Initialize Engine
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
    }

    // 2. Connection Logic
    const connectAudio = () => {
      if (audioRef.current) {
        try {
          // Clean up old source to prevent "Audio glitched" sound
          if (source) {
            source.disconnect();
          }
          source = audioCtx.createMediaElementSource(audioRef.current);
          source.connect(analyser);
          analyser.connect(audioCtx.destination);
        } catch (err) {
          // Ignore harmless "already connected" errors
        }
      }
    };

    // 3. BRAVE FIX: Aggressive Wake-Up
    const resumeAudio = () => {
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => {
            console.log("Audio Engine Woke Up!");
        });
      }
    };

    // Run connection logic
    connectAudio();

    // 4. Attach Listeners for "User Gestures"
    // Brave requires a literal CLICK to wake up the engine.
    const handleUserGesture = () => {
        resumeAudio();
        // Remove listener once active to save resources
        if (audioCtx.state === 'running') {
            window.removeEventListener('click', handleUserGesture);
            window.removeEventListener('touchstart', handleUserGesture);
        }
    };

    window.addEventListener('click', handleUserGesture);
    window.addEventListener('touchstart', handleUserGesture);
    
    // Also attach to the audio tag events
    if (audioRef.current) {
      audioRef.current.addEventListener('play', resumeAudio);
      audioRef.current.addEventListener('seeking', resumeAudio);
    }

    // 5. Drawing Loop
    const draw = () => {
      if (!canvasRef.current || !analyser) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const width = canvas.width;
      const height = canvas.height;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyser.getByteFrequencyData(dataArray);

      // Check if Brave is blocking data (All zeros)
      const isBlocked = dataArray.every(val => val === 0);
      
      ctx.clearRect(0, 0, width, height);

      // If blocked by Brave, draw a flat line so we know it's running
      if (isBlocked && !audioRef.current?.paused) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
          ctx.font = "12px monospace";
          ctx.fillText("Visualizer blocked by Brave Shields", 20, 30);
      }

      const barWidth = (width / bufferLength) * 2.5;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * height * 0.9;

        const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(99, 102, 241, 0.8)');

        ctx.fillStyle = gradient;
        ctx.fillRect(x, height - barHeight, barWidth - 2, barHeight);

        x += barWidth;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (audioRef.current) {
          audioRef.current.removeEventListener('play', resumeAudio);
          audioRef.current.removeEventListener('seeking', resumeAudio);
      }
      window.removeEventListener('click', handleUserGesture);
    };
  }, [audioRef]);

  return (
    <canvas 
      ref={canvasRef} 
      width={600} 
      height={200}
      className="w-full h-full rounded-xl"
    />
  );
};

export default Visualizer;