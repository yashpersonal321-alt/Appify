import React, { useEffect, useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Globe, ArrowLeft, Smartphone, ExternalLink } from 'lucide-react';

interface AppData {
  title: string;
  url: string;
  icon: string;
  bgColor: string;
  description?: string;
}

export default function Viewer({ id }: { id: string }) {
  const [appData, setAppData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadApp() {
      try {
        const docSnap = await getDoc(doc(db, 'apps', id));
        if (docSnap.exists()) {
          setAppData(docSnap.data() as AppData);
        } else {
          setError("App not found.");
        }
      } catch (err) {
        setError("Failed to load app.");
        handleFirestoreError(err, OperationType.GET, `apps/${id}`);
      } finally {
        setLoading(false);
      }
    }
    loadApp();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-white/40 text-sm font-mono uppercase tracking-widest">Waking Up Environment...</p>
      </div>
    );
  }

  if (error || !appData) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center space-y-6 p-8 text-center">
        <div className="w-20 h-20 bg-red-500/10 rounded-3xl flex items-center justify-center border border-red-500/20">
          <Globe className="w-10 h-10 text-red-500" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Oops!</h2>
          <p className="text-white/40">{error || "Something went wrong."}</p>
        </div>
        <button 
          onClick={() => window.location.href = '/'}
          className="px-6 py-2 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 transition-all flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black overflow-hidden flex items-center justify-center">
      {/* Mobile-style view */}
      <div className="w-full h-screen max-w-[500px] bg-[#0a0a0a] flex flex-col relative">
        {/* App Header */}
        <header className="p-4 flex items-center justify-between border-b border-white/5" style={{ backgroundColor: `${appData.bgColor}11` }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/10 flex items-center justify-center bg-black/40">
              {appData.icon ? (
                <img src={appData.icon} alt="icon" className="w-7 h-7 object-contain" />
              ) : (
                <Globe className="w-5 h-5 text-white/40" />
              )}
            </div>
            <div>
              <h1 className="text-sm font-bold truncate max-w-[200px]">{appData.title}</h1>
              <p className="text-[10px] text-white/40 font-mono truncate">{new URL(appData.url).hostname}</p>
            </div>
          </div>
          <button 
            onClick={() => window.location.href = appData.url}
            className="p-2 hover:bg-white/5 rounded-full transition-all"
          >
            <ExternalLink className="w-4 h-4 text-white/60" />
          </button>
        </header>

        {/* Browser Area */}
        <div className="flex-1 relative bg-black">
          <iframe 
            src={appData.url} 
            className="w-full h-full border-none"
            title={appData.title}
            sandbox="allow-scripts allow-same-origin allow-forms"
          />
          
          {/* Overlay for better mobile feel */}
          <div className="absolute inset-0 pointer-events-none border-x border-white/5" />
        </div>

        {/* Nav Bar */}
        <div className="h-14 bg-black flex justify-around items-center px-12 border-t border-white/5 pb-2">
           <button onClick={() => window.history.back()} className="p-2 text-white/20 hover:text-white transition-all">
              <ArrowLeft className="w-5 h-5" />
           </button>
           <button onClick={() => window.location.href = '/'} className="p-2 text-white/20 hover:text-white transition-all">
              <Smartphone className="w-5 h-5" />
           </button>
           <div className="w-6 h-1 bg-white/20 rounded-full" />
        </div>
      </div>
    </div>
  );
}
