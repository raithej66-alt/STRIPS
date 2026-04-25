import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Square, Play, ListTodo, FileText, Settings, Bot, User, Clock, Trash2, ChevronRight } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useVoiceRecorder } from './hooks/useVoiceRecorder';
import { processVoiceCommand } from './services/geminiService';

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  audio?: string;
  timestamp: Date;
}

export default function App() {
  const { isRecording, startRecording, stopRecording } = useVoiceRecorder();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'tasks' | 'notes'>('chat');
  const [tasks, setTasks] = useState<{ id: string; text: string; done: boolean }[]>([]);
  const [notes, setNotes] = useState<{ id: string; title: string; content: string }[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isProcessing]);

  const handleToggleRecording = async () => {
    if (isRecording) {
      setIsProcessing(true);
      const audioBase64 = await stopRecording();
      
      try {
        const history = messages.slice(-6).map(m => ({ role: m.role, content: m.content }));
        const result = await processVoiceCommand(audioBase64, history);
        
        const newMessage: Message = {
          id: Date.now().toString(),
          role: 'model',
          content: result.text,
          audio: result.audio,
          timestamp: new Date(),
        };
        
        setMessages(prev => [...prev, newMessage]);
        
        if (result.audio) {
          playAudio(result.audio);
        }

        result.functionCalls?.forEach(call => {
          if (call.name === 'addTask') {
            const args = call.args as { text: string };
            setTasks(prev => [...prev, { id: Date.now().toString(), text: args.text, done: false }]);
          } else if (call.name === 'addNote') {
            const args = call.args as { title: string; content: string };
            setNotes(prev => [...prev, { id: Date.now().toString(), title: args.title, content: args.content }]);
          }
        });
      } catch (error) {
        console.error("Failed to process command:", error);
      } finally {
        setIsProcessing(false);
      }
    } else {
      startRecording();
    }
  };

  const playAudio = (base64: string) => {
    const binary = atob(base64);
    const pcmData = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      pcmData[i] = binary.charCodeAt(i);
    }
    
    const wavHeader = createWavHeader(pcmData.length, 24000);
    const wavData = new Uint8Array(wavHeader.length + pcmData.length);
    wavData.set(wavHeader);
    wavData.set(pcmData, wavHeader.length);
    
    const blob = new Blob([wavData], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.play();
    }
  };

  const createWavHeader = (dataLength: number, sampleRate: number) => {
    const buffer = new ArrayBuffer(44);
    const view = new DataView(buffer);
    
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);
    
    return new Uint8Array(buffer);
  };

  const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  return (
    <div className="min-h-screen bg-[#151619] text-white font-mono selection:bg-white selection:text-black">
      <div className="fixed inset-0 pointer-events-none opacity-5">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_40%,#ffffff_0%,transparent_70%)]"></div>
      </div>

      <div className="max-w-5xl mx-auto h-screen flex flex-col relative z-10 border-x border-white/5">
        <header className="p-6 border-b border-white/10 flex justify-between items-center bg-[#151619]/90 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <div className="relative">
               <div className="w-10 h-10 rounded-sm bg-white/5 flex items-center justify-center border border-white/20">
                <Bot size={20} className="text-white" />
              </div>
              <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-[#151619] ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`}></div>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-[0.3em] uppercase">Aura Assistant</h1>
              <div className="flex items-center gap-2 opacity-40 text-[9px]">
                <span className="animate-pulse">●</span> SYSTEM ONLINE | RE-2491
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-hidden relative flex flex-col md:flex-row">
          <div className="flex-1 overflow-y-auto p-8 scroll-smooth" ref={scrollRef}>
            {/* Chat content goes here */}
          </div>
        </main>

        <footer className="px-6 py-3 border-t border-white/5 flex justify-between items-center text-[8px] uppercase tracking-[0.3em] font-bold opacity-30">
          <div className="flex gap-6">
            <span className="flex items-center gap-2"><div className="w-1 h-1 bg-emerald-500 rounded-full"></div> Core Engine: V3.1-FL</span>
          </div>
        </footer>

        <audio ref={audioRef} className="hidden" />
      </div>
    </div>
  );
}