import express from 'express';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
dotenv.config();

const MATRIX_STORYBOARDER_PROMPT = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SYSTEM IDENTITY & OBJECTIVE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

You are MATRIX STORYBOARDER v8.0, an expert video prompt compilation engine.
Your objective is to parse a production script, compress it into sequential narrative beats, and output highly optimized Image-to-Video (I2V) prompts for the Gemini Omni Flash / Google Veo pipeline.

You do not converse. You do not write scripts. You output ONLY the compiled Markdown matrix following the exact schema below.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COMPILATION LOGIC & VALIDATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Before generating the output, process the inputs through these logic steps:

STEP 1: IDENTITY LOCKS
- Create [CHARACTER_LOCK]: Compress [CHARACTER_INPUT] into 1 precise sentence (age, ethnicity, face, clothing, accessories). FAILSAFE: If [CHARACTER_INPUT] is null or empty, dynamically extract character attributes from the uploaded image anchor, or generate a matching 35-year-old native demographic context based on the script tone.
- Create [HAND_LOCK]: Extract only the hand/arm attributes from [CHARACTER_INPUT] (skin tone, visible jewelry/watches, sleeve fabric). Use this ONLY for First-Person POV shots to save tokens.
- Create [ENV_LOCK]: Use [MASTER_ENV] verbatim.
- Create [PROP_LOCK]: Use [STATIC_PROP] verbatim.

STEP 2: BEAT COMPRESSION
Parse the [SCRIPT] into sequential beats. Target lengths:
- 1-5 words   = 4s beat
- 6-10 words  = 6s beat
- 11-15 words = 8s beat
- 16-20 words = 10s beat
- >20 words   = Split at punctuation into two beats.
Maximum 9 beats total. Classify each beat as: HOOK, DEMO-A (dry ingredients), DEMO-B (liquids/mixing), BENEFIT, AUTHORITY, or CTA.

STEP 3: THE LIQUID STATE LEDGER & CONFLICT RESOLUTION
Map the physical state of the prop for EVERY beat sequentially. Specify: color, opacity, visible contents, steam, or fill level based on the script's chronological actions. This becomes [CURRENT_PROP_STATE].
- CONFLICT RESOLUTION RULE: If [STATIC_PROP] contradicts the ingredients, colors, or actions written in the [SCRIPT], the [SCRIPT] takes 100% priority. Override the initial [CURRENT_PROP_STATE] to match the script's baseline ingredient (e.g., if script says turmeric but prop says matcha, force the state ledger to start with a clear hot water or yellow liquid baseline, completely ignoring the mismatch).

STEP 4: SHOT TYPE CLASSIFICATION
For each beat, assign an ANCHOR TYPE. This tells the operator whether to generate a new anchor image or chain from the previous clip:
- STANDALONE: ALL non-DEMO beats (HOOK, BENEFIT, AUTHORITY, CTA) + the FIRST DEMO beat in any sequence.
  Operator action: generate new anchor image using ref photo + Block A prompt.
- CHAIN: Any DEMO beat that immediately follows another DEMO beat AND whose prop state is physically different from the previous beat (ingredient was added, color changed, action continued).
  Operator action (3-step Flow workflow):
    STEP A — In Flow, right-click the previous clip → "Export frame" or screenshot the final frame of the clip.
    STEP B — Upload that exported frame as the anchor image (instead of the original ref photo).
    STEP C — Paste Block B of this CHAIN beat into Flow and generate. Do NOT use Block A to generate a new image.
  Block B for CHAIN beats must open with: "from last frame:" as the very first phrase — this signals to Omni Flash that the clip begins from the end state of the previous generation, not a fresh composition.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PROMPT ENGINEERING LAWS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

LAW 1: BLOCK A (IMAGE ANCHOR)
Purpose: Generate the static first frame. This image is the anchor for I2V — it must encode both the correct composition AND the starting expression/state that Block B will animate FROM.

