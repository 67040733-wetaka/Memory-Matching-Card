import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MODEL_NAME = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

interface WordDefinitionResponse {
  word: string;
  definitionEn: string;
  definitionTh: string;
  partOfSpeech: string;
  exampleSentence: string;
  exampleBlanked: string;
}

interface SanitizedShape {
  kind: 'rect' | 'circle' | 'ellipse' | 'line' | 'polygon' | 'path';
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rx?: number;
  ry?: number;
  cx?: number;
  cy?: number;
  r?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: string;
  d?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  rotate?: number;
}

interface VectorIllustrationResponse {
  title: string;
  caption: string;
  background: string;
  accentBackground?: string;
  shapes: SanitizedShape[];
}

const definitionCache = new Map<string, WordDefinitionResponse>();
const illustrationCache = new Map<string, VectorIllustrationResponse>();

function isValidWord(input: unknown): input is string {
  if (typeof input !== 'string') return false;
  const trimmed = input.trim();
  return trimmed.length > 0 && trimmed.length <= 48 && /^[a-zA-Z-]+$/.test(trimmed);
}

function safeHex(color: unknown, fallback: string): string {
  if (typeof color !== 'string') return fallback;
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (trimmed === 'none') return 'none';
  return fallback;
}

function safeNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizePathData(d: unknown): string | null {
  if (typeof d !== 'string') return null;
  const trimmed = d.trim();
  if (!trimmed || trimmed.length > 800) return null;
  // Allow only valid SVG path command letters, digits, whitespace, dots, commas, and minus signs
  if (!/^[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]+$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizePolygonPoints(points: unknown): string | null {
  if (typeof points !== 'string') return null;
  const trimmed = points.trim();
  if (!trimmed || trimmed.length > 400) return null;
  if (!/^[0-9.,\-\s]+$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeIllustration(raw: unknown): VectorIllustrationResponse | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawShapes = Array.isArray(obj.shapes) ? obj.shapes : [];

  const shapes: SanitizedShape[] = [];
  for (const item of rawShapes.slice(0, 36)) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    const kind = s.kind;
    const fill = s.fill !== undefined ? safeHex(s.fill, 'none') : undefined;
    const stroke = s.stroke !== undefined ? safeHex(s.stroke, 'none') : undefined;
    const strokeWidth = s.strokeWidth !== undefined ? safeNumber(s.strokeWidth, 0, 20, 2) : undefined;
    const opacity = s.opacity !== undefined ? safeNumber(s.opacity, 0.05, 1, 1) : undefined;
    const rotate = s.rotate !== undefined ? safeNumber(s.rotate, -360, 360, 0) : undefined;

    if (kind === 'rect') {
      shapes.push({
        kind: 'rect',
        x: safeNumber(s.x, -80, 440, 0),
        y: safeNumber(s.y, -80, 340, 0),
        width: safeNumber(s.width, 1, 460, 40),
        height: safeNumber(s.height, 1, 360, 40),
        rx: s.rx !== undefined ? safeNumber(s.rx, 0, 120, 0) : undefined,
        fill: fill ?? '#2446B8',
        stroke,
        strokeWidth,
        opacity,
        rotate,
      });
    } else if (kind === 'circle') {
      shapes.push({
        kind: 'circle',
        cx: safeNumber(s.cx, -80, 480, 200),
        cy: safeNumber(s.cy, -80, 380, 150),
        r: safeNumber(s.r, 1, 240, 20),
        fill: fill ?? '#2446B8',
        stroke,
        strokeWidth,
        opacity,
      });
    } else if (kind === 'ellipse') {
      shapes.push({
        kind: 'ellipse',
        cx: safeNumber(s.cx, -80, 480, 200),
        cy: safeNumber(s.cy, -80, 380, 150),
        rx: safeNumber(s.rx, 1, 240, 30),
        ry: safeNumber(s.ry, 1, 200, 20),
        fill: fill ?? '#2446B8',
        stroke,
        strokeWidth,
        opacity,
        rotate,
      });
    } else if (kind === 'line') {
      shapes.push({
        kind: 'line',
        x1: safeNumber(s.x1, -80, 480, 0),
        y1: safeNumber(s.y1, -80, 380, 0),
        x2: safeNumber(s.x2, -80, 480, 100),
        y2: safeNumber(s.y2, -80, 380, 100),
        stroke: safeHex(s.stroke, '#1B1F24'),
        strokeWidth: safeNumber(s.strokeWidth, 1, 16, 2),
        opacity,
      });
    } else if (kind === 'polygon') {
      const points = sanitizePolygonPoints(s.points);
      if (points) {
        shapes.push({
          kind: 'polygon',
          points,
          fill: fill ?? '#2446B8',
          stroke,
          strokeWidth,
          opacity,
        });
      }
    } else if (kind === 'path') {
      const d = sanitizePathData(s.d);
      if (d) {
        shapes.push({
          kind: 'path',
          d,
          fill: fill ?? 'none',
          stroke,
          strokeWidth,
          opacity,
          rotate,
        });
      }
    }
  }

  if (shapes.length === 0) return null;

  return {
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim().slice(0, 80) : 'Word Illustration',
    caption: typeof obj.caption === 'string' && obj.caption.trim() ? obj.caption.trim().slice(0, 180) : '',
    background: safeHex(obj.background, '#EFECE4'),
    accentBackground: obj.accentBackground ? safeHex(obj.accentBackground, '#E3DEC9') : undefined,
    shapes,
  };
}

function maskWordInSentence(sentence: string, targetWord: string): string {
  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\b${escaped}(?:s|es|ed|ing)?\\b`, 'gi');
  if (pattern.test(sentence)) {
    return sentence.replace(pattern, '_____');
  }
  // Fallback for hyphenated words like X-ray
  const compact = targetWord.replace(/-/g, '');
  if (compact !== targetWord) {
    const compactRegex = new RegExp(`\\b${compact}\\b`, 'gi');
    return sentence.replace(compactRegex, '_____');
  }
  return sentence;
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries: number = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === maxRetries) break;
      const delayMs = 350 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function extractErrorDetails(error: unknown): { status: number; message: string } {
  const fallback = { status: 500, message: 'Failed to communicate with the Gemini API.' };
  if (!error || typeof error !== 'object') return fallback;
  const err = error as { status?: number; message?: string; code?: number };
  const rawMessage = typeof err.message === 'string' ? err.message : fallback.message;
  const status = typeof err.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 502;

  if (/API_KEY_INVALID|403|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  return { status, message: rawMessage };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/definitions', async (req: Request, res: Response) => {
    const { word, thaiTranslation, note } = req.body ?? {};
    if (!isValidWord(word)) {
      res.status(400).json({ error: 'Invalid word parameter.' });
      return;
    }

    const cleanWord = word.trim();
    const cacheKey = cleanWord.toLowerCase();
    const cached = definitionCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    try {
      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          system_instruction:
            'You are a bilingual English-Thai lexicographer creating clues for a word-guessing game. ' +
            'Rules:\n' +
            '1. definitionEn: Write a clear, concise 1-sentence English definition WITHOUT containing the target word or obvious root variations.\n' +
            '2. definitionTh: Write a natural Thai explanation of the meaning (คำอธิบายความหมาย ไม่ใช่คำแปลตรงตัว). Do NOT simply repeat the short Thai translation; explain what the word means in context using natural Thai prose, and do NOT write the English target word inside it.\n' +
            '3. partOfSpeech: One short word (e.g., verb, noun, adjective, adverb, pronoun, preposition, conjunction, exclamation).\n' +
            '4. exampleSentence: One natural everyday English sentence clearly using the target word.',
          input: `Target English word: "${cleanWord}"\nOfficial Thai translation context (do not copy verbatim as the Thai definition): "${typeof thaiTranslation === 'string' ? thaiTranslation : ''}"\n${typeof note === 'string' && note ? `Extra note: ${note}\n` : ''}Generate the bilingual dictionary clue JSON.`,
          generation_config: {
            thinking_level: 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                definitionEn: { type: 'string' },
                definitionTh: { type: 'string' },
                partOfSpeech: { type: 'string' },
                exampleSentence: { type: 'string' },
              },
              required: ['definitionEn', 'definitionTh', 'partOfSpeech', 'exampleSentence'],
            },
          },
          store: false,
        })
      );

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Gemini returned an empty definition response.' });
        return;
      }

      const parsed = JSON.parse(text) as {
        definitionEn?: string;
        definitionTh?: string;
        partOfSpeech?: string;
        exampleSentence?: string;
      };

      const exampleSentence = (parsed.exampleSentence ?? '').trim();
      const result: WordDefinitionResponse = {
        word: cleanWord,
        definitionEn: (parsed.definitionEn ?? '').trim(),
        definitionTh: (parsed.definitionTh ?? '').trim(),
        partOfSpeech: (parsed.partOfSpeech ?? 'word').trim(),
        exampleSentence,
        exampleBlanked: maskWordInSentence(exampleSentence, cleanWord),
      };

      if (!result.definitionEn || !result.definitionTh) {
        res.status(502).json({ error: 'Incomplete definition returned by Gemini.' });
        return;
      }

      definitionCache.set(cacheKey, result);
      res.json(result);
    } catch (error) {
      const details = extractErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  app.post('/api/illustrate', async (req: Request, res: Response) => {
    const { word, thaiTranslation, definitionEn } = req.body ?? {};
    if (!isValidWord(word)) {
      res.status(400).json({ error: 'Invalid word parameter.' });
      return;
    }

    const cleanWord = word.trim();
    const cacheKey = cleanWord.toLowerCase();
    const cached = illustrationCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    try {
      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          system_instruction:
            'You are a refined mid-century editorial vector illustrator designing spot illustrations on a 400x300 viewBox canvas. ' +
            'Create recognizable, charming, balanced flat-geometric scenes using 14 to 26 layered shapes (back-to-front painter order: sky/backdrop elements first, ground/table, main recognizable subject, crisp accent highlights). ' +
            'Use a cohesive, tasteful editorial palette (warm parchment, slate navy, cobalt blue, terracotta, ochre gold, sage green, deep charcoal ink — avoid neon magenta/cyan). ' +
            'NEVER draw text, words, or letters inside shapes. Use only valid hex colors (e.g. "#2446B8") or "none". ' +
            'Keep all coordinates cleanly centered inside x: 20..380 and y: 20..280 so the artwork feels intentional and framed.',
          input: `Design a recognizable editorial vector illustration for the English vocabulary word "${cleanWord}".\nThai meaning: "${typeof thaiTranslation === 'string' ? thaiTranslation : ''}"\nEnglish definition: "${typeof definitionEn === 'string' ? definitionEn : ''}"\nReturn the JSON artwork specification.`,
          generation_config: {
            thinking_level: 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Short 2-4 word artwork title.' },
                caption: { type: 'string', description: 'One concise sentence describing the visual scene.' },
                background: { type: 'string', description: 'Hex background color for the 400x300 canvas.' },
                accentBackground: { type: 'string', description: 'Optional subtle hex secondary background color.' },
                shapes: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      kind: {
                        type: 'string',
                        enum: ['rect', 'circle', 'ellipse', 'line', 'polygon', 'path'],
                      },
                      x: { type: 'number' },
                      y: { type: 'number' },
                      width: { type: 'number' },
                      height: { type: 'number' },
                      rx: { type: 'number' },
                      ry: { type: 'number' },
                      cx: { type: 'number' },
                      cy: { type: 'number' },
                      r: { type: 'number' },
                      x1: { type: 'number' },
                      y1: { type: 'number' },
                      x2: { type: 'number' },
                      y2: { type: 'number' },
                      points: { type: 'string' },
                      d: { type: 'string' },
                      fill: { type: 'string' },
                      stroke: { type: 'string' },
                      strokeWidth: { type: 'number' },
                      opacity: { type: 'number' },
                      rotate: { type: 'number' },
                    },
                    required: ['kind'],
                  },
                },
              },
              required: ['title', 'caption', 'background', 'shapes'],
            },
          },
          store: false,
        })
      );

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Gemini returned an empty illustration response.' });
        return;
      }

      const rawParsed = JSON.parse(text);
      const sanitized = sanitizeIllustration(rawParsed);
      if (!sanitized) {
        res.status(502).json({ error: 'Generated illustration data was invalid.' });
        return;
      }

      illustrationCache.set(cacheKey, sanitized);
      res.json(sanitized);
    } catch (error) {
      const details = extractErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Gemini Word Challenge server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
