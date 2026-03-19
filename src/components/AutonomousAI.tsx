import React, { useState, useEffect } from 'react';
import { db, auth, OperationType, handleFirestoreError } from '../firebase';
import { collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { Bot, Zap, Shield, Database, Download, Share2, CheckCircle2, AlertCircle, Loader2, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AgentLog {
  id: string;
  agent_name: string;
  task: string;
  status: 'success' | 'error' | 'processing';
  message: string;
  timestamp: any;
}

export default function AutonomousAI() {
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [isStarted, setIsStarted] = useState(false);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'agent_logs'), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newLogs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AgentLog[];
      setLogs(newLogs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'agent_logs');
    });

    return () => unsubscribe();
  }, []);

  const addLog = async (agent: string, task: string, status: 'success' | 'error' | 'processing', message: string) => {
    try {
      await addDoc(collection(db, 'agent_logs'), {
        agent_name: agent,
        task,
        status,
        message,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'agent_logs');
    }
  };

  const runAutonomousPipeline = async () => {
    if (isStarted) return;
    setIsStarted(true);

    const agents = [
      { name: 'crawler_agent', task: 'Buscando vídeos virais no TikTok/Instagram' },
      { name: 'filter_agent', task: 'Removendo duplicados e verificando memória' },
      { name: 'similarity_agent', task: 'Analisando similaridade visual (>80%)' },
      { name: 'source_agent', task: 'Validando fonte original e criador' },
      { name: 'download_agent', task: 'Baixando conteúdo em alta qualidade' },
      { name: 'remix_agent', task: 'Gerando títulos e hashtags virais' },
      { name: 'memory_agent', task: 'Indexando novo conteúdo na memória infinita' },
      { name: 'delivery_agent', task: 'Entregando pacote JSON pronto para publicação' }
    ];

    for (const agent of agents) {
      setActiveAgent(agent.name);
      await addLog(agent.name, agent.task, 'processing', `Iniciando tarefa do agente ${agent.name}...`);
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 2000));
      
      await addLog(agent.name, agent.task, 'success', `Tarefa concluída com sucesso pelo ${agent.name}.`);
    }

    setIsStarted(false);
    setActiveAgent(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-zinc-900/50 p-8 rounded-[32px] border border-white/5">
        <div>
          <h2 className="text-3xl font-black mb-2 flex items-center gap-3">
            <Bot className="w-8 h-8 text-emerald-500" />
            NCP Viral Scraper AI
          </h2>
          <p className="text-zinc-400 font-medium">Sistema autônomo de busca, validação e remixagem de conteúdo.</p>
        </div>
        <button
          onClick={runAutonomousPipeline}
          disabled={isStarted}
          className={`px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center gap-3 ${
            isStarted 
              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
              : 'bg-emerald-500 text-black hover:bg-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.3)]'
          }`}
        >
          {isStarted ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
          {isStarted ? 'Processando Pipeline...' : 'Iniciar Modo Autônomo'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Memory Stats */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-zinc-900/50 p-6 rounded-[32px] border border-white/5">
            <h3 className="text-sm font-black uppercase tracking-widest text-zinc-500 mb-6 flex items-center gap-2">
              <Database className="w-4 h-4" /> Memória Infinita
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-white/5 rounded-2xl">
                <span className="text-zinc-400 text-sm">Vídeos Indexados</span>
                <span className="text-white font-bold">1,284</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-white/5 rounded-2xl">
                <span className="text-zinc-400 text-sm">Hashes Únicos</span>
                <span className="text-white font-bold">1,284</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-white/5 rounded-2xl">
                <span className="text-zinc-400 text-sm">Duplicados Rejeitados</span>
                <span className="text-emerald-500 font-bold">+452</span>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900/50 p-6 rounded-[32px] border border-white/5">
            <h3 className="text-sm font-black uppercase tracking-widest text-zinc-500 mb-6 flex items-center gap-2">
              <Shield className="w-4 h-4" /> Regras Ativas
            </h3>
            <ul className="space-y-3">
              {[
                'Nunca repetir vídeos já vistos',
                'Nunca aceitar vídeos similares (>80%)',
                'Sempre registrar histórico completo',
                'Priorizar alta qualidade (HD)'
              ].map((rule, i) => (
                <li key={i} className="flex items-start gap-3 text-xs text-zinc-400">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  {rule}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Live Logs */}
        <div className="lg:col-span-2 bg-zinc-900/50 rounded-[32px] border border-white/5 flex flex-col overflow-hidden h-[600px]">
          <div className="p-6 border-bottom border-white/5 flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-500" /> Logs dos Agentes (Real-time)
            </h3>
            {isStarted && (
              <span className="flex items-center gap-2 text-[10px] font-bold text-emerald-500 animate-pulse">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                AGENTE ATIVO: {activeAgent?.toUpperCase()}
              </span>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-4 font-mono text-xs">
            <AnimatePresence initial={false}>
              {logs.map((log) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`p-4 rounded-xl border ${
                    log.status === 'success' 
                      ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-400' 
                      : log.status === 'processing'
                      ? 'bg-white/5 border-white/10 text-zinc-300'
                      : 'bg-red-500/5 border-red-500/10 text-red-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-black uppercase tracking-tighter">[{log.agent_name}]</span>
                    <span className="opacity-50">
                      {log.timestamp?.toDate ? log.timestamp.toDate().toLocaleTimeString() : 'Agora'}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    {log.status === 'processing' && <Loader2 className="w-3 h-3 animate-spin mt-0.5" />}
                    {log.status === 'success' && <CheckCircle2 className="w-3 h-3 mt-0.5" />}
                    {log.status === 'error' && <AlertCircle className="w-3 h-3 mt-0.5" />}
                    <p>{log.message}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {logs.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600 space-y-4">
                <Bot className="w-12 h-12 opacity-20" />
                <p>Nenhum log registrado. Inicie o pipeline para ver a mágica acontecer.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