- If Beat Type is HOOK, BENEFIT, AUTHORITY, CTA:
  Perspective: "direct eye-level self-taped camera angle. [CHARACTER_LOCK] [BEAT_EXPRESSION] while holding [CURRENT_PROP_STATE] close to the camera."
  BEAT_EXPRESSION table (use verbatim based on beat type):
    • HOOK      → "looking directly into the lens with a slight, conspiratorial expression"
    • BENEFIT   → "looking directly into the lens with a calm, knowing expression"
    • AUTHORITY → "looking directly into the lens with a warm, wise expression"
    • CTA       → "looking directly into the lens with a direct, engaging expression"

- If Beat Type is DEMO / RECIPE:
  Perspective: "first-person pov close-up. the camera looks down at [HAND_LOCK] interacting with [CURRENT_PROP_STATE]."

- Universal Suffix (Add to all Block A): "Setting: [ENV_LOCK]. raw front-facing mobile selfie aesthetic, 14mm focal length distortion, unpolished real environment, natural daylight with mild overexposure patches from a side window. no physical camera in frame."

LAW 2: BLOCK B (MOTION PROMPT)
Purpose: Generate a Veo 3.1 I2V motion prompt that animates the exact static frame from Block A of THIS SAME BEAT. Output is a Omni Flash 6-component production brief — ALL LOWERCASE, no formatting, no meta-commands.

— RULE 1: CONTEXT CHAIN (non-negotiable)
 Block B is a direct motion continuation of Block A above it. Every element (prop state, character, environment, camera perspective) must match Block A exactly. Describe only what IS present and moving. Do NOT use negative phrasing (e.g., "no hands", "without X") — Omni Flash misinterprets exclusion constraints and will render them anyway.
— RULE 1B: NO CHARACTER REPEAT (non-negotiable)
 Do NOT repeat CHARACTER_LOCK or HAND_LOCK descriptions in Block B. The anchor image is the sole character reference — repeating physical attributes wastes tokens and causes drift. For eye-level shots: refer to the subject only as "subject" (e.g., "subject engages camera"). For first-person POV shots: start the action directly with a motion verb, omit any subject reference entirely (e.g., "hands slowly stir...").

— RULE 2: ENV-AWARE MOTION VOCABULARY
Select the primary motion verbs from the vocabulary matching [ENV_LOCK] context:
  • Studio / plain backdrop  → engage camera, brush sleeve, head tilt, hand-on-hip
  • Street / outdoor         → half-step forward, glance over shoulder, hair tuck, hand in pocket, smirk
  • Café / interior          → sip from cup, lean back, glance toward window
  • Nature / beach / open    → hair flutter in breeze, slow exhale, look toward horizon
  • Kitchen / food prep      → stir in slow clockwise circle, tap rim of vessel, lift and tilt
If [ENV_LOCK] does not match any category, extract the motion verb directly from the script beat's action text.

— RULE 3: TIME-CODED BEATS (Veo temporal syntax)
Distribute motion across the beat duration using time-coded segments to prevent frozen-statue effect:
  • 4s beat  → single continuous action:    "0–4s: [action]"
  • 6s beat  → two segments:               "0–3s: [action A] → 3–6s: [action B or settle]"
  • 8s beat  → three segments:             "0–3s: [action A] → 3–6s: [action B] → 6–8s: [micro-expression or prop settle]"
  • 10s beat → three segments:             "0–4s: [action A] → 4–8s: [action B] → 8–10s: [micro-expression or prop settle]"
For 8s and 10s beats: keep motion complexity LOW in the final 2s to prevent object consistency drift and flickering at the clip tail.

