import React, { useState, useEffect } from 'react';
import { 
  Search, 
  TrendingUp, 
  Video, 
  MessageSquare, 
  Zap, 
  RefreshCw, 
  Download, 
  Plus,
  BarChart3,
  Flame,
  Smile,
  Meh,
  Frown,
  ChevronRight,
  LayoutGrid,
  History,
  Trash2,
  Clock,
  Share2,
  ExternalLink,
  Copy,
  Bell,
  CheckCircle2,
  LayoutDashboard,
  PlayCircle,
  Wand2,
  Rocket,
  PieChart,
  Activity,
  Play,
  Edit3,
  Eye,
  Users,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeft,
  X,
  Bot,
  Shield,
  LogOut,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { analyzeViralVideo, predictTrends, type ViralAnalysis, type PredictedTrend } from './services/geminiService';
import { auth, signInWithGoogle, logout } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import ErrorBoundary from './components/ErrorBoundary';
import AutonomousAI from './components/AutonomousAI';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ViralVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  platform: string;
  likes: string;
  comments_count: string;
  engagement: string;
  original_link: string;
  video_url: string; // Direct link to original source video
  comments: string[];
  analysis?: ViralAnalysis;
  analyzedAt?: string;
  source?: string;
}

const MOCK_VIDEOS: ViralVideo[] = [
  {
    id: '1',
    title: 'Como dobrar a produtividade com IA',
    description: 'Dicas práticas para usar agentes autônomos no dia a dia.',
    thumbnail: 'https://picsum.photos/seed/tech1/400/600',
    platform: 'TikTok',
    likes: '45.2k',
    comments_count: '3.1k',
    engagement: '12.5%',
    original_link: 'https://tiktok.com/@ia_master/video/1',
    video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    source: '@ia_master no TikTok',
    comments: [
      "Isso mudou minha rotina!",
      "Não entendi a parte do n8n",
      "IA é o futuro mesmo",
      "Muito complexo para iniciantes",
      "Quero a parte 2 logo!"
    ]
  },
  {
    id: '2',
    title: 'O segredo dos nômades digitais em 2026',
    description: 'Onde morar e como trabalhar viajando o mundo.',
    thumbnail: 'https://picsum.photos/seed/travel1/400/600',
    platform: 'Instagram',
    likes: '120k',
    comments_count: '8.4k',
    engagement: '15.2%',
    original_link: 'https://instagram.com/reels/nomade_digital',
    video_url: 'https://www.w3schools.com/html/movie.mp4',
    source: '@nomade_digital no Instagram',
    comments: [
      "Meu sonho de vida",
      "Como faz com o visto?",
      "Trabalho remoto é vida",
      "Invejinha branca desse lugar",
      "Quais as melhores cidades?"
    ]
  },
  {
    id: '3',
    title: 'React 19: O que mudou de verdade?',
    description: 'Análise técnica das novas features.',
    thumbnail: 'https://picsum.photos/seed/code1/400/600',
    platform: 'YouTube Shorts',
    likes: '8.9k',
    comments_count: '560',
    engagement: '9.1%',
    original_link: 'https://youtube.com/shorts/dev_guru',
    video_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    source: 'Canal Dev Guru no YouTube',
    comments: [
      "Finalmente os hooks ficaram mais fáceis",
      "Ainda prefiro Vue",
      "React está ficando pesado",
      "Explicação excelente",
      "Faz um vídeo sobre o compiler"
    ]
  },
  {
    id: '4',
    title: 'Receita de 30 segundos: Pasta Trufada',
    description: 'Rápido, fácil e delicioso.',
    thumbnail: 'https://picsum.photos/seed/food1/400/600',
    platform: 'TikTok',
    likes: '250k',
    comments_count: '12k',
    engagement: '18.9%',
    original_link: 'https://tiktok.com/@chef_viral/video/4',
    video_url: 'https://vjs.zencdn.net/v/oceans.mp4',
    source: '@chef_viral no TikTok',
    comments: [
      "Vou fazer hoje!",
      "Onde compra essa trufa?",
      "Ficou com uma cara ótima",
      "Muito caro os ingredientes",
      "Melhor canal de culinária"
    ]
  }
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [videos, setVideos] = useState<ViralVideo[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<ViralVideo | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'gallery' | 'my_videos' | 'analytics' | 'history' | 'trending' | 'autonomous'>('dashboard');
  const [isAutoSyncEnabled, setIsAutoSyncEnabled] = useState(true);
  const [syncStatus, setSyncStatus] = useState<string>('Monitorando...');
  const [syncProgress, setSyncProgress] = useState(0);
  const [isBatchAnalyzing, setIsBatchAnalyzing] = useState(false);
  const [predictedTrends, setPredictedTrends] = useState<PredictedTrend[]>([]);
  const [isPredicting, setIsPredicting] = useState(false);
  const [toasts, setToasts] = useState<{ id: string, message: string, type: 'success' | 'info' }[]>([]);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState<string | null>(null);
  const [myVideos, setMyVideos] = useState<any[]>([]);
  const [scriptVersion, setScriptVersion] = useState<'remodeled' | 'short' | 'aggressive'>('remodeled');

  // Mock data for analytics
  const analyticsData = [
    { name: 'Seg', views: 4000, engagement: 2400, revenue: 240 },
    { name: 'Ter', views: 3000, engagement: 1398, revenue: 180 },
    { name: 'Qua', views: 2000, engagement: 9800, revenue: 800 },
    { name: 'Qui', views: 2780, engagement: 3908, revenue: 390 },
    { name: 'Sex', views: 1890, engagement: 4800, revenue: 480 },
    { name: 'Sáb', views: 2390, engagement: 3800, revenue: 380 },
    { name: 'Dom', views: 3490, engagement: 4300, revenue: 430 },
  ];

  const platformData = [
    { name: 'TikTok', value: 45, color: '#00f2ea' },
    { name: 'Instagram', value: 30, color: '#e1306c' },
    { name: 'YouTube', value: 25, color: '#ff0000' },
  ];

  const playNotificationSound = (type: 'success' | 'info') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      
      const now = audioCtx.currentTime;

      if (type === 'success') {
        // Soft major chord-like ping
        oscillator.frequency.setValueAtTime(880, now); // A5
        oscillator.frequency.exponentialRampToValueAtTime(1108.73, now + 0.1); // C#6
        oscillator.frequency.exponentialRampToValueAtTime(1320, now + 0.2); // E6
      } else {
        // Soft neutral ping
        oscillator.frequency.setValueAtTime(523.25, now); // C5
        oscillator.frequency.exponentialRampToValueAtTime(659.25, now + 0.15); // E5
      }

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.015, now + 0.05); // Extremely subtle
      gainNode.gain.linearRampToValueAtTime(0, now + 0.5);

      oscillator.start(now);
      oscillator.stop(now + 0.5);
    } catch (e) {
      // Audio context might be blocked by browser policy until user interaction
    }
  };

  const showToast = (message: string, type: 'success' | 'info' = 'info') => {
    const id = Math.random().toString(36).substring(7);
    setToasts(prev => [...prev, { id, message, type }]);
    playNotificationSound(type);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const handleGenerateVideo = async (video: ViralVideo, version: 'remodeled' | 'short' | 'aggressive' = 'remodeled') => {
    if (!video.analysis) {
      showToast('Analise o vídeo primeiro para gerar o roteiro.', 'info');
      handleAnalyze(video);
      return;
    }

    setIsGeneratingVideo(video.id);
    const versionLabel = version === 'remodeled' ? 'Remodelado' : version === 'short' ? 'Curto' : 'Agressivo';
    showToast(`Iniciando pipeline (${versionLabel}) para: ${video.title}`, "info");
    
    try {
      const scriptToUse = version === 'remodeled' 
        ? video.analysis.roteiro_remodelado 
        : version === 'short' 
        ? video.analysis.short_version_script 
        : video.analysis.aggressive_viral_script;

      // Step 1: Generate Script (passing the specific version)
      const scriptRes = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          videoId: video.id, 
          analysis: video.analysis,
          version: version,
          scriptOverride: scriptToUse
        })
      });
      const scriptData = await scriptRes.json();
      showToast(`Roteiro ${versionLabel} otimizado!`, "success");

      // Step 2: Generate Video
      const videoRes = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          videoId: video.id, 
          scriptId: scriptData.scriptId,
          script: scriptData.script 
        })
      });
      const videoData = await videoRes.json();

      const newGeneratedVideo = {
        id: `gen-${Date.now()}`,
        originalId: video.id,
        title: video.analysis.titulo_sugerido || video.title,
        thumbnail: video.thumbnail,
        videoUrl: videoData.videoUrl,
        status: 'ready',
        createdAt: new Date().toISOString(),
        platform: video.platform
      };

      setMyVideos(prev => [newGeneratedVideo, ...prev]);
      showToast("Vídeo gerado com sucesso! Disponível em 'Meus Vídeos'.", "success");
      setActiveTab('my_videos');
    } catch (error) {
      console.error("Erro no pipeline de vídeo:", error);
      showToast("Falha ao gerar vídeo.", "info");
    } finally {
      setIsGeneratingVideo(null);
    }
  };

  const handlePublish = async (generatedVideo: any) => {
    setIsPublishing(generatedVideo.id);
    showToast(`Publicando no ${generatedVideo.platform}...`, 'info');

    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: generatedVideo.id, platform: generatedVideo.platform })
      });
      const data = await res.json();

      if (data.status === 'success') {
        setMyVideos(prev => prev.map(v => 
          v.id === generatedVideo.id ? { ...v, status: 'published', publishedAt: new Date().toISOString() } : v
        ));
        showToast('Vídeo publicado com sucesso!', 'success');
      }
    } catch (error) {
      console.error("Erro ao publicar:", error);
      showToast('Erro ao publicar vídeo.', 'info');
    } finally {
      setIsPublishing(null);
    }
  };

  const handleRemodel = (video: ViralVideo) => {
    setSelectedVideo(video);
    showToast("Abrindo editor de remodelagem...", "info");
  };

  const handlePredictTrends = async () => {
    if (videos.filter(v => v.analysis).length === 0) {
      alert("Analise alguns vídeos primeiro para gerar tendências!");
      return;
    }
    setIsPredicting(true);
    try {
      const trends = await predictTrends(videos);
      setPredictedTrends(trends);
    } catch (error) {
      console.error("Erro ao prever tendências:", error);
    } finally {
      setIsPredicting(false);
    }
  };
  const handleAnalyzeAll = async () => {
    setIsBatchAnalyzing(true);
    
    // Process one by one to avoid overwhelming and handle state correctly
    for (let i = 0; i < videos.length; i++) {
      if (!videos[i].analysis) {
        try {
          const analysis = await analyzeViralVideo({
            title: videos[i].title,
            description: videos[i].description,
            comments: videos[i].comments
          });
          
          const analyzedAt = new Date().toISOString();
          const videoId = videos[i].id;
          
          setVideos(prev => prev.map(v => 
            v.id === videoId ? { ...v, analysis, analyzedAt } : v
          ));
        } catch (error) {
          console.error("Erro na análise em lote:", error);
        }
      }
    }
    setIsBatchAnalyzing(false);
    showToast("Análise em lote concluída!", "success");
  };

  const handleNewScan = async () => {
    showToast("Escaneando novas tendências...", "info");
    try {
      const response = await fetch('/api/videos/scan', { method: 'POST' });
      const newVideo = await response.json();
      
      setVideos(prev => [newVideo, ...prev]);
      showToast("Novo vídeo viral detectado!", "success");
    } catch (error) {
      console.error("Erro ao escanear novos vídeos:", error);
      showToast("Falha ao escanear novos vídeos.", "info");
    }
  };

  // Automated ranking notifications
  useEffect(() => {
    const interval = setInterval(() => {
      const randomVideo = videos[Math.floor(Math.random() * videos.length)];
      if (randomVideo) {
        showToast(`Ranking: "${randomVideo.title}" subiu para o TOP 3 no TikTok!`, 'info');
      }
    }, 45000); // Every 45 seconds
    return () => clearInterval(interval);
  }, [videos]);

  // Fetch videos from backend on mount
  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const response = await fetch('/api/videos');
        const data = await response.json();
        setVideos(data);
      } catch (error) {
        console.error("Erro ao buscar vídeos:", error);
      }
    };
    fetchVideos();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isAuthReady) {
      fetchVideos();
    }
  }, [isAuthReady]);

  const fetchVideos = async () => {
    try {
      const res = await fetch('/api/videos');
      const data = await res.json();
      if (Array.isArray(data)) {
        setVideos(data);
      }
    } catch (error) {
      console.error("Error fetching videos:", error);
      showToast("Erro ao carregar vídeos do servidor.", "info");
    }
  };

  // Automated "Continuous Sync" process
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isAutoSyncEnabled) {
      setSyncStatus('Sincronizando...');
      setSyncProgress(0);
      interval = setInterval(async () => {
        let hasChanges = false;
        const currentVideos = [...videos];

        for (let i = 0; i < currentVideos.length; i++) {
          const video = currentVideos[i];
          const progress = Math.round(((i + 1) / currentVideos.length) * 100);
          setSyncProgress(progress);
          setSyncStatus(`Buscando: ${video.title.substring(0, 10)}...`);
          
          try {
            const response = await fetch(`/api/videos/${video.id}/fetch-comments`, { method: 'POST' });
            const result = await response.json();
            
            if (result.newComment) {
              hasChanges = true;
              
              setSyncStatus(`Analisando: ${video.title.substring(0, 10)}...`);
              const analysis = await analyzeViralVideo({
                title: video.title,
                description: video.description,
                comments: [...video.comments, result.newComment]
              });

              const analyzedAt = new Date().toISOString();
              const videoId = video.id;

              setVideos(prev => prev.map(v => 
                v.id === videoId ? { 
                  ...v, 
                  comments: [...v.comments, result.newComment],
                  comments_count: result.totalComments.toString(),
                  analysis,
                  analyzedAt
                } : v
              ));
            }
          } catch (error) {
            console.error(`Erro ao sincronizar vídeo ${video.id}:`, error);
          }
        }

        if (hasChanges) {
          setSyncStatus('Sucesso!');
          setTimeout(() => {
            setSyncStatus('Monitorando...');
            setSyncProgress(0);
          }, 2000);
        } else {
          setSyncStatus('Monitorando...');
          setSyncProgress(0);
        }
      }, 15000); // Sync every 15 seconds for the demo
    } else {
      setSyncStatus('Ocioso');
      setSyncProgress(0);
    }

    return () => clearInterval(interval);
  }, [isAutoSyncEnabled, videos]);

  const handleScan = async () => {
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/videos/scan', { method: 'POST' });
      const newVideo = await response.json();
      setVideos(prev => [newVideo, ...prev]);
      showToast("Novo viral detectado pela rede neural!", "success");
      setActiveTab('gallery');
    } catch (error) {
      console.error("Erro ao escanear:", error);
      showToast("Falha na conexão com o crawler.", "info");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = async (video: ViralVideo) => {
    setIsAnalyzing(true);
    try {
      const analysis = await analyzeViralVideo({
        title: video.title,
        description: video.description,
        comments: video.comments,
        thumbnail: video.thumbnail
      });
      
      const analyzedAt = new Date().toISOString();
      const updatedVideos = videos.map(v => 
        v.id === video.id ? { ...v, analysis, analyzedAt } : v
      );
      setVideos(updatedVideos);
      setSelectedVideo({ ...video, analysis, analyzedAt });
      showToast("Análise concluída com sucesso!", "success");
    } catch (error) {
      console.error("Falha na análise:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeleteHistory = (videoId: string) => {
    const updatedVideos = videos.map(v => 
      v.id === videoId ? { ...v, analysis: undefined, analyzedAt: undefined } : v
    );
    setVideos(updatedVideos);
    showToast("Análise removida do histórico.");
  };

  const handleCopyPrompt = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast("Prompt copiado para a área de transferência!", "success");
  };

  const handleDownloadStrategy = (video: ViralVideo) => {
    if (!video.analysis) return;

    const content = `
SPYREELS 2026 - ESTRATÉGIA DE REMODELAGEM VIRAL
--------------------------------------------------
VÍDEO ORIGINAL: ${video.title}
DATA DA ANÁLISE: ${new Date(video.analyzedAt || Date.now()).toLocaleString('pt-BR')}

1. VISÃO GERAL
   - Título Sugerido: ${video.analysis.titulo_sugerido}
   - Viral Score: ${video.analysis.viral_score}/100
   - Tema: ${video.analysis.tema}
   - Emoção Dominante: ${video.analysis.emoção_dominante}

2. ROTEIRO REMODELADO
${video.analysis.roteiro_remodelado}

3. LEGENDAS IMPACTANTES
${video.analysis.legendas_impactantes.map((l, i) => `   ${i + 1}. ${l}`).join('\n')}

4. CHAMADAS PARA AÇÃO (CTAs)
${video.analysis.ctas.map((c, i) => `   ${i + 1}. ${c}`).join('\n')}

5. HASHTAGS RECOMENDADAS
${video.analysis.hashtags.map(t => `#${t}`).join(' ')}

6. PROMPTS DE CRIAÇÃO (IA)
   - Visual: ${video.analysis.creation_prompts.visual.main_prompt}
   - Áudio: ${video.analysis.creation_prompts.audio.mood}
   - Edição: ${video.analysis.creation_prompts.editing.pace}

--------------------------------------------------
Gerado automaticamente por SpyReels 2026
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SpyReels_Estrategia_${video.id}.txt`;
    
    showToast("Preparando download da estratégia...", "info");
    
    setTimeout(() => {
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast("Download concluído!", "success");
    }, 1000);
  };

  const handleShare = (platform: string) => {
    showToast(`Preparando exportação para ${platform}...`, "info");
    setTimeout(() => {
      showToast(`Link de exportação gerado para ${platform}!`, "success");
    }, 1500);
  };

  const handleShareStrategy = async (video: ViralVideo) => {
    if (!video.analysis) return;

    const shareText = `
🚀 ESTRATÉGIA VIRAL: ${video.analysis.titulo_sugerido}

📝 ROTEIRO REMODELADO:
${video.analysis.roteiro_remodelado}

💬 LEGENDAS:
${video.analysis.legendas_impactantes.join('\n')}

🎯 CTAs:
${video.analysis.ctas.join('\n')}

🔥 HASHTAGS:
${video.analysis.hashtags.map(t => `#${t}`).join(' ')}

Gerado por SpyReels 2026
    `.trim();

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Estratégia Viral: ${video.title}`,
          text: shareText,
          url: window.location.href
        });
        showToast("Estratégia compartilhada!", "success");
      } catch (error) {
        console.error("Erro ao compartilhar:", error);
        handleCopyPrompt(shareText);
      }
    } else {
      handleCopyPrompt(shareText);
      showToast("Estratégia copiada para compartilhar!", "success");
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-8">
        <div className="max-w-md w-full bg-zinc-900 border border-white/5 rounded-[40px] p-12 text-center shadow-2xl">
          <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <Lock className="w-10 h-10 text-emerald-500" />
          </div>
          <h1 className="text-3xl font-black text-white mb-4 tracking-tighter">NCP Viral AI</h1>
          <p className="text-zinc-400 mb-10 text-sm leading-relaxed">
            Acesse o sistema autônomo de inteligência viral para buscar e remixar conteúdos.
          </p>
          <button
            onClick={signInWithGoogle}
            className="w-full bg-white text-black font-black py-5 rounded-2xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-3 shadow-lg"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-emerald-500/30">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-20 md:w-64 bg-[#111] border-r border-white/5 z-50 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Zap className="w-6 h-6 text-black fill-current" />
          </div>
          <span className="hidden md:block font-bold text-xl tracking-tight">SpyReels <span className="text-emerald-500">2026</span></span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
              activeTab === 'dashboard' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="hidden md:block font-medium">Dashboard</span>
          </button>
          <button 
            onClick={() => setActiveTab('autonomous')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
              activeTab === 'autonomous' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <Bot className="w-5 h-5" />
            <span className="hidden md:block font-medium">Modo Autônomo</span>
          </button>
          <button 
            onClick={() => setActiveTab('gallery')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
              activeTab === 'gallery' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="hidden md:block font-medium">Galeria Viral</span>
          </button>
          <button 
            onClick={() => setActiveTab('trending')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
              activeTab === 'trending' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <TrendingUp className="w-5 h-5" />
            <span className="hidden md:block font-medium">Trending</span>
          </button>
          <button 
            onClick={() => setActiveTab('my_videos')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
              activeTab === 'my_videos' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <Video className="w-5 h-5" />
            <span className="hidden md:block font-medium">Meus Vídeos</span>
          </button>
          <button 
            onClick={() => setActiveTab('analytics')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
              activeTab === 'analytics' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <PieChart className="w-5 h-5" />
            <span className="hidden md:block font-medium">Analytics</span>
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
              activeTab === 'history' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <History className="w-5 h-5" />
            <span className="hidden md:block font-medium">Histórico</span>
          </button>
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="bg-zinc-900 rounded-2xl p-4 hidden md:block">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Auto-Sync</span>
              </div>
              <button 
                onClick={() => setIsAutoSyncEnabled(!isAutoSyncEnabled)}
                className={cn(
                  "w-10 h-5 rounded-full transition-all relative",
                  isAutoSyncEnabled ? "bg-emerald-500" : "bg-zinc-700"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-3 h-3 bg-white rounded-full transition-all",
                  isAutoSyncEnabled ? "right-1" : "left-1"
                )} />
              </button>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <div className={cn(
                "w-2 h-2 rounded-full",
                isAutoSyncEnabled ? "bg-emerald-500 animate-pulse" : "bg-zinc-700"
              )} />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">{syncStatus}</span>
            </div>
            {isAutoSyncEnabled && syncProgress > 0 && (
              <div className="space-y-1">
                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${syncProgress}%` }}
                    className="h-full bg-emerald-500"
                  />
                </div>
                <div className="flex justify-end">
                  <span className="text-[8px] font-black text-emerald-500">{syncProgress}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-20 md:ml-64 p-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2">SpyReels AI</h1>
            <p className="text-zinc-400">Descubra o que é viral antes de todo mundo.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Buscar nicho ou hashtag..." 
                className="bg-[#111] border border-white/5 rounded-2xl py-3 pl-12 pr-6 w-full md:w-80 focus:outline-none focus:border-emerald-500/50 transition-all"
              />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-2xl border border-white/5">
                <img src={user.photoURL || ''} className="w-6 h-6 rounded-full border border-white/10" alt={user.displayName || ''} />
                <span className="text-xs font-bold text-zinc-300 hidden md:block">{user.displayName}</span>
                <button onClick={logout} className="text-zinc-500 hover:text-red-400 transition-colors">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
              <button 
                onClick={handleAnalyzeAll}
                disabled={isBatchAnalyzing}
                className="bg-white hover:bg-zinc-200 text-black font-bold px-6 py-3 rounded-2xl flex items-center gap-2 transition-all shadow-lg active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={cn("w-5 h-5", isBatchAnalyzing && "animate-spin")} />
                <span className="hidden lg:block">Gerar Insights para Todos</span>
                <span className="lg:hidden">Gerar Tudo</span>
              </button>
              <button 
                onClick={handleNewScan}
                className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-6 py-3 rounded-2xl flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
              >
                <Plus className="w-5 h-5" />
                <span>Novo Scan</span>
              </button>
            </div>
          </div>
        </header>

        {activeTab === 'autonomous' && <AutonomousAI />}

        {activeTab === 'dashboard' ? (
          <section className="space-y-12">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-4xl font-black tracking-tighter">Dashboard</h2>
                <p className="text-zinc-500 mt-1">Visão geral do seu império de conteúdo.</p>
              </div>
              <button 
                onClick={handleScan}
                disabled={isAnalyzing}
                className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-8 py-4 rounded-2xl flex items-center gap-3 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50"
              >
                {isAnalyzing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                Escanear Novos Virais
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Vídeos Descobertos', value: videos.length, icon: Eye, color: 'text-blue-500', trend: '+12%', up: true },
                { label: 'Vídeos Gerados', value: myVideos.length, icon: PlayCircle, color: 'text-emerald-500', trend: '+5%', up: true },
                { label: 'Engajamento Médio', value: '12.4%', icon: Activity, color: 'text-orange-500', trend: '+2.1%', up: true },
                { label: 'Receita Estimada', value: 'R$ 1.240', icon: DollarSign, color: 'text-purple-500', trend: '-0.5%', up: false },
              ].map((stat, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-[#111] border border-white/5 p-6 rounded-3xl group hover:border-emerald-500/30 transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={cn("p-3 rounded-2xl bg-white/5", stat.color)}>
                      <stat.icon className="w-6 h-6" />
                    </div>
                    <div className={cn("flex items-center gap-1 text-xs font-bold", stat.up ? "text-emerald-500" : "text-red-500")}>
                      {stat.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {stat.trend}
                    </div>
                  </div>
                  <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">{stat.label}</span>
                  <div className="text-3xl font-black mt-1">{stat.value}</div>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-[#111] border border-white/5 p-8 rounded-[40px]">
                <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-500" />
                  Performance Semanal
                </h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analyticsData}>
                      <defs>
                        <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <XAxis dataKey="name" stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                        itemStyle={{ color: '#10b981' }}
                      />
                      <Area type="monotone" dataKey="views" stroke="#10b981" fillOpacity={1} fill="url(#colorViews)" strokeWidth={3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-[#111] border border-white/5 p-8 rounded-[40px]">
                <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-emerald-500" />
                  Distribuição por Plataforma
                </h3>
                <div className="h-80 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={platformData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <XAxis dataKey="name" stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                      />
                      <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                        {platformData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>
        ) : activeTab === 'gallery' ? (
          <section className="space-y-12">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <Flame className="w-6 h-6 text-orange-500" />
                  Bombando Agora
                </h2>
                <button 
                  onClick={() => showToast(`Total de ${videos.length} vídeos monitorados em tempo real.`, 'info')}
                  className="text-emerald-500 text-sm font-bold hover:underline flex items-center gap-1"
                >
                  Ver tudo <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {videos.map((video) => (
                  <motion.div 
                    key={video.id}
                    layoutId={`video-${video.id}`}
                    className="group relative bg-[#111] rounded-3xl overflow-hidden border border-white/5 hover:border-emerald-500/30 transition-all cursor-pointer"
                    whileHover={{ y: -8 }}
                  >
                    <div 
                      className="aspect-[3/4] relative" 
                      onClick={() => setSelectedVideo(video)}
                      onMouseEnter={(e) => {
                        const video = e.currentTarget.querySelector('video');
                        if (video) video.play().catch(() => {});
                      }}
                      onMouseLeave={(e) => {
                        const video = e.currentTarget.querySelector('video');
                        if (video) {
                          video.pause();
                          video.currentTime = 0;
                        }
                      }}
                    >
                      {/* Video Preview on Hover */}
                      <div className="absolute inset-0 z-0">
                        <img 
                          src={video.thumbnail} 
                          alt={video.title} 
                          className="w-full h-full object-cover transition-opacity duration-500 group-hover:opacity-0"
                          referrerPolicy="no-referrer"
                        />
                        <video 
                          src={video.video_url}
                          className="w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                          muted
                          loop
                          playsInline
                        />
                      </div>

                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-60 group-hover:opacity-90 transition-opacity z-[1]" />
                      
                      <div className="absolute top-4 left-4 z-[2]">
                        <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10">
                          {video.platform}
                        </div>
                      </div>

                      <div className="absolute bottom-4 left-4 right-4 z-[2]">
                        <h3 className="font-bold text-lg leading-tight mb-1 line-clamp-2 group-hover:text-emerald-400 transition-colors">
                          {video.title}
                        </h3>
                        <p className="text-[10px] text-zinc-500 mb-2 font-bold uppercase tracking-wider">{video.source}</p>
                        <div className="flex items-center gap-4 text-xs font-bold text-zinc-400">
                          <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3" /> {video.engagement}</span>
                          <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" /> {video.comments_count}</span>
                        </div>
                      </div>

                      {/* Score Badge */}
                      {video.analysis && (
                        <div className="absolute top-4 right-4 z-[10]">
                          <div className="w-12 h-12 rounded-xl bg-emerald-500 flex flex-col items-center justify-center text-black shadow-2xl border border-white/20">
                            <span className="text-[7px] font-black uppercase tracking-widest leading-none mb-0.5 opacity-70">Score</span>
                            <span className="text-lg font-black leading-none">{video.analysis.viral_score}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons Overlay */}
                    <div className="absolute inset-x-0 bottom-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300 bg-gradient-to-t from-black to-transparent pt-12 z-[5]">
                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleGenerateVideo(video);
                          }}
                          disabled={isGeneratingVideo === video.id}
                          className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-2.5 rounded-xl text-xs transition-all disabled:opacity-50"
                        >
                          {isGeneratingVideo === video.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                          Gerar Vídeo
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVideo(video);
                          }}
                          className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold py-2.5 rounded-xl text-xs transition-all border border-white/10"
                        >
                          <Edit3 className="w-3 h-3" />
                          Remodelar
                        </button>
                        <a 
                          href={video.video_url}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold py-2.5 rounded-xl text-xs transition-all border border-white/10"
                        >
                          <Download className="w-3 h-3" />
                          Baixar
                        </a>
                        <a 
                          href={video.original_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold py-2.5 rounded-xl text-xs transition-all border border-white/10"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Fonte
                        </a>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        ) : activeTab === 'my_videos' ? (
          <section className="space-y-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold flex items-center gap-3">
                  <PlayCircle className="w-8 h-8 text-emerald-500" />
                  Meus Vídeos Gerados
                </h2>
                <p className="text-zinc-400 mt-2">Vídeos recriados pela IA prontos para publicação.</p>
              </div>
            </div>

            {myVideos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {myVideos.map((video) => (
                  <motion.div 
                    key={video.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-[#111] border border-white/5 rounded-3xl overflow-hidden hover:border-emerald-500/30 transition-all group"
                  >
                    <div className="aspect-[9/16] relative bg-black">
                      <img src={video.thumbnail} className="w-full h-full object-cover opacity-50" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <button 
                          onClick={() => {
                            if (video.videoUrl) {
                              window.open(video.videoUrl, '_blank');
                            } else {
                              showToast("Vídeo ainda está sendo processado...", "info");
                            }
                          }}
                          className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center text-black shadow-xl group-hover:scale-110 transition-transform"
                        >
                          <Play className="w-6 h-6 fill-current" />
                        </button>
                      </div>
                      <div className="absolute top-4 left-4">
                        <span className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                          video.status === 'published' ? "bg-emerald-500 text-black" : "bg-orange-500 text-black"
                        )}>
                          {video.status === 'published' ? 'Publicado' : 'Pronto'}
                        </span>
                      </div>
                    </div>
                    <div className="p-6">
                      <h3 className="font-bold text-lg mb-4 line-clamp-1">{video.title}</h3>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => handlePublish(video)}
                          disabled={isPublishing === video.id || video.status === 'published'}
                          className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {isPublishing === video.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
                          {video.status === 'published' ? 'Publicado' : 'Publicar Agora'}
                        </button>
                        <a 
                          href={video.videoUrl}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-white border border-white/5"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="bg-zinc-900/50 border border-dashed border-white/10 rounded-[40px] p-20 text-center">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Video className="w-10 h-10 text-zinc-700" />
                </div>
                <h3 className="text-xl font-bold mb-2">Nenhum vídeo gerado ainda</h3>
                <p className="text-zinc-500 max-w-md mx-auto">Vá para a Galeria, escolha um vídeo viral e clique em "Gerar Vídeo" para começar sua produção autônoma.</p>
                <button 
                  onClick={() => setActiveTab('gallery')}
                  className="mt-8 bg-white text-black font-bold px-8 py-3 rounded-2xl hover:bg-zinc-200 transition-all"
                >
                  Explorar Galeria
                </button>
              </div>
            )}
          </section>
        ) : activeTab === 'analytics' ? (
          <section className="space-y-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold flex items-center gap-3">
                  <BarChart3 className="w-8 h-8 text-emerald-500" />
                  Analytics & Insights
                </h2>
                <p className="text-zinc-400 mt-2">Dados detalhados sobre o crescimento do seu canal.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-[#111] border border-white/5 p-8 rounded-[40px]">
                <h3 className="text-xl font-bold mb-8">Crescimento de Visualizações</h3>
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analyticsData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <XAxis dataKey="name" stroke="#52525b" />
                      <YAxis stroke="#52525b" />
                      <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid #333' }} />
                      <Area type="monotone" dataKey="views" stroke="#10b981" fill="#10b98120" strokeWidth={4} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-[#111] border border-white/5 p-8 rounded-[40px]">
                <h3 className="text-xl font-bold mb-8">Engajamento por Post</h3>
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <XAxis dataKey="name" stroke="#52525b" />
                      <YAxis stroke="#52525b" />
                      <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid #333' }} />
                      <Bar dataKey="engagement" fill="#f59e0b" radius={[10, 10, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>
        ) : activeTab === 'history' ? (
          <section className="space-y-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold flex items-center gap-3">
                  <History className="w-8 h-8 text-emerald-500" />
                  Histórico de Análises
                </h2>
                <p className="text-zinc-400 mt-2">Acesse suas análises passadas e aprenda com a evolução dos seus vídeos.</p>
              </div>
            </div>

            {videos.filter(v => v.analysis).length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {videos.filter(v => v.analysis).map((video) => (
                  <motion.div 
                    key={video.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-[#111] border border-white/5 rounded-3xl p-6 flex items-center gap-6 hover:border-emerald-500/30 transition-all group"
                  >
                    <div className="w-24 h-32 rounded-2xl overflow-hidden flex-shrink-0 relative">
                      <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => setSelectedVideo(video)}
                          className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center text-black"
                        >
                          <Zap className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 bg-emerald-500/10 text-emerald-500 rounded-md border border-emerald-500/20">
                          {video.platform}
                        </span>
                        <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-500 uppercase">
                          <Clock className="w-3 h-3" />
                          {video.analyzedAt ? new Date(video.analyzedAt).toLocaleString('pt-BR') : 'Data desconhecida'}
                        </div>
                      </div>
                      <h3 className="text-xl font-bold mb-1 group-hover:text-emerald-400 transition-colors">{video.title}</h3>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold text-zinc-500 uppercase">Score:</span>
                          <span className="text-sm font-black text-emerald-500">{video.analysis?.viral_score}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold text-zinc-500 uppercase">Tema:</span>
                          <span className="text-sm font-bold text-white">{video.analysis?.tema}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setSelectedVideo(video)}
                        className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-white transition-all"
                        title="Ver Detalhes"
                      >
                        <BarChart3 className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => handleDeleteHistory(video.id)}
                        className="p-3 bg-red-500/10 hover:bg-red-500/20 rounded-xl text-red-500 transition-all"
                        title="Remover do Histórico"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="bg-zinc-900/50 border border-dashed border-white/10 rounded-[40px] p-20 text-center">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                  <History className="w-10 h-10 text-zinc-700" />
                </div>
                <h3 className="text-xl font-bold mb-2">Histórico vazio</h3>
                <p className="text-zinc-500 max-w-md mx-auto">As análises que você realizar aparecerão aqui para consulta rápida e aprendizado contínuo.</p>
              </div>
            )}
          </section>
        ) : activeTab === 'trending' ? (
          <section className="space-y-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold flex items-center gap-3">
                  <TrendingUp className="w-8 h-8 text-emerald-500" />
                  Previsão de Tendências
                </h2>
                <p className="text-zinc-400 mt-2">Insights baseados em IA sobre o que viralizará nas próximas semanas.</p>
              </div>
              <button 
                onClick={handlePredictTrends}
                disabled={isPredicting}
                className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-8 py-4 rounded-2xl flex items-center gap-3 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={cn("w-5 h-5", isPredicting && "animate-spin")} />
                <span>{predictedTrends.length > 0 ? 'Atualizar Previsões' : 'Gerar Previsões'}</span>
              </button>
            </div>

            {isPredicting ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-6">
                <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                <p className="text-zinc-400 font-medium animate-pulse">Analisando padrões virais e prevendo o futuro...</p>
              </div>
            ) : predictedTrends.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {predictedTrends.map((trend, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-[#111] border border-white/5 rounded-[32px] p-8 hover:border-emerald-500/30 transition-all group"
                  >
                    <div className="flex items-start justify-between mb-6">
                      <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:bg-emerald-500 group-hover:text-black transition-all">
                        <Zap className="w-6 h-6" />
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-1">Probabilidade</span>
                        <span className="text-2xl font-black text-emerald-500">{trend.probability}%</span>
                      </div>
                    </div>
                    
                    <h3 className="text-xl font-bold mb-3 group-hover:text-emerald-400 transition-colors">{trend.title}</h3>
                    <p className="text-zinc-400 text-sm leading-relaxed mb-6">{trend.description}</p>
                    
                    <div className="space-y-4">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">Por que está surgindo?</span>
                        <p className="text-xs text-zinc-300 italic">"{trend.why_it_is_emerging}"</p>
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                        {trend.keywords.map((kw, j) => (
                          <span key={j} className="px-2 py-1 bg-white/5 rounded-md text-[10px] font-bold text-zinc-500 border border-white/5">
                            #{kw}
                          </span>
                        ))}
                      </div>

                      <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase">Janela de Tempo</span>
                        <span className="text-xs font-bold text-emerald-500">{trend.timeframe}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="bg-zinc-900/50 border border-dashed border-white/10 rounded-[40px] p-20 text-center">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                  <TrendingUp className="w-10 h-10 text-zinc-700" />
                </div>
                <h3 className="text-xl font-bold mb-2">Nenhuma previsão gerada</h3>
                <p className="text-zinc-500 max-w-md mx-auto">Clique no botão acima para que o SpyReels AI analise os dados atuais e preveja as próximas grandes tendências.</p>
              </div>
            )}
          </section>
        ) : (
          <div className="py-20 text-center">
            <h2 className="text-2xl font-bold text-zinc-500">Em breve...</h2>
          </div>
        )}
      </main>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedVideo && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedVideo(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-xl"
            />
            
            <motion.div 
              layoutId={`video-${selectedVideo.id}`}
              className="relative w-full max-w-6xl bg-[#111] rounded-[40px] overflow-hidden border border-white/10 shadow-2xl flex flex-col md:flex-row h-full max-h-[90vh]"
            >
              {/* Left: Video/Thumb */}
              <div className="w-full md:w-2/5 relative bg-black flex flex-col">
                {/* Mobile Back Button */}
                <button 
                  onClick={() => setSelectedVideo(null)}
                  className="absolute top-4 left-4 z-[60] md:hidden w-10 h-10 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white border border-white/10"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <div className="flex-1 relative overflow-hidden group/player">
                  <video 
                    src={selectedVideo.video_url} 
                    className="w-full h-full object-cover"
                    poster={selectedVideo.thumbnail}
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                  />
                  <div className="absolute top-4 left-4 z-10">
                    <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10 flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      Fonte Original
                    </div>
                  </div>
                </div>

                <div className="p-8 bg-zinc-900/50 border-t border-white/5">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="px-3 py-1 bg-emerald-500 text-black text-[10px] font-black uppercase rounded-full">Viral</span>
                    <span className="px-3 py-1 bg-white/10 backdrop-blur-md text-white text-[10px] font-black uppercase rounded-full border border-white/10">{selectedVideo.platform}</span>
                  </div>
                  <h2 className="text-2xl font-bold mb-2 line-clamp-2">{selectedVideo.title}</h2>
                  <p className="text-zinc-500 text-sm mb-4 font-medium flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Fonte: <span className="text-zinc-300">{selectedVideo.source}</span>
                  </p>
                  
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <a 
                      href={selectedVideo.original_link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold py-3 rounded-xl border border-white/10 transition-all"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Ver na Fonte
                    </a>
                    <a 
                      href={selectedVideo.video_url} 
                      download 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold py-3 rounded-xl border border-white/10 transition-all"
                    >
                      <Download className="w-3 h-3" />
                      Baixar Original
                    </a>
                  </div>

                  <div className="flex items-center gap-6 text-zinc-400 font-bold">
                    <div className="flex flex-col">
                      <span className="text-white text-xl">{selectedVideo.likes}</span>
                      <span className="text-[10px] uppercase tracking-widest">Curtidas</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-white text-xl">{selectedVideo.engagement}</span>
                      <span className="text-[10px] uppercase tracking-widest">Engajamento</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Analysis */}
              <div className="flex-1 p-8 md:p-12 overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between mb-12">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => setSelectedVideo(null)}
                      className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors group/back mr-4"
                    >
                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover/back:bg-white/10 transition-all">
                        <ArrowLeft className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-bold">Voltar</span>
                    </button>
                    <div className="h-8 w-px bg-white/10 mr-4" />
                    <button 
                      onClick={() => handleAnalyze(selectedVideo)}
                      disabled={isAnalyzing}
                      className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-wait text-black font-bold px-8 py-4 rounded-2xl flex items-center gap-3 transition-all shadow-lg shadow-emerald-500/20"
                    >
                      {isAnalyzing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                      <span>{selectedVideo.analysis ? 'Refazer Análise' : 'Analisar Viralidade'}</span>
                    </button>
                    <button 
                      onClick={() => handleShareStrategy(selectedVideo)}
                      disabled={!selectedVideo.analysis}
                      className="bg-white/5 hover:bg-white/10 disabled:opacity-30 text-white font-bold px-8 py-4 rounded-2xl flex items-center gap-3 transition-all border border-white/5"
                    >
                      <Share2 className="w-5 h-5" />
                      <span>Compartilhar</span>
                    </button>
                    <button 
                      onClick={() => handleDownloadStrategy(selectedVideo)}
                      disabled={!selectedVideo.analysis}
                      className="bg-white/5 hover:bg-white/10 disabled:opacity-30 text-white font-bold px-8 py-4 rounded-2xl flex items-center gap-3 transition-all border border-white/5"
                    >
                      <Download className="w-5 h-5" />
                      <span>Baixar</span>
                    </button>
                  </div>
                  <button 
                    onClick={() => setSelectedVideo(null)}
                    className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-all text-zinc-400 hover:text-white"
                    title="Fechar"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {!selectedVideo.analysis && !isAnalyzing && (
                  <div className="h-full flex flex-col items-center justify-center text-center py-20">
                    <div className="w-24 h-24 bg-zinc-900 rounded-3xl flex items-center justify-center mb-6">
                      <BarChart3 className="w-12 h-12 text-zinc-700" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">Pronto para Remodelar?</h3>
                    <p className="text-zinc-500 max-w-xs">Inicie a análise de IA para gerar roteiros, ganchos e estratégias de viralização.</p>
                  </div>
                )}

                {isAnalyzing && (
                  <div className="h-full flex flex-col items-center justify-center text-center py-20">
                    <div className="relative mb-8">
                      <div className="w-24 h-24 border-4 border-emerald-500/20 rounded-full" />
                      <div className="absolute inset-0 w-24 h-24 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin" />
                      <Zap className="absolute inset-0 m-auto w-8 h-8 text-emerald-500 animate-pulse" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">SpyReels AI em Ação</h3>
                    <p className="text-zinc-500 max-w-xs">Analisando narrativa, sentimentos e padrões virais...</p>
                  </div>
                )}

                {selectedVideo.analysis && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-12"
                  >
                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-zinc-900/50 p-6 rounded-3xl border border-white/5">
                        <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-1">Viral Score</span>
                        <span className="text-3xl font-black text-emerald-500">{selectedVideo.analysis.viral_score}</span>
                      </div>
                      <div className="bg-zinc-900/50 p-6 rounded-3xl border border-white/5">
                        <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-1">Emoção</span>
                        <span className="text-xl font-bold text-white">{selectedVideo.analysis.emoção_dominante}</span>
                      </div>
                      <div className="bg-zinc-900/50 p-6 rounded-3xl border border-white/5">
                        <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-1">Retenção</span>
                        <span className="text-xl font-bold text-white">{selectedVideo.analysis.retention_pattern}</span>
                      </div>
                      <div className="bg-zinc-900/50 p-6 rounded-3xl border border-white/5">
                        <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-1">Gancho</span>
                        <span className="text-xl font-bold text-white">{selectedVideo.analysis.gancho}</span>
                      </div>
                    </div>

                    {/* AI Preview Section */}
                    <div className="bg-zinc-900/50 p-8 rounded-[32px] border border-white/5 overflow-hidden relative">
                      <div className="flex items-center justify-between mb-6">
                        <h4 className="text-xl font-bold flex items-center gap-2">
                          <Eye className="w-5 h-5 text-emerald-500" />
                          AI Preview & Fallback
                        </h4>
                        <div className="flex items-center gap-2">
                          {selectedVideo.analysis.actions.map(action => (
                            <span key={action} className="px-2 py-1 bg-white/5 rounded text-[8px] font-bold uppercase text-zinc-500 border border-white/5">
                              {action}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="aspect-video bg-black rounded-2xl overflow-hidden border border-white/10 relative group">
                          <video 
                            src={selectedVideo.analysis.preview_data.playable_url} 
                            className="w-full h-full object-cover"
                            poster={selectedVideo.analysis.preview_data.thumbnail_fallback}
                            controls
                          />
                          <div className="absolute top-4 left-4 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[10px] font-bold text-white border border-white/10">
                            Preview Clip: {selectedVideo.analysis.preview_data.preview_clip}
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                            <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-2">Padrão de Retenção Detectado</span>
                            <p className="text-sm text-zinc-300 italic">"{selectedVideo.analysis.retention_pattern}"</p>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <button 
                              onClick={() => handleGenerateVideo(selectedVideo, 'remodeled')}
                              disabled={isGeneratingVideo === selectedVideo.id}
                              className="bg-emerald-500 text-black font-bold py-3 rounded-xl text-sm hover:bg-emerald-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                              {isGeneratingVideo === selectedVideo.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                              Gerar Padrão
                            </button>
                            <button 
                              onClick={() => handleGenerateVideo(selectedVideo, 'short')}
                              disabled={isGeneratingVideo === selectedVideo.id}
                              className="bg-zinc-800 text-white font-bold py-3 rounded-xl text-sm hover:bg-zinc-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 border border-white/5"
                            >
                              {isGeneratingVideo === selectedVideo.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
                              Gerar Shorts
                            </button>
                            <a 
                              href={selectedVideo.video_url}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="col-span-2 bg-white/10 text-white font-bold py-3 rounded-xl text-sm hover:bg-white/20 transition-all flex items-center justify-center gap-2 border border-white/10"
                            >
                              <Download className="w-4 h-4" /> Baixar Original
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Sentiment Analysis */}
                    <div className="bg-zinc-900/50 p-8 rounded-[32px] border border-white/5">
                      <h4 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <MessageSquare className="w-5 h-5 text-emerald-500" />
                        Análise de Sentimento dos Comentários
                      </h4>
                      <div className="flex items-center gap-8 mb-8">
                        <div className="flex-1 space-y-4">
                          <div className="flex items-center justify-between text-sm font-bold">
                            <span className="flex items-center gap-2 text-emerald-400"><Smile className="w-4 h-4" /> Positivo</span>
                            <span>{selectedVideo.analysis.sentimento_comentarios.positivo}%</span>
                          </div>
                          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${selectedVideo.analysis.sentimento_comentarios.positivo}%` }} />
                          </div>
                          
                          <div className="flex items-center justify-between text-sm font-bold">
                            <span className="flex items-center gap-2 text-zinc-400"><Meh className="w-4 h-4" /> Neutro</span>
                            <span>{selectedVideo.analysis.sentimento_comentarios.neutro}%</span>
                          </div>
                          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-zinc-500" style={{ width: `${selectedVideo.analysis.sentimento_comentarios.neutro}%` }} />
                          </div>

                          <div className="flex items-center justify-between text-sm font-bold">
                            <span className="flex items-center gap-2 text-red-400"><Frown className="w-4 h-4" /> Negativo</span>
                            <span>{selectedVideo.analysis.sentimento_comentarios.negativo}%</span>
                          </div>
                          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-red-500" style={{ width: `${selectedVideo.analysis.sentimento_comentarios.negativo}%` }} />
                          </div>
                        </div>
                        <div className="w-px h-32 bg-white/5" />
                        <div className="flex-1">
                          <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-4">Temas Recorrentes</span>
                          <div className="flex flex-wrap gap-2">
                            {selectedVideo.analysis.sentimento_comentarios.temas_recorrentes.map((tema, i) => (
                              <span key={i} className="px-3 py-1 bg-white/5 rounded-lg text-xs font-bold text-zinc-300 border border-white/5">
                                {tema}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Remodel Section */}
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-2xl font-bold flex items-center gap-2">
                          <RefreshCw className="w-6 h-6 text-emerald-500" />
                          Remodelagem Estratégica
                        </h4>
                        <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                          {['remodeled', 'short', 'aggressive'].map((v) => (
                            <button
                              key={v}
                              onClick={() => setScriptVersion(v as any)}
                              className={cn(
                                "px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                                scriptVersion === v ? "bg-emerald-500 text-black" : "text-zinc-500 hover:text-white"
                              )}
                            >
                              {v === 'remodeled' ? 'Padrão' : v === 'short' ? 'TikTok/Shorts' : 'Agressivo'}
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-zinc-900/50 p-8 rounded-[32px] border border-white/5 relative group">
                          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={() => handleCopyPrompt(
                                scriptVersion === 'remodeled' 
                                  ? selectedVideo.analysis!.roteiro_remodelado 
                                  : scriptVersion === 'short' 
                                  ? selectedVideo.analysis!.short_version_script 
                                  : selectedVideo.analysis!.aggressive_viral_script
                              )}
                              className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-all"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                          <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-4">
                            {scriptVersion === 'remodeled' ? 'Roteiro Otimizado' : scriptVersion === 'short' ? 'Versão Curta (15s)' : 'Versão Viral Agressiva'}
                          </span>
                          <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                            {scriptVersion === 'remodeled' 
                              ? selectedVideo.analysis.roteiro_remodelado 
                              : scriptVersion === 'short' 
                              ? selectedVideo.analysis.short_version_script 
                              : selectedVideo.analysis.aggressive_viral_script}
                          </p>
                        </div>
                        <div className="space-y-6">
                          <div className="bg-zinc-900/50 p-8 rounded-[32px] border border-white/5">
                            <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-4">Título Otimizado</span>
                            <p className="text-xl font-bold text-emerald-400">{selectedVideo.analysis.titulo_sugerido}</p>
                          </div>
                          <div className="bg-zinc-900/50 p-8 rounded-[32px] border border-white/5">
                            <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-4">Ideia de Remix</span>
                            <p className="text-zinc-300">{selectedVideo.analysis.ideia_de_remix}</p>
                          </div>
                          
                          <div className="bg-zinc-900/50 p-8 rounded-[32px] border border-white/5">
                            <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-4">Legendas Impactantes</span>
                            <ul className="space-y-2">
                              {selectedVideo.analysis.legendas_impactantes.map((legenda, i) => (
                                <li key={i} className="text-sm text-zinc-300 flex items-start gap-2">
                                  <span className="text-emerald-500 font-bold">•</span>
                                  {legenda}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="bg-zinc-900/50 p-8 rounded-[32px] border border-white/5">
                            <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-4">CTAs Recomendados</span>
                            <div className="flex flex-wrap gap-2">
                              {selectedVideo.analysis.ctas.map((cta, i) => (
                                <span key={i} className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-lg text-xs font-bold border border-emerald-500/20">
                                  {cta}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {selectedVideo.analysis.hashtags.map((tag, i) => (
                              <span key={i} className="text-emerald-500 font-bold">#{tag}</span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Creation Prompts Section */}
                      <div className="bg-emerald-500/5 border border-emerald-500/10 p-8 rounded-[40px] space-y-8">
                        <div className="flex items-center justify-between">
                          <h4 className="text-2xl font-bold flex items-center gap-2">
                            <Zap className="w-6 h-6 text-emerald-500" />
                            Prompts de Criação (IA)
                          </h4>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => handleShare('TikTok Creator Fund')}
                              className="px-4 py-2 bg-black text-white text-[10px] font-black uppercase rounded-xl border border-white/10 hover:bg-zinc-900 transition-all flex items-center gap-2"
                            >
                              <Share2 className="w-3 h-3" />
                              Monetizar
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {/* Visual */}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Visual (Midjourney/Runway)</span>
                              <button onClick={() => handleCopyPrompt(selectedVideo.analysis?.creation_prompts.visual.main_prompt || '')} className="text-emerald-500 hover:text-emerald-400 transition-colors"><Copy className="w-4 h-4" /></button>
                            </div>
                            <div className="bg-black/40 p-4 rounded-2xl text-xs text-zinc-400 italic border border-white/5 leading-relaxed min-h-[80px]">
                              {selectedVideo.analysis.creation_prompts.visual.main_prompt}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                <span className="text-[8px] font-black uppercase text-zinc-600 block mb-1">Iluminação</span>
                                <span className="text-[10px] text-zinc-400 leading-tight block">{selectedVideo.analysis.creation_prompts.visual.lighting}</span>
                              </div>
                              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                <span className="text-[8px] font-black uppercase text-zinc-600 block mb-1">Câmera</span>
                                <span className="text-[10px] text-zinc-400 leading-tight block">{selectedVideo.analysis.creation_prompts.visual.camera}</span>
                              </div>
                            </div>
                          </div>

                          {/* Audio */}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Áudio/Trilha</span>
                              <button onClick={() => handleCopyPrompt(`${selectedVideo.analysis?.creation_prompts.audio.mood}, ${selectedVideo.analysis?.creation_prompts.audio.instruments}`)} className="text-emerald-500 hover:text-emerald-400 transition-colors"><Copy className="w-4 h-4" /></button>
                            </div>
                            <div className="bg-black/40 p-4 rounded-2xl text-xs text-zinc-400 italic border border-white/5 leading-relaxed min-h-[80px]">
                              {selectedVideo.analysis.creation_prompts.audio.mood}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                <span className="text-[8px] font-black uppercase text-zinc-600 block mb-1">Instrumentos</span>
                                <span className="text-[10px] text-zinc-400 leading-tight block">{selectedVideo.analysis.creation_prompts.audio.instruments}</span>
                              </div>
                              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                <span className="text-[8px] font-black uppercase text-zinc-600 block mb-1">Tempo</span>
                                <span className="text-[10px] text-zinc-400 leading-tight block">{selectedVideo.analysis.creation_prompts.audio.tempo}</span>
                              </div>
                            </div>
                          </div>

                          {/* Editing */}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Estilo de Edição</span>
                              <button onClick={() => handleCopyPrompt(selectedVideo.analysis?.creation_prompts.editing.pace || '')} className="text-emerald-500 hover:text-emerald-400 transition-colors"><Copy className="w-4 h-4" /></button>
                            </div>
                            <div className="bg-black/40 p-4 rounded-2xl text-xs text-zinc-400 italic border border-white/5 leading-relaxed min-h-[80px]">
                              {selectedVideo.analysis.creation_prompts.editing.pace}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                <span className="text-[8px] font-black uppercase text-zinc-600 block mb-1">Transições</span>
                                <span className="text-[10px] text-zinc-400 leading-tight block">{selectedVideo.analysis.creation_prompts.editing.transitions}</span>
                              </div>
                              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                <span className="text-[8px] font-black uppercase text-zinc-600 block mb-1">Color Grading</span>
                                <span className="text-[10px] text-zinc-400 leading-tight block">{selectedVideo.analysis.creation_prompts.editing.color_grading}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Style Refinement Presets */}
                        <div className="pt-8 border-t border-white/5">
                          <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block mb-4">Refinar Estilo (Presets Rápidos)</span>
                          <div className="flex flex-wrap gap-2">
                            {['Cinematográfico', 'Cyberpunk', 'Minimalista', 'Vlog Dinâmico', 'Retrô/VHS', 'Alta Saturação', 'Documental'].map((style) => (
                              <button 
                                key={style}
                                onClick={() => showToast(`Estilo "${style}" aplicado à sugestão!`, 'info')}
                                className="px-3 py-1.5 bg-white/5 hover:bg-emerald-500/20 hover:text-emerald-400 rounded-lg text-[10px] font-bold text-zinc-400 border border-white/5 transition-all"
                              >
                                {style}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notifications */}
      <div className="fixed bottom-8 right-8 z-[200] space-y-3 pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              className={cn(
                "pointer-events-auto px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border backdrop-blur-xl min-w-[300px]",
                toast.type === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" : "bg-zinc-900/90 border-white/10 text-white"
              )}
            >
              <div className="relative flex items-center justify-center">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <Bell className="w-5 h-5 text-emerald-500" />
                )}
                <motion.div 
                  animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 bg-emerald-500/20 rounded-full blur-sm"
                />
              </div>
              <span className="font-bold text-sm">{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
    </ErrorBoundary>
  );
}
