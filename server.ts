import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import * as admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import firebaseConfig from "./firebase-applet-config.json";

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

// Use the specific database ID if provided in the config
const firestoreDb = firebaseConfig.firestoreDatabaseId 
  ? getFirestore(admin.apps[0]!, firebaseConfig.firestoreDatabaseId)
  : getFirestore();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "SpyReels AI SaaS 2026 Backend Active" });
  });

  app.get("/api/videos", async (req, res) => {
    try {
      const snapshot = await firestoreDb.collection('videos').orderBy('createdAt', 'desc').get();
      const videos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(videos);
    } catch (error) {
      console.error("Error fetching videos:", error);
      res.status(500).json({ error: "Failed to fetch videos" });
    }
  });

  app.post("/api/videos/scan", async (req, res) => {
    try {
      const platforms = ['TikTok', 'Instagram', 'YouTube Shorts', 'Kwai', 'Facebook', 'Twitter X'];
      const platform = platforms[Math.floor(Math.random() * platforms.length)];
      
      const newVideo = {
        title: `Novo Viral Detectado #${Math.floor(Math.random() * 1000)}`,
        description: 'Análise em tempo real de tendência emergente com spike de crescimento detectado.',
        thumbnail: `https://picsum.photos/seed/viral${Date.now()}/400/600`,
        platform: platform,
        likes: `${(Math.random() * 100 + 10).toFixed(1)}k`,
        comments_count: Math.floor(Math.random() * 5000 + 2000).toString(),
        engagement: `${(Math.random() * 20 + 8).toFixed(1)}%`,
        original_link: '#',
        video_url: 'https://www.w3schools.com/html/movie.mp4',
        source: 'Autonomous Crawler Engine v7.0',
        comments: [
          "Isso vai explodir!",
          "Acabei de ver algo parecido",
          "Tendência confirmada",
          "Vou aplicar agora",
          "Ótimo insight"
        ],
        status: 'pending',
        createdAt: new Date().toISOString(),
        hash: Math.random().toString(36).substring(7)
      };
      
      const docRef = await firestoreDb.collection('videos').add(newVideo);
      res.json({ id: docRef.id, ...newVideo });
    } catch (error) {
      console.error("Error scanning video:", error);
      res.status(500).json({ error: "Failed to scan video" });
    }
  });


  // SaaS Pipeline Routes
  app.post("/api/generate-script", (req, res) => {
    const { videoId, version, scriptOverride } = req.body;
    
    let finalScript = scriptOverride || {
      hook: "Você não vai acreditar no que essa IA fez hoje...",
      body: "Eu testei a nova ferramenta de automação e o resultado foi insano. Em menos de 10 minutos, consegui criar 5 vídeos virais.",
      cta: "Comenta 'EU QUERO' para receber o link!",
      hashtags: ["#ia", "#automacao", "#viral", "#spyreels"]
    };

    if (version === 'short') {
      finalScript = "🔥 IA VIRAL EM 10s! Testei e funcionou. Comenta 'QUERO'!";
    } else if (version === 'aggressive') {
      finalScript = "🚨 PARE TUDO! Se você não usa IA, está perdendo dinheiro. Veja isso agora!";
    }

    res.json({
      status: "success",
      scriptId: `script-${Date.now()}`,
      version: version || 'remodeled',
      script: finalScript
    });
  });

  app.post("/api/generate-video", (req, res) => {
    const { videoId, scriptId } = req.body;
    // Simulate long processing
    res.json({
      status: "success",
      videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4", // Mock video
      status_detail: "rendered"
    });
  });

  app.post("/api/publish", (req, res) => {
    const { videoId, platform } = req.body;
    res.json({
      status: "success",
      publishedUrl: `https://${platform?.toLowerCase() || 'tiktok'}.com/reels/mock-${Date.now()}`
    });
  });

  // Simulated "automated" comment fetching
  app.post("/api/videos/:id/fetch-comments", async (req, res) => {
    const { id } = req.params;
    try {
      const videoDoc = await firestoreDb.collection('videos').doc(id).get();
      
      if (!videoDoc.exists) {
        return res.status(404).json({ error: "Video not found" });
      }

      const videoData = videoDoc.data() as any;
      const comments = videoData.comments || [];

      // Simulate finding new viral comments
      const newComments = [
        "Essa dica é ouro!",
        "Testei e funcionou muito bem",
        "Qual ferramenta você usou?",
        "Faz um tutorial passo a passo",
        "Isso é revolucionário!"
      ];

      const randomComment = newComments[Math.floor(Math.random() * newComments.length)];
      comments.push(randomComment);
      const newCount = (parseInt(videoData.comments_count || "0") + 1).toString();
      
      await firestoreDb.collection('videos').doc(id).update({
        comments: comments,
        comments_count: newCount
      });
      
      res.json({ 
        message: "Comments fetched successfully", 
        newComment: randomComment,
        totalComments: comments.length 
      });
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  app.post("/api/generate-script", async (req, res) => {
    const { videoId, analysis, version, scriptOverride } = req.body;
    try {
      const scriptId = `script-${Date.now()}`;
      const scriptData = {
        id: scriptId,
        videoId,
        version,
        script: scriptOverride || (analysis ? analysis.roteiro_remodelado : "Default script"),
        createdAt: new Date().toISOString()
      };
      
      await firestoreDb.collection("scripts").doc(scriptId).set(scriptData);
      res.json({ scriptId, script: scriptData.script });
    } catch (error) {
      console.error("Error generating script:", error);
      res.status(500).json({ error: "Failed to generate script" });
    }
  });

  app.post("/api/generate-video", async (req, res) => {
    const { videoId, scriptId, script } = req.body;
    try {
      // Mocking video generation
      const videoUrl = `https://storage.googleapis.com/spyreels-bucket/generated/${videoId}-${Date.now()}.mp4`;
      res.json({ videoUrl });
    } catch (error) {
      console.error("Error generating video:", error);
      res.status(500).json({ error: "Failed to generate video" });
    }
  });

  app.post("/api/publish", async (req, res) => {
    const { videoId, platform } = req.body;
    try {
      // Mocking publication
      res.json({ status: "success", publishedAt: new Date().toISOString() });
    } catch (error) {
      console.error("Error publishing video:", error);
      res.status(500).json({ error: "Failed to publish video" });
    }
  });


  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