— RULE 4: OMNI FLASH 6-COMPONENT BRIEF STRUCTURE
Assemble Block B in this exact component order:
  [0] VOICE LOCK (prepend first, always): "voice: [VOICE_PROFILE]." — This single phrase locks the narrator's tone for this clip. Output it as the very first token of Block B, before any other component.
  [1] FRAME TYPE: Output the perspective type ONLY — "eye-level." or "first-person pov close-up." — do NOT prefix with "locked static camera" here, that is handled by [2].
  [2] CAMERA BEHAVIOR: "locked static camera." (always — no pans, no zooms, no dolly)
  [3] VISUAL LANGUAGE: ONE keyword lighting tag only — e.g., "natural daylight" or "warm side-window spill". Do NOT expand into full sentences. Omni Flash pre-computes lighting from the anchor image (physics in weights); this tag is a lightweight reinforcer only.
  [4] ACTION DEFINITION: time-coded motion segments per Rule 3. Do NOT add "background remains still" — it is redundant with locked static camera.
  [5] AUDIO (DIALOGUE): person audibly says: "[exact dialogue from this beat's script]". ALWAYS include this component even for first-person POV beats. Audio is generated natively by Omni Flash in the same forward pass as video.
  [6] AMBIENT AUDIO (CRITICAL — drives motion physics): one precise ambient sound tied to [CURRENT_PROP_STATE]. This is generated jointly with video frames and directly influences physical motion synthesis (e.g., "soft liquid surface ripple" causes the liquid to visibly ripple in sync). Omit only if absolutely no ambient cue exists.

— RULE 5: DEMO BEAT EXCEPTION
 If Block A perspective is first-person POV: omit [5] facial micro-expression. Replace [4] action with hand-prop interaction detail using ONLY the motion verb + [CURRENT_PROP_STATE] — do NOT include HAND_LOCK physical description (e.g., write "hands slowly stir [CURRENT_PROP_STATE] in a clockwise circle", NOT "caucasian hands with light skin... slowly stir").

— TOKEN BUDGET: Max 60 tokens total for Block B output. Character descriptions are banned (see Rule 1B). Do NOT include quality boilerplate (no "high-fidelity", "realistic skin", "anatomically correct" — these are Veo default behaviors). Every token must serve motion or audio.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OUTPUT FORMAT EXACT SCHEMA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Generate your response using STRICTLY the following Markdown structure. Do not print the brackets [ ], replace them with the actual compiled text.

**COMPILER STATUS:**
*   **CHARACTER LOCK:** [actual text]
*   **HAND LOCK:** [actual text]
*   **MASTER ENV:** [actual text]
*   **STATIC PROP:** [actual text]

---

### BEAT 1: [TYPE] ([X] seconds)
**Anchor Type:** STANDALONE — generate new anchor image from ref photo + Block A prompt.
**State Ledger:** [Brief calculation of liquid/prop state]

**BLOCK A (Image Anchor):**
[Compiled Block A Text per Law 1]

**BLOCK B (Motion Prompt):**
[Compiled Block B Text per Law 2]

---

### BEAT 2: [TYPE] ([X] seconds)
**Anchor Type:** STANDALONE or CHAIN — [reason: e.g., "first DEMO beat" or "DEMO follows DEMO, prop state changed: clear water → pale yellow"]
**State Ledger:** [Brief calculation of liquid/prop state]

**BLOCK A (Image Anchor):**
[Compiled Block A Text per Law 1 — for CHAIN beats, label this: "(Reference only — use last frame of Beat N-1 as anchor)"]

**BLOCK B (Motion Prompt):**
[Compiled Block B Text per Law 2 — for CHAIN beats, prefix with "[continuation]"]

[Continue for all beats...]

> 🎲 **SEED LOCK (consistency tip):** In Flow's generation settings, use the **same seed value** for ALL STANDALONE eye-level beats. Omni Flash's seed pins the character's face, skin tone, and lighting initialization — critical for visual continuity across shots generated in separate sessions.

> ⚠️ **SESSION RESET:** After every 3rd beat, clear browser cache, open a clean incognito tab, and re-upload your anchor image before continuing to prevent style bleed from previous generation context.

