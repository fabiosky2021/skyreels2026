import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ViralAnalysis {
  viral_score: number;
  tema: string;
  narrativa: string;
  emoção_dominante: string;
  gancho: string;
  retention_pattern: string;
  sentimento_comentarios: {
    positivo: number;
    negativo: number;
    neutro: number;
    temas_recorrentes: string[];
  };
  roteiro_remodelado: string;
  short_version_script: string;
  aggressive_viral_script: string;
  titulo_sugerido: string;
  hashtags: string[];
  ideia_de_remix: string;
  legendas_impactantes: string[];
  ctas: string[];
  preview_data: {
    playable_url: string;
    preview_clip: string;
    thumbnail_fallback: string;
  };
  actions: string[];
  creation_prompts: {
    visual: {
      main_prompt: string;
      lighting: string;
      camera: string;
    };
    audio: {
      mood: string;
      instruments: string;
      tempo: string;
    };
    editing: {
      pace: string;
      transitions: string;
      color_grading: string;
    };
  };
}

export interface ViralVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  platform: string;
  likes: string;
  comments_count: string;
  engagement: string;
  original_link: string;
  comments: string[];
  analysis?: ViralAnalysis;
  analyzedAt?: string;
}

export interface PredictedTrend {
  title: string;
  description: string;
  probability: number;
  timeframe: string;
  keywords: string[];
  why_it_is_emerging: string;
}

export async function predictTrends(videos: ViralVideo[]): Promise<PredictedTrend[]> {
  const videoContext = videos.map(v => ({
    title: v.title,
    analysis: v.analysis
  })).filter(v => v.analysis);

  if (videoContext.length === 0) return [];

  const prompt = `
    Com base nos seguintes vídeos virais e suas análises atuais:
    ${JSON.stringify(videoContext, null, 2)}

    Sua tarefa é prever 3 TENDÊNCIAS EMERGENTES para os próximos 15-30 dias.
    Considere padrões de temas, emoções e narrativas que estão começando a ganhar tração.

    Retorne APENAS um JSON válido seguindo este esquema:
    [
      {
        "title": string,
        "description": string,
        "probability": number (0-100),
        "timeframe": string (ex: "7-14 dias"),
        "keywords": string[],
        "why_it_is_emerging": string
      }
    ]
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Erro na previsão de tendências:", error);
    return [];
  }
}

export async function analyzeViralVideo(videoData: { title: string, description: string, comments: string[], thumbnail?: string }): Promise<ViralAnalysis> {
  const prompt = `
    Analise o seguinte vídeo viral e seus comentários:
    Título: ${videoData.title}
    Descrição: ${videoData.description}
    Thumbnail Original: ${videoData.thumbnail || 'N/A'}
    Comentários: ${videoData.comments.join(" | ")}

    Sua tarefa é:
    1. Calcular um SCORE DE VIRALIDADE (0-100).
    2. Identificar o tema, narrativa e emoção dominante.
    3. Identificar o GANCHO (hook) e o PADRÃO DE RETENÇÃO (retention_pattern).
    4. Analisar o sentimento dos comentários (quantificar em porcentagem: positivo, negativo, neutro).
    5. Identificar temas recorrentes nas discussões dos comentários.
    6. Criar três versões de roteiro:
       - roteiro_remodelado: Versão otimizada mantendo a essência.
       - short_version_script: Versão ultra-curta (15-30s) para TikTok/Shorts. Deve ser extremamente concisa, ter um gancho (hook) irresistível nos primeiros 3 segundos e um CTA (Call to Action) claro no final.
       - aggressive_viral_script: Versão agressiva com ganchos de choque e ritmo frenético.
    7. Gerar título otimizado e hashtags.
    8. Sugerir uma ideia de remix.
    9. Gerar 3 legendas curtas e impactantes para o vídeo.
    10. Gerar 3 CTAs (Call to Actions) claros que incentivem o engajamento.
    11. Gerar preview_data:
        - playable_url: Use uma URL de vídeo mock funcional (ex: https://www.w3schools.com/html/mov_bbb.mp4).
        - preview_clip: Descrição do clipe de 3-5s para preview.
        - thumbnail_fallback: URL de thumbnail de fallback baseada no tema.
    12. Definir uma lista de ações recomendadas para a UI (ex: ["play", "remodel", "generate_video", "publish"]).
    13. Fornecer PROMPTS DE CRIAÇÃO extremamente detalhados e estruturados:
        - visual:
          - main_prompt: Prompt principal para gerador de imagem/vídeo.
          - lighting: Detalhes de iluminação e cores.
          - camera: Sugestões de ângulos e movimentos de câmera.
        - audio:
          - mood: O clima emocional do som.
          - instruments: Instrumentos ou tipos de sons recomendados.
          - tempo: Velocidade e ritmo (ex: 120 BPM, lento, frenético).
        - editing:
          - pace: Ritmo dos cortes.
          - transitions: Tipos de transições recomendadas.
          - color_grading: Estilo de tratamento de cor.

    Retorne APENAS um JSON válido seguindo este esquema:
    {
      "viral_score": number,
      "tema": string,
      "narrativa": string,
      "emoção_dominante": string,
      "gancho": string,
      "retention_pattern": string,
      "sentimento_comentarios": {
        "positivo": number,
        "negativo": number,
        "neutro": number,
        "temas_recorrentes": string[]
      },
      "roteiro_remodelado": string,
      "short_version_script": string,
      "aggressive_viral_script": string,
      "titulo_sugerido": string,
      "hashtags": string[],
      "ideia_de_remix": string,
      "legendas_impactantes": string[],
      "ctas": string[],
      "preview_data": {
        "playable_url": string,
        "preview_clip": string,
        "thumbnail_fallback": string
      },
      "actions": string[],
      "creation_prompts": {
        "visual": {
          "main_prompt": string,
          "lighting": string,
          "camera": string
        },
        "audio": {
          "mood": string,
          "instruments": string,
          "tempo": string
        },
        "editing": {
          "pace": string,
          "transitions": string,
          "color_grading": string
        }
      }
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Erro na análise Gemini:", error);
    throw error;
  }
}
