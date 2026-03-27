import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, RotateCcw, Copy, Check, Languages, FileText, Briefcase, MessageSquare, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { convertVoice, speakText, ConversionType } from './services/gemini';

export default function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [result, setResult] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [conversionType, setConversionType] = useState<ConversionType>('transcribe');
  const [targetLanguage, setTargetLanguage] = useState('Spanish');
  const [copied, setCopied] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        processAudio(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setResult('');
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Please allow microphone access to use this app.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const processAudio = async (blob: Blob) => {
    setIsProcessing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const text = await convertVoice(base64Audio, conversionType, targetLanguage);
        setResult(text || 'No transcription available.');
        setIsProcessing(false);
      };
    } catch (err) {
      console.error("Error processing audio:", err);
      setResult("Error processing audio. Please try again.");
      setIsProcessing(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const types = [
    { id: 'transcribe', label: 'Transcribe', icon: MessageSquare, color: 'bg-blue-500' },
    { id: 'summarize', label: 'Summarize', icon: FileText, color: 'bg-purple-500' },
    { id: 'professional', label: 'Professional', icon: Briefcase, color: 'bg-emerald-500' },
    { id: 'translate', label: 'Translate', icon: Languages, color: 'bg-orange-500' },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans selection:bg-white/20">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-4xl mx-auto px-6 py-12 md:py-24">
        <header className="mb-12 text-center md:text-left">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-bold tracking-tighter mb-4"
          >
            VOICE <span className="text-white/40 italic font-serif">CONVERT</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-white/60 text-lg max-w-md mx-auto md:mx-0"
          >
            Record your voice and instantly transform it into professional text, summaries, or translations.
          </motion.p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Controls Section */}
          <div className="md:col-span-5 space-y-6">
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-xl">
              <div className="flex flex-col items-center justify-center space-y-8">
                {/* Recording Button */}
                <div className="relative">
                  <AnimatePresence>
                    {isRecording && (
                      <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1.5, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className="absolute inset-0 bg-red-500/20 rounded-full blur-2xl"
                        transition={{ repeat: Infinity, duration: 1.5, repeatType: "reverse" }}
                      />
                    )}
                  </AnimatePresence>
                  
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isProcessing}
                    className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500 ${
                      isRecording 
                        ? 'bg-red-500 hover:bg-red-600 scale-110' 
                        : 'bg-white hover:bg-white/90 text-black'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {isRecording ? (
                      <Square className="w-8 h-8 fill-current" />
                    ) : (
                      <Mic className="w-10 h-10" />
                    )}
                  </button>
                </div>

                <div className="text-center">
                  <p className="text-2xl font-mono tracking-widest mb-1">
                    {isRecording ? formatTime(recordingTime) : '0:00'}
                  </p>
                  <p className="text-xs uppercase tracking-[0.2em] text-white/40 font-semibold">
                    {isRecording ? 'Recording...' : isProcessing ? 'Processing...' : 'Ready to record'}
                  </p>
                </div>
              </div>
            </div>

            {/* Mode Selection */}
            <div className="grid grid-cols-2 gap-3">
              {types.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setConversionType(type.id as ConversionType)}
                  className={`flex flex-col items-start p-4 rounded-2xl border transition-all duration-300 ${
                    conversionType === type.id
                      ? 'bg-white/10 border-white/30 ring-1 ring-white/20'
                      : 'bg-white/5 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <type.icon className={`w-5 h-5 mb-3 ${conversionType === type.id ? 'text-white' : 'text-white/40'}`} />
                  <span className={`text-sm font-medium ${conversionType === type.id ? 'text-white' : 'text-white/60'}`}>
                    {type.label}
                  </span>
                </button>
              ))}
            </div>

            {conversionType === 'translate' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-white/5 border border-white/10 rounded-2xl p-4"
              >
                <label className="block text-[10px] uppercase tracking-widest text-white/40 mb-2 font-bold">Target Language</label>
                <select 
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  className="w-full bg-transparent border-none focus:ring-0 text-white font-medium cursor-pointer"
                >
                  <option value="Spanish" className="bg-[#1A1A1A]">Spanish</option>
                  <option value="French" className="bg-[#1A1A1A]">French</option>
                  <option value="German" className="bg-[#1A1A1A]">German</option>
                  <option value="Japanese" className="bg-[#1A1A1A]">Japanese</option>
                  <option value="Hindi" className="bg-[#1A1A1A]">Hindi</option>
                  <option value="Arabic" className="bg-[#1A1A1A]">Arabic</option>
                  <option value="Chinese" className="bg-[#1A1A1A]">Chinese</option>
                </select>
              </motion.div>
            )}
          </div>

          {/* Result Section */}
          <div className="md:col-span-7">
            <div className="bg-white/5 border border-white/10 rounded-3xl h-full min-h-[400px] flex flex-col overflow-hidden backdrop-blur-xl">
              <div className="p-6 border-bottom border-white/10 flex items-center justify-between bg-white/[0.02]">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
                  <span className="text-xs uppercase tracking-widest font-bold text-white/40">Result</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  {result && (
                    <>
                      <button 
                        onClick={() => speakText(result)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/60 hover:text-white"
                        title="Speak text"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={handleCopy}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/60 hover:text-white"
                        title="Copy to clipboard"
                      >
                        {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 p-8 relative">
                {isProcessing ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
                    <Loader2 className="w-8 h-8 text-white/20 animate-spin" />
                    <p className="text-white/40 text-sm font-mono animate-pulse">Analyzing frequencies...</p>
                  </div>
                ) : result ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="prose prose-invert max-w-none"
                  >
                    <p className="text-xl md:text-2xl leading-relaxed font-light text-white/90 whitespace-pre-wrap">
                      {result}
                    </p>
                  </motion.div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-20">
                    <MessageSquare className="w-12 h-12" />
                    <p className="text-sm uppercase tracking-widest font-bold">Waiting for input</p>
                  </div>
                )}
              </div>

              {result && (
                <div className="p-6 bg-white/[0.02] border-t border-white/10 flex justify-between items-center">
                  <p className="text-[10px] uppercase tracking-widest text-white/20 font-bold">
                    Powered by Gemini 3.1 Flash
                  </p>
                  <button 
                    onClick={() => setResult('')}
                    className="text-[10px] uppercase tracking-widest text-white/40 hover:text-white font-bold flex items-center space-x-2"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto px-6 py-12 border-t border-white/5 text-center">
        <p className="text-white/20 text-xs uppercase tracking-[0.3em] font-bold">
          Universal Voice Converter &copy; 2026
        </p>
      </footer>
    </div>
  );
}
