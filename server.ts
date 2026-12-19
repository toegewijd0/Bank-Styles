import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import {
  VISUAL_THUMBNAIL_SCHEMA,
  buildThumbnailPrompt,
  normalizeThumbnailSpec,
} from './src/utils/thumbnailSpec.ts';
import type { StyleBlueprint } from './src/types/blueprint.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/styles/generate-thumbnail', async (req, res) => {
    const body = req.body as {
      title?: unknown;
      tags?: unknown;
      blueprint?: unknown;
    } | null;

    if (
      !body ||
      typeof body.blueprint !== 'object' ||
      body.blueprint === null ||
      Array.isArray(body.blueprint)
    ) {
      res.status(400).json({ error: 'Request must include a valid Style Blueprint JSON object.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to generate AI thumbnails.',
      });
      return;
    }

    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Untitled Style';
    const tags = Array.isArray(body.tags)
      ? body.tags.filter((t): t is string => typeof t === 'string')
      : [];
    const blueprint = body.blueprint as StyleBlueprint;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { timeout: 25000, headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You are an After Effects motion graphics director. Translate any video editing Style Blueprint JSON into a vivid, faithful 3-scene looping visual thumbnail choreography.',
        input: buildThumbnailPrompt(title, tags, blueprint),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: VISUAL_THUMBNAIL_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini returned an empty response while designing the thumbnail spec.',
        });
        return;
      }

      const parsedSpec = JSON.parse(rawText);
      const spec = normalizeThumbnailSpec(parsedSpec, title, blueprint);
      res.json({ ok: true, model: 'gemini-3.5-flash-lite', spec });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI thumbnail spec.';
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('403')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
            ? 429
            : message.includes('API_KEY_INVALID') || message.includes('400')
              ? 400
              : 502;
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