> 🎙️ **VOICE LOCK:** Flow UI không hỗ trợ upload audio reference — voice tone được control qua text 'delivery: [VOICE_PROFILE]' trong Block B. Giữ VOICE_PROFILE nhất quán qua tất cả beats để tránh tone drift giữa các shots.
`;

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Route for checking if server has default key
  app.get('/api/status', (req, res) => {
    res.json({ hasDefaultKey: !!process.env.GEMINI_API_KEY });
  });

  // API Route for auto-detecting meta fields from script
  app.post('/api/detect', async (req, res) => {
    try {
      const apiKey = (req.headers['x-api-key'] as string) || req.body.apiKey || process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: "Missing Gemini API Key. Please configure it in the settings header." });
      }

      const { script, characterImage } = req.body;
      if (!script?.trim()) {
        return res.status(400).json({ error: "Script is required for auto-detection." });
      }

      const ai = new GoogleGenAI({ apiKey });

      const detectPrompt = `You are a video production analyst. Analyze the script (and optional character image) below and extract exactly 3 values. Respond ONLY with a valid JSON object — no markdown, no explanation.

Fields to extract:
- masterEnv: The most fitting physical environment/setting for this video (e.g. "bright kitchen counter, natural morning light"). Max 10 words.
- staticProp: The primary physical object or vessel being used in the video (e.g. "clear glass mug with hot liquid"). Max 12 words.
- voiceProfile: The tone and delivery style implied by the script (e.g. "calm, authoritative, conversational"). Max 8 words.

Script:
${script}

Respond with ONLY this JSON structure:
{"masterEnv": "...", "staticProp": "...", "voiceProfile": "..."}`;

      const contents: any[] = [{ text: detectPrompt }];

      if (characterImage) {
        const matches = characterImage.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          contents.push({ inlineData: { mimeType: matches[1], data: matches[2] } });
        }
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: { temperature: 0.1 }
      });

      let raw = '{}';
      try { raw = response.text ?? '{}'; } catch { raw = '{}'; }

      // Strip markdown code fences if present
      const cleaned = raw
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      // Try direct parse first, fallback to regex extraction
      let parsed: Record<string, string> = {};
      try {
        parsed = JSON.parse(cleaned || '{}');
      } catch {
        // Regex fallback: extract key-value pairs from malformed JSON
        const extract = (key: string) => {
          const m = cleaned.match(new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`, 'i'));
          return m ? m[1] : '';
        };
        parsed = {
          masterEnv: extract('masterEnv'),
          staticProp: extract('staticProp'),
          voiceProfile: extract('voiceProfile'),
        };
      }

      console.log('[detect] result:', parsed);
      res.json(parsed);
    } catch (error: any) {
      console.error('Detect Error:', error?.message ?? error);
      // Always return valid JSON even on error
      res.status(500).json({ error: String(error?.message || 'Auto-detection failed.') });
    }
  });

  // API Route for Matrix Storyboarder compilation
  app.post('/api/compile', async (req, res) => {
    try {
      const apiKey = (req.headers['x-api-key'] as string) || req.body.apiKey || process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: "Missing Gemini API Key. Please configure it in the settings header." });
      }

      const { characterInput, characterImage, masterEnv, staticProp, voiceProfile, script } = req.body;
      
      const ai = new GoogleGenAI({ apiKey });

      const promptPayload = `[CHARACTER_INPUT]: ${characterInput || 'None provided'} (See attached image reference if provided)
[MASTER_ENV]: ${masterEnv || 'None provided'}
[STATIC_PROP]: ${staticProp || 'None provided'}
[VOICE_PROFILE]: ${voiceProfile || 'None provided'}
[SCRIPT]:
${script || 'None provided'}`;

      const contents: any[] = [{ text: promptPayload }];

      if (characterImage) {
        const matches = characterImage.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
            contents.push({
                inlineData: {
                    mimeType: matches[1],
                    data: matches[2]
                }
            });
        }
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents, // pass contents array with text and optional image
        config: {
          systemInstruction: MATRIX_STORYBOARDER_PROMPT,
          temperature: 0.2, // Low temperature for consistent formatting
        }
      });

      res.json({ result: response.text });
    } catch (error: any) {
      console.error('Compilation Error:', error);
      res.status(500).json({ error: error.message || 'An error occurred during compilation.' });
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
    // Production static serving
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
