import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Globe, 
  Smartphone, 
  Share2, 
  Settings, 
  Plus, 
  Image as ImageIcon,
  Palette,
  Layout,
  ExternalLink,
  Loader2,
  Check,
  ArrowRight,
  LogOut,
  User,
  Trash2,
  Copy,
  History
} from 'lucide-react';
import { 
  auth, 
  db, 
  googleProvider, 
  handleFirestoreError, 
  OperationType 
} from './lib/firebase';
import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  serverTimestamp, 
  deleteDoc, 
  doc,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import Viewer from './components/Viewer';

interface AppMetadata {
  id?: string;
  title: string;
  description: string;
  icon: string;
  url: string;
  bgColor: string;
  ownerId?: string;
}

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [url, setUrl] = useState('');
  
  // Basic routing
  const path = window.location.pathname;
  if (path.startsWith('/view/')) {
    const id = path.split('/').pop();
    return <Viewer id={id || ''} />;
  }
  const [metadata, setMetadata] = useState<AppMetadata>({
    title: 'My Project',
    description: '',
    icon: '',
    url: '',
    bgColor: '#6366f1'
  });
  const [bgColor, setBgColor] = useState('#6366f1');
  const [isLoading, setIsLoading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState({ title: '', sub: '' });
  const [myApps, setMyApps] = useState<AppMetadata[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  // Fetch My Apps
  useEffect(() => {
    if (!user) {
      setMyApps([]);
      return;
    }

    const q = query(
      collection(db, 'apps'), 
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AppMetadata[];
      setMyApps(apps);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'apps');
    });

    return () => unsubscribe();
  }, [user]);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
    }
  };

  const logout = () => signOut(auth);

  // Fetch metadata when URL changes
  const fetchMetadata = async (targetUrl: string) => {
    if (!targetUrl || !targetUrl.startsWith('http')) return;
    
    setIsLoading(true);
    try {
      const res = await fetch('/api/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl })
      });
      const data = await res.json();
      if (data.title) {
        setMetadata({
          ...metadata,
          title: data.title || 'My App',
          description: data.description || '',
          icon: data.icon || '',
          url: targetUrl
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (!user) {
      alert("Please login to save and share your app.");
      return;
    }

    setIsSharing(true);
    try {
      const appData = {
        url,
        title: metadata.title,
        description: metadata.description,
        icon: metadata.icon,
        bgColor,
        ownerId: user.uid,
        createdAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'apps'), appData);
      
      const shareUrl = `${window.location.origin}/view/${docRef.id}`;
      navigator.clipboard.writeText(shareUrl);
      
      setNotificationMsg({ 
        title: 'App Published!', 
        sub: 'Unique URL copied to clipboard.' 
      });
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'apps');
    } finally {
      setIsSharing(false);
    }
  };

  const deleteApp = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'apps', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `apps/${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500/30 overflow-x-hidden p-8">
      {/* Header */}
      <header className="relative z-10 flex justify-between items-center mb-10 max-w-7xl mx-auto w-full">
        <div className="flex flex-col">
          <h1 className="text-3xl font-black tracking-tighter text-slate-900 flex items-center gap-2">
            <span className="bg-indigo-600 text-white px-2 py-0.5 rounded italic">APP</span> APPIFY FORGE
          </h1>
          <p className="text-slate-500 font-bold text-[10px] mt-1 uppercase tracking-[0.2em]">Convert any URL into a native Android experience</p>
        </div>
        
        <div className="flex gap-4 items-center">
          {user ? (
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowHistory(!showHistory)}
                className="p-2.5 bg-white border-2 border-slate-200 hover:bg-slate-50 rounded-full transition-all relative group shadow-sm"
                title="My Apps"
              >
                <History className="w-5 h-5 text-slate-400 group-hover:text-indigo-600" />
                {myApps.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-indigo-600 text-white rounded-full text-[10px] flex items-center justify-center font-bold border-2 border-white">
                    {myApps.length}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-3 pl-4 border-l-2 border-slate-200">
                <img src={user.photoURL || ''} alt="user" className="w-9 h-9 rounded-full border-2 border-white shadow-sm" />
                <button 
                  onClick={logout}
                  className="p-2 text-slate-400 hover:text-red-500 transition-all font-bold text-xs uppercase tracking-widest"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-4">
              <div className="flex items-center gap-2 bg-white px-4 py-2 border-2 border-slate-200 rounded-full">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Compiler Online</span>
              </div>
              <button 
                onClick={login}
                className="flex items-center gap-2 px-6 py-2 bg-slate-900 text-white font-bold rounded-full hover:bg-slate-800 transition-all active:scale-95 shadow-md uppercase text-xs tracking-widest"
              >
                <User className="w-4 h-4" />
                Sign In
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="relative z-10 container mx-auto grid grid-cols-12 grid-rows-6 gap-6 h-[720px] max-w-7xl">
        
        {/* URL Input Tile (col-span-8 row-span-2) */}
        <section className="col-span-12 lg:col-span-8 row-span-2 bg-white border-2 border-slate-200 rounded-[2.5rem] p-10 shadow-sm flex flex-col justify-center relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
          
          <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
            <Globe className="w-3 h-3" /> Source Endpoint Gateway
          </label>
          
          <div className="flex gap-4 relative z-10">
            <div className="flex-1 relative group/input">
              <input 
                type="text" 
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={() => fetchMetadata(url)}
                placeholder="https://your-webapp-or-game.io"
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl py-4 px-6 outline-none focus:border-indigo-600/30 focus:ring-4 focus:ring-indigo-600/5 transition-all text-lg font-mono text-indigo-600 placeholder:text-slate-300"
              />
              {isLoading && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
                </div>
              )}
            </div>
            <button 
              onClick={() => fetchMetadata(url)}
              className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black hover:bg-indigo-700 transition-all active:scale-95 shadow-lg shadow-indigo-600/20 uppercase text-xs tracking-widest"
            >
              Fetch Meta
            </button>
          </div>
        </section>

        {/* Action / Share Bar (col-span-8 row-span-1) */}
        <section className="col-span-12 lg:col-span-8 row-span-1 bg-indigo-600 rounded-[2rem] p-6 flex items-center justify-between px-10 text-white shadow-xl shadow-indigo-600/10">
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest opacity-70">Ready to deploy</span>
            <span className="text-xl font-black tracking-tight">{metadata.title || 'Appify Project v1.0'}</span>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={handleShare}
              disabled={!url || isLoading || isSharing}
              className="bg-white text-indigo-600 px-8 py-3 rounded-xl font-black shadow-lg shadow-indigo-900/20 hover:scale-105 active:scale-95 transition-all uppercase text-xs tracking-widest flex items-center gap-2"
            >
              {isSharing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Smartphone className="w-4 h-4" />}
              {user ? 'Generate App' : 'Sign In to Build'}
            </button>
          </div>
        </section>

        {/* Icon Selector Tile (col-span-4 row-span-3) */}
        <section className="col-span-12 md:col-span-6 lg:col-span-4 row-span-3 bg-white border-2 border-slate-200 rounded-[2.5rem] p-8 shadow-sm flex flex-col">
          <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">App Icon Branding</label>
          
          <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50 gap-6 p-6 group transition-colors hover:border-indigo-200">
            <div 
              className="w-28 h-28 rounded-[2.5rem] bg-white border-4 border-white shadow-xl flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105"
              style={{ boxShadow: `0 20px 40px -12px ${bgColor}44` }}
            >
              {metadata.icon ? (
                <img src={metadata.icon} alt="icon" className="w-20 h-20 object-contain" referrerPolicy="no-referrer" />
              ) : (
                <Plus className="w-10 h-10 text-slate-200" />
              )}
            </div>
            
            <div className="grid grid-cols-4 gap-2 w-full mt-4">
              {[
                'https://cdn-icons-png.flaticon.com/512/3670/3670151.png', 
                'https://cdn-icons-png.flaticon.com/512/2111/2111612.png', 
                'https://cdn-icons-png.flaticon.com/512/3233/3233508.png', 
                'https://cdn-icons-png.flaticon.com/512/2099/2099085.png',
              ].map((icon, idx) => (
                <button 
                  key={idx}
                  onClick={() => setMetadata({...metadata, icon})}
                  className={`aspect-square p-2 bg-white border-2 border-slate-100 rounded-xl hover:border-indigo-300 transition-all ${metadata.icon === icon ? 'border-indigo-600 bg-indigo-50' : ''}`}
                >
                  <img src={icon} alt="" className="w-full h-full object-contain grayscale-[0.5] hover:grayscale-0" />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Theme Engine Tile (col-span-4 row-span-3) */}
        <section className="col-span-12 md:col-span-6 lg:col-span-4 row-span-3 bg-white border-2 border-slate-200 rounded-[2.5rem] p-8 shadow-sm flex flex-col">
          <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">System UI Engine</label>
          
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border-2 border-slate-100">
                <span className="text-xs font-black uppercase text-slate-500 tracking-tight">Primary Accents</span>
                <div 
                  className="w-10 h-10 rounded-xl border-4 border-white shadow-lg cursor-pointer"
                  style={{ backgroundColor: bgColor }}
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {['#6366f1', '#f43f5e', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#0ea5e9'].map(color => (
                <button 
                  key={color}
                  onClick={() => setBgColor(color)}
                  className={`aspect-square rounded-2xl transition-all border-4 ${bgColor === color ? 'border-white scale-110 shadow-lg ring-2 ring-slate-200' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 space-y-3">
              <span className="text-[10px] font-black uppercase text-slate-400 block tracking-widest">Interface Name</span>
              <input 
                type="text" 
                value={metadata.title}
                onChange={(e) => setMetadata({...metadata, title: e.target.value})}
                className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 px-4 outline-none font-bold text-slate-700 text-sm focus:border-indigo-600 transition-all"
              />
            </div>
          </div>
        </section>

        {/* Mobile Preview Tile (col-span-4 row-span-4) */}
        <section className="col-span-12 lg:col-span-4 row-span-4 bg-slate-900 rounded-[3.5rem] p-4 relative border-8 border-slate-800 shadow-2xl overflow-hidden ring-4 ring-slate-100">
          <div className="w-24 h-6 bg-slate-800 absolute top-0 left-1/2 -translate-x-1/2 rounded-b-2xl z-20"></div>
          
          <div className="w-full h-full bg-white rounded-[2.5rem] overflow-hidden flex flex-col relative">
            {/* Simulated Status Bar */}
            <div className="h-7 flex items-center px-6 justify-between text-white font-bold" style={{ backgroundColor: bgColor }}>
               <div className="flex gap-1"><div className="w-1 h-1 bg-white rounded-full"></div><div className="w-1 h-1 bg-white rounded-full"></div></div>
               <div className="text-[10px] tracking-tight">12:45 PM</div>
            </div>

            <div className="flex-1 flex flex-col relative bg-slate-50">
              <AnimatePresence mode="wait">
                {!url || isLoading ? (
                  <motion.div 
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col items-center justify-center p-8 text-center"
                  >
                    <div className="w-24 h-24 bg-white rounded-[2rem] shadow-xl border-2 border-slate-100 flex items-center justify-center mb-6">
                      <Smartphone className="w-10 h-10 text-slate-200" />
                    </div>
                    <h3 className="text-lg font-black text-slate-800 tracking-tight">VIRTUAL DEVICE</h3>
                    <p className="text-xs text-slate-400 mt-2 font-medium">Inject a URL to initialize the Android environment.</p>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="preview"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex-1 flex flex-col"
                  >
                    <div className="p-4 flex items-center gap-3 border-b-2 border-slate-100 bg-white">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 border-2 border-slate-100 flex items-center justify-center flex-shrink-0">
                         {metadata.icon ? <img src={metadata.icon} alt="" className="w-7 h-7 object-contain" /> : <Plus className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-800 truncate">{metadata.title}</p>
                        <p className="text-[10px] text-slate-400 font-bold truncate uppercase tracking-widest">{new URL(url).hostname}</p>
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white relative">
                       <div className="absolute inset-x-0 bottom-0 top-1/2 bg-gradient-to-t from-slate-50 to-transparent" />
                       
                       <div className="z-10 space-y-6">
                         <div className="w-20 h-20 mx-auto rounded-3xl flex items-center justify-center shadow-2xl relative" style={{ backgroundColor: bgColor }}>
                            <div className="w-full h-full absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_1px_1px,_#fff_1px,_transparent_0)] bg-[size:10px_10px]" />
                            <Smartphone className="w-10 h-10 text-white" />
                         </div>
                         <h3 className="text-xl font-black text-slate-800 tracking-tight">{metadata.title}.APK</h3>
                         <div className="flex flex-col items-center gap-1">
                            <div className="w-48 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                               <motion.div 
                                 initial={{ width: 0 }}
                                 animate={{ width: '75%' }}
                                 className="h-full"
                                 style={{ backgroundColor: bgColor }}
                               />
                            </div>
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Optimizing Assets</span>
                         </div>
                       </div>
                    </div>

                    <div className="p-6 bg-slate-50">
                       <button className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs tracking-widest uppercase shadow-xl shadow-slate-900/20 active:scale-95 transition-all">
                          Initialize Launch
                       </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Simulated Nav Bar */}
            <div className="h-14 bg-white flex justify-around items-center px-10 border-t-2 border-slate-100 pb-2">
              <div className="w-4 h-4 border-2 border-slate-200 rounded rotate-45" />
              <div className="w-5 h-5 border-2 border-slate-300 rounded-full" />
              <div className="w-4 h-4 border-2 border-slate-200 rounded-md" />
            </div>
          </div>
        </section>
      </main>

      {/* History Slide-over (Styled for Bento) */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-40"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white border-l-4 border-slate-200 z-50 p-10 shadow-2xl flex flex-col"
            >
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h3 className="text-2xl font-black tracking-tighter flex items-center gap-2">
                    <History className="w-6 h-6 text-indigo-600" />
                    APP FORGE HISTORY
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 tracking-widest uppercase mt-1">Manage your active deployments</p>
                </div>
                <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-slate-50 rounded-full border-2 border-slate-100 flex items-center justify-center">
                  <Plus className="w-6 h-6 rotate-45 text-slate-400" />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200">
                {myApps.length === 0 ? (
                  <div className="py-20 text-center space-y-4 opacity-20">
                    <Smartphone className="w-16 h-16 mx-auto" />
                    <p className="font-bold uppercase text-xs tracking-widest">No deployments detected</p>
                  </div>
                ) : (
                  myApps.map(app => (
                    <div key={app.id} className="p-5 bg-slate-50 border-2 border-slate-100 rounded-3xl flex items-center gap-5 group transition-all hover:border-indigo-200 hover:bg-white hover:shadow-lg">
                      <div 
                        className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 border-2 border-white shadow-sm"
                        style={{ backgroundColor: `${app.bgColor}22` }}
                      >
                        <img src={app.icon} alt="" className="w-10 h-10 object-contain" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-black text-slate-800 truncate tracking-tight">{app.title}</h4>
                        <p className="text-[10px] font-bold text-slate-400 truncate uppercase mt-0.5">{new URL(app.url).hostname}</p>
                      </div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all scale-90 group-hover:scale-100">
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin}/view/${app.id}`);
                            setNotificationMsg({ title: 'LINK COPIED', sub: 'Deployment shared to clipboard.' });
                            setShowNotification(true);
                            setTimeout(() => setShowNotification(false), 2000);
                          }}
                          className="p-3 bg-white border-2 border-slate-100 hover:border-indigo-600 rounded-xl text-indigo-600 transition-all"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => deleteApp(app.id!)}
                          className="p-3 bg-white border-2 border-slate-100 hover:border-red-600 rounded-xl text-red-500 transition-all font-bold"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating Notification */}
      <AnimatePresence>
        {showNotification && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-4 px-8 py-5 bg-slate-900 text-white rounded-3xl shadow-2xl"
          >
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <Check className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-black text-sm tracking-tight tracking-wider uppercase text-xs">{notificationMsg.title}</p>
              <p className="text-[10px] font-bold text-white/60 tracking-widest uppercase mt-0.5">{notificationMsg.sub}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <footer className="relative z-10 max-w-7xl mx-auto p-10 flex flex-col items-center gap-8 border-t-2 border-slate-200 mt-12">
        <div className="flex gap-12 items-center opacity-40 grayscale hover:opacity-100 hover:grayscale-0 transition-all duration-700 cursor-default">
          <div className="flex flex-col items-center gap-1">
             <span className="text-[10px] font-black uppercase tracking-[0.2em]">Arch</span>
             <span className="text-xs font-mono font-bold">ARM64-v8a</span>
          </div>
          <div className="h-6 w-0.5 bg-slate-200 rounded-full" />
          <div className="flex flex-col items-center gap-1">
             <span className="text-[10px] font-black uppercase tracking-[0.2em]">PWA Mode</span>
             <span className="text-xs font-mono font-bold">Encrypted</span>
          </div>
          <div className="h-6 w-0.5 bg-slate-200 rounded-full" />
          <div className="flex flex-col items-center gap-1">
             <span className="text-[10px] font-black uppercase tracking-[0.2em]">Secure</span>
             <div className="flex items-center gap-2 bg-slate-200 px-2 rounded-md">
                <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></span>
                <span className="text-[8px] font-black uppercase">Active</span>
             </div>
          </div>
        </div>
        <p className="text-slate-400 text-[10px] font-black tracking-[0.3em] text-center uppercase">
          APPIFY FORGE SYSTEM • EST 2026 • ALL RIGHTS RESERVED
        </p>
      </footer>
    </div>
  );
}
