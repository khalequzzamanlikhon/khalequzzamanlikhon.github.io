// ============================================
// Khalequzzaman Likhon — Portfolio JavaScript
// ============================================

// ----- Analytics -----
// Runs before GoatCounter's async count.js, so "/" and "/index.html" count as one page.
window.goatcounter = { path: p => p.replace(/\/index\.html(?=$|[?#])/, '/') };

// ----- Theme -----
// The initial theme is set by an inline script in <head> to avoid a flash.
function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('theme', theme); } catch (e) {}
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#000000' : '#f5f3ee');
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  });
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  setTheme(current === 'dark' ? 'light' : 'dark');
}

// ----- Mobile menu -----
function toggleMenu() {
  const menu = document.getElementById('mobileMenu');
  const btn = document.querySelector('.menu-btn');
  if (!menu) return;
  menu.hidden = !menu.hidden;
  if (btn) btn.setAttribute('aria-expanded', String(!menu.hidden));
}

// ----- List filters (projects, publications, writing, news) -----
// Topic chips: <div data-filter-for="listId"> containing <button class="chip" data-filter="x">
// Dropdowns:   <select data-filter-list="listId">
// Search:      <input data-search-for="listId">, plus an optional <p data-empty-for="listId">
// Items carry data-type="a b c" (or are .pub entries). Groups (.project-group,
// [data-search-group]) hide when none of their items are showing.
const ITEM_SEL = '[data-type], .pub';

function applyListFilter(list) {
  const f = list.dataset.filter || 'all';
  const query = list.dataset.query || '';
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const items = [...list.querySelectorAll(ITEM_SEL)].filter(el => !el.querySelector(ITEM_SEL));
  let shown = 0;
  items.forEach(item => {
    const types = (item.dataset.type || '').split(' ');
    const text = item.textContent.toLowerCase();
    item.hidden = !((f === 'all' || types.includes(f)) && terms.every(t => text.includes(t)));
    if (!item.hidden) shown++;
  });
  list.querySelectorAll('.project-group, [data-search-group]').forEach(group => {
    group.hidden = !items.some(item => !item.hidden && group.contains(item));
  });
  const empty = document.querySelector(`[data-empty-for="${list.id}"]`);
  if (empty) {
    empty.hidden = shown > 0 || !terms.length;
    const term = empty.querySelector('.search-term');
    if (term) term.textContent = query;
  }
}

function initFilters() {
  document.querySelectorAll('[data-filter-for]').forEach(bar => {
    const list = document.getElementById(bar.dataset.filterFor);
    if (!list) return;
    bar.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      bar.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
      chip.setAttribute('aria-pressed', 'true');
      list.dataset.filter = chip.dataset.filter;
      applyListFilter(list);
    });
  });

  document.querySelectorAll('select[data-filter-list]').forEach(select => {
    const list = document.getElementById(select.dataset.filterList);
    if (!list) return;
    select.addEventListener('change', () => {
      list.dataset.filter = select.value;
      applyListFilter(list);
    });
  });

  document.querySelectorAll('input[data-search-for]').forEach(input => {
    const list = document.getElementById(input.dataset.searchFor);
    if (!list) return;
    const update = () => {
      list.dataset.query = input.value.trim();
      applyListFilter(list);
    };
    input.addEventListener('input', update);
    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') { input.value = ''; update(); }
    });
    const clear = document.querySelector(`[data-empty-for="${list.id}"] .search-clear`);
    if (clear) clear.addEventListener('click', () => { input.value = ''; update(); input.focus(); });
    if (input.value) update(); // the browser may restore a typed query on back/forward
  });
}

// ----- Scroll reveal -----
function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.08 });
  els.forEach(el => io.observe(el));
}

// =====================================================================
// Chat assistant — answers in my own voice.
// Runs entirely in the browser: intent scoring with typo tolerance,
// entity recognition (projects & papers), follow-ups ("link?", "tell me
// more", "what did you use?"), yes/no replies, and session memory.
// =====================================================================

const EMAIL = 'khalequzzamanlikhon@gmail.com';
const LINKS = {
  github: 'https://github.com/khalequzzamanlikhon',
  linkedin: 'https://linkedin.com/in/khalequzzaman-likhon',
  orcid: 'https://orcid.org/0009-0002-7048-0727'
};
const gh = repo => `${LINKS.github}/${repo}`;

// ---- Knowledge: projects & papers ----
const entities = [
  {
    id: 'sentinel', kind: 'project', name: 'Sentinel',
    aliases: ['sentinel', 'video anomaly', 'anomaly detection', 'video-anomaly', 'loitering', 'abandoned object'],
    summary: `Sentinel is my tracking-based video anomaly detector. YOLOv8 + BoT-SORT handle detection and tracking, and that feeds a rule engine for falls, loitering, abandoned objects, crowd density, and wrong-way motion.`,
    detail: `Alerts are deduplicated and stored in SQLite, with Prometheus metrics and a Streamlit dashboard. On an RTX A5000 the full pipeline runs at 19.7 FPS, and a soak test ran 3,268 steps with zero exceptions.`,
    tech: ['YOLOv8', 'BoT-SORT tracking', 'OpenCV', 'Prometheus', 'Streamlit'],
    link: gh('sentinel-video-anomaly-detection')
  },
  {
    id: 'overcooked', kind: 'project', name: 'Overcooked AAR',
    aliases: ['overcooked', 'overcooked aar', 'overcooked_aar', 'aar', 'after-action', 'after action', 'telemetry', 'gameplay'],
    summary: `Overcooked AAR asks whether a Video LLM can review a human team's play as well from the gameplay video as from the game's event log. I had Qwen2.5-VL and Qwen3-VL write after-action reviews of real two-player Overcooked games both ways, then checked every timestamped claim against the log. On 15 episodes, claims from the log were 67–93% precise against 22–43% from video.`,
    detail: `The video timestamps were no better than random: moving each video claim to a random moment in the same minute scores about the same. A 1,646-item perception probe over 76 episodes shows why. The models read the clock and the score perfectly, but Qwen2.5-VL can't tell what a chef is holding (24–26% against 25% by chance). I'm running the other 61 episodes and a blind human rating next.`,
    tech: ['Qwen2.5-VL and Qwen3-VL', 'the overcooked-ai StateVisualizer', 'claim-level verification against the event log', 'random-time and player-swap controls', 'a 1,646-item perception probe'],
    link: gh('overcooked_AAR')
  },
  {
    id: 'docuvision', kind: 'project', name: 'DocuVision',
    aliases: ['docuvision', 'docu vision', 'docu-vision', 'layoutlm', 'layoutlmv3', 'funsd', 'document understanding', 'document ai', 'key-value', 'key value', 'ocr', 'invoice'],
    summary: `DocuVision turns scans, PDFs and phone photos of business documents into structured JSON. I fine-tuned LayoutLMv3-large on FUNSD and built a learned question→answer linker, which raised key–value pair F1 on FUNSD from 0.23 to 0.74 with ground-truth words, and from about 0.15–0.17 to 0.43–0.46 end to end on raw scans with OCR. The model is on Hugging Face.`,
    detail: `The ablations were the most useful part. With perfect entity tags, the old rule-based linker still capped at 0.72 F1, so linking, not tagging, was the bottleneck. Grouping words in reading order was silently costing 25 F1 points on two-column forms.`,
    tech: ['LayoutLMv3', 'a DocLayNet DETR', 'Table Transformer', 'a gradient-boosted linker', 'FastAPI'],
    link: gh('docuvision')
  },
  {
    id: 'speechtranslator', kind: 'project', name: 'Speech Translator',
    aliases: ['speech translator', 'speech_translator', 'speech-translator', 'speech-to-speech', 'speech to speech', 'translator', 'translation', 'fleurs', 'nllb', 'chatterbox'],
    summary: `My speech-to-speech translator lets you speak English and be heard in Spanish, German or Japanese, in your own cloned voice. I chose every component by evaluating it on 300 FLEURS sentences.`,
    detail: `Two results surprised me. A 100 MB CPU translation model beat NLLB-200 3.3B on German and Japanese, so the system routes per language. And named-entity masking, which sounded like obvious engineering, cost 3–6 BLEU and leaked placeholders into the speech, so I turned it off. I also traced NLLB-3.3B scoring 6 BLEU to a library update that silently dropped the language token; fixed, it scores 28.2.`,
    tech: ['faster-whisper', 'NLLB-200 and Argos Translate', 'Chatterbox voice cloning', 'Silero VAD', 'Gradio'],
    link: gh('speech_translator')
  },
  {
    id: 'jarvis', kind: 'project', name: 'Jarvis',
    aliases: ['jarvis', 'voice assistant', 'local assistant', 'wake word', 'tool calling', 'tool use', 'ollama'],
    summary: `Jarvis is a voice assistant that runs entirely on my own hardware: wake word, Whisper, a tool-calling Qwen2.5-7B, memory and Piper TTS. It answers with 1.5 s median latency to first audio.`,
    detail: `I wrote a 40-case tool-calling benchmark and, only after tuning the prompt on it, a 20-case held-out set. Held-out accuracy rose from 65% to 90%. Qwen tended to announce actions it never took, while Llama over-called tools, and across all runs the sandbox blocked every unsafe command.`,
    tech: ['openWakeWord', 'faster-whisper', 'Qwen2.5-7B via Ollama', 'Piper TTS', 'SQLite memory'],
    link: gh('jarvis_voice_assistant')
  },
  {
    id: 'depthcraft', kind: 'project', name: 'DepthCraft',
    aliases: ['depthcraft', 'depth craft', 'depth_craft', 'depth', '3d', 'point cloud', 'measure'],
    summary: `DepthCraft turns a single image into measurable 3D. Depth Anything V2 estimates metric depth, which is lifted into a cleaned point cloud so you can measure real distances.`,
    detail: `Every measurement comes with an uncertainty estimate (like 18.63 ± 0.29 m), because a distance without error bars isn't very trustworthy. It has a FastAPI backend and a React/Three.js viewer, and runs at about 330 ms per image.`,
    tech: ['Depth Anything V2', 'Open3D', 'FastAPI', 'React/Three.js'],
    link: gh('depthcraft-monocular-3d')
  },
  {
    id: 'docuroute', kind: 'project', name: 'DocuRoute',
    aliases: ['docuroute', 'docu route', 'financial', '10-k', '10k', 'sec filing', 'text-to-sql', 'text to sql'],
    summary: `DocuRoute is agentic retrieval for financial documents. An LLM router, grounded in the table schemas extracted from SEC 10-K filings, sends each question to either hybrid sparse–dense retrieval or sandboxed text-to-SQL, and answers carry citations.`,
    detail: `I implemented the evaluation metrics myself (context precision and recall, faithfulness, relevancy) and used them to choose the retrieval setup. The surprise was that a general-domain cross-encoder reranker lowered faithfulness from 0.93 to 0.77, so reranking seems sensitive to domain shift.`,
    tech: ['an LLM query router', 'hybrid sparse–dense retrieval', 'sandboxed text-to-SQL', 'a custom evaluation harness'],
    link: gh('DocuRoute')
  },
  {
    id: 'research2code', kind: 'project', name: 'Research→Code',
    aliases: ['research2code', 'research to code', 'research→code', 'research-to-code', 'researchcode', 'multi-agent', 'multi agent', 'program synthesis', 'coding agent'],
    summary: `Research→Code is a multi-agent program synthesis system: researcher, coder, and reviewer agents built with LangGraph, with tools served over MCP.`,
    detail: `The reviewer runs the generated code in a sandbox, plain Python routing caps the number of retries, and nothing is written to disk until a person approves it.`,
    tech: ['LangGraph', 'MCP (Model Context Protocol)', 'sandboxed code execution', 'human-in-the-loop approval'],
    link: gh('research2code')
  },
  {
    id: 'sentinelrag', kind: 'project', name: 'SentinelRAG',
    aliases: ['sentinelrag', 'sentinel rag', 'sentinel-rag', 'self-correcting rag', 'self correcting rag', 'hallucination audit'],
    summary: `SentinelRAG is a self-correcting agentic RAG pipeline built with LangGraph. It grades its own retrievals, rewrites queries that fail, and audits answers for hallucinations before citing sources.`,
    detail: `Input guardrails catch prompt injection first. Retrieval is hybrid (Qdrant dense + BM25), a web-search fallback kicks in when local documents aren't enough, and a BGE cross-encoder reranks what survives grading.`,
    tech: ['LangGraph', 'Qdrant + BM25 hybrid search', 'a BGE cross-encoder reranker', 'Llama 3.3 on Groq'],
    link: gh('SentinelRAG')
  },
  {
    id: 'voicedub', kind: 'project', name: 'voice-dub',
    aliases: ['voice-dub', 'voice dub', 'voicedub', 'voice_dub', 'dubbing', 'dub', 'voice cloning', 'voice clone'],
    summary: `voice-dub dubs a video into another language in the original speaker's cloned voice, time-aligned to the video.`,
    detail: `The pipeline runs speaker diarization with pyannote, transcribes with Whisper, translates with NLLB, and clones each voice with XTTS-v2.`,
    tech: ['pyannote', 'Whisper', 'NLLB', 'XTTS-v2'],
    link: gh('voice-dub-ai-dubbing')
  },
  {
    id: 'phoneagent', kind: 'project', name: 'Phone Support Agent',
    aliases: ['phone support', 'phone agent', 'phone-support-agent', 'phone-support-voice-agent', 'support agent', 'appointment', 'voice agent', 'phone call'],
    summary: `Phone Support Agent is a real-time voice AI for a fictional dental clinic that books, reschedules, and cancels appointments.`,
    detail: `Twilio streams call audio to Deepgram speech-to-text, an LLM drives a state-machine dialogue through tool calls, and ElevenLabs speaks back. Appointments are only confirmed after the backend succeeds, callers can interrupt (barge-in), and hard cases escalate to a human. I verified it offline with scripted calls (6 of 6 automated personas with a stub LLM; 2 of 4 scenarios with a local Llama 3.1 8B). I haven't tested it on live phone calls yet.`,
    tech: ['Twilio', 'Deepgram streaming STT', 'LLM tool calling', 'ElevenLabs TTS', 'FastAPI'],
    link: gh('phone-support-voice-agent')
  },
  {
    id: 'pneumonia', kind: 'project', name: 'Pneumonia detection',
    aliases: ['pneumonia', 'chest x-ray', 'chest xray', 'x-ray', 'xray', 'cxr', 'medical imaging'],
    summary: `An early vision project: pneumonia detection from chest X-rays with an attention ensemble of DenseNet121 and EfficientNetB0. My best model reached 92% F1 and 97% AUC on the test set, and I used LIME to check which lung regions drove each prediction.`,
    tech: ['DenseNet121', 'EfficientNetB0', 'multi-head self-attention and channel attention', 'LIME'],
    link: gh('Pneumonia-Detection-CXR')
  },
  {
    id: 'camvid', kind: 'project', name: 'CamVid segmentation',
    aliases: ['camvid', 'segmentation', 'u-net', 'unet', 'deeplab'],
    summary: `On CamVid, I compared FCN, attention U-Net, and DeepLabV3+ for semantic segmentation, all on a ResNet-50 backbone. The attention U-Net did best, at 45.72% mIoU.`,
    tech: ['FCN', 'attention U-Net', 'DeepLabV3+', 'a combined Dice–Jaccard loss'],
    link: gh('Semantic-Segmentation-CamVid')
  },
  {
    id: 'voc', kind: 'project', name: 'PASCAL VOC detection',
    aliases: ['pascal', 'voc', 'faster r-cnn', 'faster rcnn', 'object detection'],
    summary: `Object detection on PASCAL VOC 2012 with Faster R-CNN, one of my earlier vision projects.`,
    tech: ['Faster R-CNN']
  },
  {
    id: 'fingerprint', kind: 'paper', name: 'the fingerprint paper',
    aliases: ['fingerprint', 'socofing', 'blur', 'generator', 'obliteration', 'alteration', 'image and vision computing', 'ivc'],
    summary: `That's "Blur Sensitivity and Generator Dependence of Fingerprint Alteration Detectors Trained on SOCOFing," written with M. M. Sarker and M. A. H. Hridoy. Detectors reach 0.996–0.998 macro-F1 on SOCOFing, but they react to the smoothness left by the SOCOFing tool, not to ridge damage.`,
    detail: `A one-pixel blur makes eight of nine image models call 93–97% of genuine prints altered, and the same alterations from an independent generator are mostly missed. Blur-augmented training fixes the false alarms but not the generator gap. I'd also done fingerprint forgery detection on SOCOFing as an earlier vision project.`,
    status: `It was submitted to Image and Vision Computing (Elsevier) in 2026 and is currently under review.`,
    tech: ['blur and perturbation tests', 'a second alteration generator', 'the synthetic SOCOFing benchmark']
  },
  {
    id: 'uhpc', kind: 'paper', name: 'the UHPC paper',
    aliases: ['uhpc', 'concrete', 'feature-tokenizer', 'feature tokenizer', 'ft-transformer', 'applied ai letters', 'multi-task', 'multitask'],
    summary: `That's "Joint Prediction of Ultra-High-Performance Concrete Properties Using a Feature-Tokenizer Transformer with Masked Multi-Task Learning." R. Tanvir and I are equal-contribution authors. It predicts several concrete properties jointly, and masked multi-task learning lets it train on samples that are only partially labeled.`,
    status: `It was submitted to Applied AI Letters (Wiley) in 2026 and is currently under review.`,
    tech: ['a Feature-Tokenizer Transformer', 'masked multi-task learning']
  },
  {
    id: 'geometry', kind: 'paper', name: 'the earthquake damage paper',
    aliases: ['earthquake', 'damage', 'peer hub', 'phi-net', 'data audit', 'duplicate', 'jcce', 'asce'],
    summary: `That's "Data Audit and Revised Baselines for Structural Damage-Type Classification on PEER Hub ImageNet," written with R. Tanvir and M. M. Sarker. The audit found 91 near-duplicate training pairs, 30 with conflicting labels, and 23 test images with a near-copy in the training set.`,
    detail: `Under duplicate-aware cross-validation with no tuning on the test set, an ensemble of current image models reaches 77.4% test accuracy, against 72.4% for the best published result on the official split.`,
    status: `The manuscript is complete (2026) and will be submitted to the Journal of Computing in Civil Engineering (ASCE).`,
    tech: ['perceptual-hash duplicate search', 'duplicate-aware cross-validation', 'model ensembling']
  },
  {
    id: 'rlreward', kind: 'paper', name: 'the video-language RL paper',
    aliases: ['watching more', 'saying less', 'counterfactual', 'reward', 'reinforcement learning', 'video-language rl', 'charades', 'arxiv'],
    summary: `That's "Watching More or Saying Less? Auditing a Counterfactual Reward for Video-Language RL," written with M. M. Sarker and M. A. H. Hridoy. A video-language model trained with RL can raise its reward without using the video, so we tested a reward that subtracts what the same claims would score at random times, on another clip, or with the players swapped.`,
    detail: `I trained Qwen2.5-VL-3B on synthetic Overcooked games and tested it on human games over five seeds. At first the reward seemed to work: the swapped-player score fell by 0.038. But the model also wrote about one claim fewer per clip, and once both models were cut to the same number of claims, 47–72% of the fall disappeared. On Charades-STA the analogous reward showed no benefit over plain IoU. The lesson: match the amount of output before reading a lower shortcut score as better grounding.`,
    status: `It's on arXiv as arXiv:2612.19131 (2026).`,
    link: 'https://arxiv.org/abs/2612.19131',
    tech: ['Qwen2.5-VL-3B', 'reinforcement learning with verifiable rewards', 'counterfactual rescoring', 'length-matched evaluation']
  },
  {
    id: 'trace', kind: 'paper', name: 'TRACE',
    aliases: ['trace', 'open-vocabulary', 'open vocabulary', 'ovss', 'driving video', 'kitti', 'sam 2', 'sam2', 'tmlr', 'flicker'],
    summary: `TRACE is from "Static Training-Free Open-Vocabulary Segmenters on Driving Video: Flicker, Hallucination, and a Space-Time Remedy," written with M. M. Sarker. Run frame by frame on video, training-free open-vocabulary segmenters flicker and hallucinate rare classes, such as wall on buildings or truck on cars.`,
    detail: `TRACE is a training-free wrapper: it pools evidence inside SAM 2 space-time tracks, classifies each track from CLIP embeddings after removing a video-level class bias, and falls back to flow-aligned smoothing elsewhere. It improves mIoU over per-frame inference by 6.8, 12.3 and 7.4 points on KITTI-STEP val, CamVid val and CamVid test, and the gain holds for four different per-frame models. It is also more accurate than DEVA, which propagates the same per-frame predictions with a learned video network.`,
    status: `The manuscript is complete (2026) and will be submitted to Transactions on Machine Learning Research (TMLR).`,
    tech: ['SAM 2 space-time tracks', 'CLIP', 'flow-aligned smoothing', 'training-free open-vocabulary segmenters']
  },
  {
    id: 'thesis', kind: 'paper', name: 'my thesis',
    aliases: ['thesis', 'arrhythmia', 'ecg'],
    summary: `My B.Sc. thesis at AUST was "Design of an Arrhythmia Classification Algorithm Using 2-D Convolutional Neural Networks," written with M. H. Abir, I. Nessa and N. Sakib as equal-contribution authors and supervised by Prof. Dr. Mohammad Shafiul Alam.`,
    status: `It was my undergraduate thesis, completed in 2021.`,
    tech: ['2-D convolutional neural networks']
  }
];

// ---- Knowledge: general topics ----
const topics = [
  { id: 'hello', social: "Hi!",
    keys: ['hi', 'hello', 'hey', 'hiya', 'salam', 'assalamu alaikum', 'good morning', 'good afternoon', 'good evening', 'greetings'],
    reply: [`Hey! 👋 What would you like to know: my research, projects, or something else?`,
            `Hi there! Ask me anything about my work. Research, projects, and papers are good places to start.`],
    next: ['What do you research?', 'Show me your projects', 'Tell me about your papers'] },

  { id: 'howareyou', social: "I'm doing well, thanks!",
    keys: ['how are you', 'how r u', 'how is it going', "how's it going", 'whats up', "what's up", 'how do you do'],
    reply: `I'm doing well, thanks for asking! Busy with papers and projects, as usual. What can I tell you about?`,
    next: ['What are you working on?', 'Show me your projects'] },

  { id: 'bot',
    keys: ['are you a bot', 'are you real', 'are you human', 'are you ai', 'is this ai', 'chatgpt', 'real person', 'automated', 'who made this', 'is this really you', 'am i talking to'],
    reply: `Fair question! This is a small automated assistant that answers with replies I wrote myself. It runs entirely in your browser, so it can't look things up or remember you after you leave. For a real conversation, email me at ${EMAIL} and I'll reply personally.`,
    next: ['How can I contact you?', 'What do you research?'] },

  { id: 'help',
    keys: ['help', 'what can you', 'what can i ask', 'what should i ask', 'options', 'menu'],
    reply: `You can ask me about my research interests, any of my projects (Overcooked AAR, DocuVision, Jarvis…), my papers, my work at Accelx, my skills, my education, my PhD plans, job opportunities, or how to get in touch. Follow-ups work too, like "what did you use to build it?" or "link?"`,
    next: ['What do you research?', 'Show me your projects', 'Tell me about your papers', 'Are you open to opportunities?'] },

  { id: 'who',
    keys: ['who are you', 'about yourself', 'introduce yourself', 'your background', 'who is likhon', 'tell me about you', 'who is khalequzzaman', 'about likhon'],
    reply: `I'm Khalequzzaman Likhon, a machine learning engineer in Dhaka, Bangladesh. I work on computer vision, multimodal models and large language models, and I care a lot about whether models still work outside the benchmark. I'm open to research collaborations in these areas.`,
    more: `Before Accelx, I did my B.Sc. in Computer Science and Engineering at AUST (2016–2021), with a thesis on arrhythmia classification using 2-D CNNs. These days I split my time between building systems and writing papers that test what models have really learned.`,
    next: ['Tell me more', 'What do you research?', 'Are you open to opportunities?'] },

  { id: 'research',
    keys: ['research', 'interest', 'interests', 'focus', 'area', 'areas', 'working on', 'field', 'topics'],
    reply: `Computer vision and video understanding, vision-language and multimodal models, and large language models with grounded generation. The thread through all of it is reliability: whether a model still behaves once it leaves the benchmark, and whether a person can check what it says.`,
    more: `Concretely, I've compared pose-based and appearance-based models for violence recognition, built LLM pipelines where every citation is checked, and written negative-result studies that test models for shortcuts.`,
    next: ['Tell me more', 'Tell me about your papers', 'Are you open to collaboration?'] },

  { id: 'collab',
    keys: ['collaborat', 'work together', 'work with you', 'open to', 'opportunit', 'available'],
    reply: `Yes! I'm open to research collaborations, especially in computer vision, video understanding, and reliable LLM systems. I'm also applying to Computer Science PhD programs for Fall 2027, and I'm open to ML/AI engineering roles. Email me at ${EMAIL} with a short note and I'll get back to you.`,
    next: ['Are you applying for a PhD?', 'Are you open to job offers?', 'Can I see your CV?'] },

  { id: 'phd',
    keys: ['phd', 'ph.d', 'phd position', 'phd student', 'phd program', 'phd programs', 'doctoral', 'doctorate', 'grad school', 'graduate school', 'graduate program', 'graduate student', 'masters', 'fall 2027', 'prospective student', 'supervisor', 'advisor', 'professor', 'faculty', 'join your lab', 'join my lab', 'your lab', 'admission'],
    reply: `Yes. I'm applying to Computer Science PhD programs for Fall 2027. I'd like to work on computer vision, video understanding, and vision-language models, especially on whether models stay reliable outside their benchmarks. If you're a faculty member with a related project, I'd love to hear from you at ${EMAIL}. My CV is here: khalequzzamanlikhon_cv.pdf`,
    more: `My work keeps turning into research questions. At Accelx, pose-based violence models took their "contact" cues from keypoints missing for both people. In Overcooked AAR, Video LLMs read the clock and score perfectly but couldn't tell what a chef was holding. I want to study failures like these properly, not just patch them.`,
    next: ['Tell me more', 'What do you research?', 'Tell me about your papers', 'Can I see your CV?'] },

  { id: 'jobs',
    keys: ['hire', 'hiring', 'hire you', 'recruit', 'recruiter', 'recruiting', 'job offer', 'job offers', 'job opening', 'job opportunit', 'new job', 'new role', 'looking for a job', 'looking for work', 'open to work', 'full-time', 'full time', 'part-time', 'freelance', 'position', 'vacancy', 'ml engineer', 'ai engineer', 'we are hiring', 'engineering role'],
    reply: `I'm a Machine Learning Engineer at Accelx Inc., and I'm open to hearing about ML/AI engineering roles, especially in computer vision, video understanding, or LLM systems (RAG, agents, evaluation). The best way to reach me is ${EMAIL}, and my CV is here: khalequzzamanlikhon_cv.pdf`,
    more: `What I bring: models taken from fine-tuning to real-time deployment (a violence recognizer on live multi-camera video), LLM pipelines that cite and check their sources, and a habit of finding out why a model fails before trying to fix it. My usual stack is PyTorch, Hugging Face, LangChain and LangGraph, FastAPI, and Docker.`,
    next: ['Tell me more', 'What tools do you use?', 'Tell me about Accelx', 'Can I see your CV?'] },

  { id: 'strengths',
    keys: ['strength', 'strengths', 'strongest', 'best project', 'best work', 'proudest', 'proud of', 'favorite project', 'favourite project', 'why should', 'why hire', 'stand out', 'what makes you', 'unique', 'highlight'],
    reply: `If I had to pick one project, it's Overcooked AAR: I checked every claim a Video LLM made against the game log and traced its failures to perception. That's how I like to work. I build a system end to end, then test where it breaks: shortcut cues in pose models, a one-pixel blur that fools fingerprint detectors, near-duplicates hiding in a benchmark, a reranker that hurt faithfulness.`,
    next: ['Overcooked AAR?', 'Tell me about your papers', 'Show me your projects'] },

  { id: 'teaching',
    keys: ['teach', 'teaching', 'tutor', 'tutoring', 'mentor', 'mentoring', 'volunteer', 'service', 'organiz', 'codeware', 'contest'],
    reply: `I tutored secondary and higher-secondary students (grades 10–12) from 2017 to 2022, and I was on the organizing committee of AUST's Codeware programming contest in 2019.`,
    next: ['Tell me about your education', 'What do you research?'] },

  { id: 'papers',
    keys: ['paper', 'papers', 'publication', 'publications', 'manuscript', 'manuscripts', 'publish', 'journal', 'negative result', 'preprint', 'article'],
    reply: `I have five manuscripts, four as first author. The newest, on rewards for video-language RL, is on arXiv (arXiv:2612.19131). Two are under review: the fingerprint paper at Image and Vision Computing (Elsevier), and the concrete paper at Applied AI Letters (Wiley), where I'm co-first author. Two more are complete and about to be submitted: a data audit of an earthquake damage benchmark (JCCE) and TRACE, training-free segmentation on driving video (TMLR).`,
    more: `Most of them check what a score really means. Fingerprint detectors that hit 0.998 macro-F1 fail under a one-pixel blur, the earthquake damage benchmark hides near-duplicates with conflicting labels, and a reward that seemed to improve video grounding mostly made the model say less. Ask me about any of them by name!`,
    next: ['The RL reward paper?', 'The fingerprint paper?', 'TRACE?', 'The earthquake paper?'] },

  { id: 'accelx',
    keys: ['accelx', 'job', 'work', 'company', 'experience', 'industry', 'employer', 'current role', 'day job', 'weapon', 'violence', 'fall detection', 'surveillance', 'safety'],
    reply: `I've been a machine learning engineer at Accelx Inc. since January 2025, working on safety-critical perception and language systems. That includes real-time violence, weapon, and fall recognition on live multi-camera video, plus a pipeline where an LLM writes grounded, cited alerts.`,
    more: `The research side is my favorite part. On RWF-2000, I compared a Kinetics-pretrained R(2+1)D-18 with optical-flow, pose-fusion, and pose-Transformer models, and the pretrained appearance model beat all three. On the LLM side, the model only writes from facts computed in code, and every citation is checked automatically.`,
    next: ['Tell me more', 'How do you keep LLMs grounded?', 'What tools do you use?'] },

  { id: 'video',
    keys: ['video', 'action recognition', 'pose', 'rwf', 'rwf-2000', 'optical flow', 'spatiotemporal'],
    reply: `Video understanding is probably my favorite area. I compared appearance-based and pose-based models for fight recognition on RWF-2000, and a pretrained R(2+1)D-18 beat optical-flow, pose-fusion, and pose-Transformer models. On my own, I built Sentinel, a tracking-based anomaly detector.`,
    more: `Video-level labels are noisy when only part of a clip shows the event, so I also investigated motion-aware clip mining, using dense optical flow plus pose heuristics, to reduce that label noise.`,
    next: ['Tell me more', 'Sentinel?'] },

  { id: 'llm',
    keys: ['llm', 'llms', 'language model', 'language models', 'rag', 'retrieval', 'grounding', 'grounded', 'hallucinat', 'citation', 'citations', 'agent', 'agents', 'small model', 'langchain', 'langgraph', 'mcp', 'vector database', 'vector db', 'openai', 'prompt'],
    reply: `My rule with LLMs: don't trust the model to know facts. In one pipeline at work, the LLM only writes prose from facts computed deterministically in Python, and a word-overlap test checks every citation. On the project side, there's DocuRoute (routing between hybrid retrieval and text-to-SQL over 10-K filings), SentinelRAG (self-correcting RAG with hallucination auditing), and Research→Code (multi-agent code generation with MCP tools). I build these mostly with LangChain and LangGraph.`,
    more: `One result I like: in DocuRoute, a general-domain reranker lowered faithfulness from 0.93 to 0.77 on financial filings. Even "safe" components can break under domain shift.`,
    next: ['Tell me more', 'DocuRoute?', 'Research→Code?'] },

  { id: 'projects',
    keys: ['project', 'projects', 'built', 'portfolio', 'what have you made', 'side project', 'showcase', 'what have you built'],
    reply: `Thirteen, roughly in the order I care about them: Overcooked AAR (do a Video LLM's claims about a team hold up?), DocuVision (document understanding with a fine-tuned LayoutLMv3), Sentinel (real-time video anomaly detection), DocuRoute (agentic retrieval over 10-K filings), DepthCraft (measurable 3D from one photo), a speech-to-speech translator, Jarvis (a local voice agent), SentinelRAG, Research→Code, voice-dub, the Phone Support Agent, CamVid segmentation and pneumonia detection from chest X-rays. Ask about any of them by name!`,
    next: ['Overcooked AAR?', 'DocuVision?', 'Sentinel?', 'DocuRoute?'] },

  { id: 'speech',
    keys: ['voice', 'speech', 'audio', 'whisper', 'tts', 'text-to-speech', 'speech project', 'voice project', 'audio project'],
    reply: `I've built four speech projects: a speech-to-speech translator that speaks in your own cloned voice, Jarvis (a fully local voice assistant with tool calling), voice-dub (translated dubbing in the original speaker's voice), and a Phone Support Agent that handles appointment calls (tested with scripted calls so far).`,
    next: ['Speech Translator?', 'Jarvis?', 'voice-dub?'] },

  { id: 'generative',
    keys: ['generative', 'genai', 'gen ai'],
    reply: `On the generative side, I care about keeping outputs faithful to their source. Research→Code tests generated code in a sandbox before a human approves it, and voice-dub keeps a dubbed voice true to the original speaker.`,
    next: ['Research→Code?', 'voice-dub?'] },

  { id: 'skills',
    keys: ['skill', 'skills', 'stack', 'tools', 'framework', 'frameworks', 'tech stack', 'technologies', 'pytorch', 'tensorflow', 'programming language', 'coding language'],
    reply: `Mostly PyTorch, plus TensorFlow/Keras, Hugging Face Transformers, OpenCLIP, Ultralytics, OpenCV, scikit-learn, and W&B. For LLM work: LangChain, LangGraph, MCP, Ollama, and the OpenAI, Anthropic, Gemini, and Groq APIs. For engineering: Python, C/C++, SQL, and Bash, with FastAPI, Docker, TorchServe, Redis, Qdrant, Prometheus, Git, and Linux. Methods-wise, I work on detection, pose estimation and tracking, segmentation, video classification, vision-language models, document AI, transformer fine-tuning, RAG and agents, and evaluation design.`,
    next: ['Show me your projects', 'Tell me about Accelx'] },

  { id: 'education',
    keys: ['education', 'educat', 'degree', 'university', 'aust', 'ahsanullah', 'bsc', 'b.sc', 'undergrad', 'bachelor', 'studied', 'college'],
    reply: `I did my B.Sc. in Computer Science and Engineering at Ahsanullah University of Science and Technology in Dhaka (2016–2021). My thesis designed an arrhythmia classification algorithm using 2-D convolutional neural networks.`,
    next: ['What do you research?', 'Tell me about your papers'] },

  { id: 'gpa',
    keys: ['cgpa', 'gpa', 'grades'],
    reply: `My CGPA was 2.74 out of 4.00. My final semester was my strongest, at 3.56, with A grades in Pattern Recognition, Digital Image Processing, and Computer Graphics.`,
    next: ['What do you research?', 'Tell me about your papers'] },

  { id: 'cv',
    keys: ['cv', 'resume', 'résumé', 'curriculum vitae'],
    reply: `Sure! Here's my CV: khalequzzamanlikhon_cv.pdf. There's also a CV button at the top of every page.`,
    next: ['Are you open to collaboration?', 'How can I contact you?'] },

  { id: 'location',
    keys: ['where are you', 'where do you live', 'location', 'located', 'which country', 'bangladesh', 'dhaka', 'time zone', 'timezone'],
    reply: `I'm based in Dhaka, Bangladesh (GMT+6).`,
    next: ['How can I contact you?', 'Tell me about Accelx'] },

  { id: 'languages',
    keys: ['speak', 'spoken', 'bengali', 'bangla', 'english'],
    reply: `I speak Bengali natively and English at full professional proficiency.`,
    next: ['What do you research?'] },

  { id: 'certs',
    keys: ['certificat', 'coursera', 'course', 'courses', 'mooc'],
    reply: `I've completed Machine Learning (2023) and Neural Networks and Deep Learning (2021) on Coursera.`,
    next: ['What tools do you use?'] },

  { id: 'hobbies',
    keys: ['hobby', 'hobbies', 'free time', 'outside work', 'for fun', 'spare time', 'competitive programming', 'codeforces'],
    reply: `Outside ML, I've solved 100+ competitive programming problems on Beecrowd, Codeforces, and CodeChef.`,
    next: ['What do you research?', 'Show me your projects'] },

  { id: 'news',
    keys: ['news', 'latest', 'recent', 'update', 'updates', 'lately', 'currently'],
    reply: `Most recently, I submitted my fingerprint paper to Image and Vision Computing and posted a paper on rewards for video-language RL on arXiv. My concrete paper is under review at Applied AI Letters, and two more manuscripts are complete and about to be submitted.`,
    next: ['Tell me about your papers', 'What do you research?'] },

  { id: 'contact',
    keys: ['contact', 'email', 'e-mail', 'reach', 'mail', 'linkedin', 'orcid', 'connect', 'get in touch', 'talk to you', 'message you', 'github profile'],
    reply: `Email is best: ${EMAIL}. You can also find me on LinkedIn (${LINKS.linkedin}), GitHub (${LINKS.github}), and ORCID (${LINKS.orcid}).`,
    next: ['Are you open to opportunities?', 'Can I see your CV?'] },

  { id: 'private',
    keys: ['age', 'how old', 'married', 'salary', 'religion', 'girlfriend', 'wife'],
    reply: `I'd rather keep this chat about my work 🙂 Happy to talk research, projects, or papers.`,
    next: ['What do you research?', 'Show me your projects'] },

  { id: 'thanks', social: 'Thanks!',
    keys: ['thank', 'thanks', 'thx', 'ty', 'appreciate', 'great', 'awesome', 'cool', 'nice', 'perfect', 'helpful'],
    reply: [`Glad that helped! Anything else?`, `Happy to help. Anything else you're curious about?`],
    next: ['Show me your projects', 'How can I contact you?'] },

  { id: 'bye',
    keys: ['bye', 'goodbye', 'see you', 'see ya', 'cya', 'take care', 'good night'],
    reply: `Thanks for stopping by! If you want to talk research, I'm at ${EMAIL}. 👋`,
    next: [] }
];

const attributes = [
  { id: 'link', keys: ['link', 'github', 'repo', 'repository', 'source code', 'code', 'url', 'where can i see', 'where can i find', 'open source'] },
  { id: 'tech', keys: ['tech', 'stack', 'built with', 'build it', 'tools', 'framework', 'library', 'libraries', 'what did you use', 'use', 'used', 'methods', 'method', 'models'] },
  { id: 'status', keys: ['status', 'published', 'accepted', 'under review', 'submitted', 'venue', 'where is it'] },
  { id: 'detail', keys: ['how does', 'how did', 'how it works', 'works', 'explain', 'detail', 'details', 'more', 'elaborate', 'deeper', 'why'] }
];

const DEFAULT_NEXT = ['What do you research?', 'Show me your projects', 'Tell me about your papers', 'Are you open to opportunities?'];
const SOCIAL = ['hello', 'howareyou', 'thanks'];

// ---- Text utilities ----
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalize = s => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9+→.'\-\s]/g, ' ').replace(/\s+/g, ' ').trim();
const pick = r => Array.isArray(r) ? r[Math.floor(Math.random() * r.length)] : r;
const joinList = arr => arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];

function hasKey(text, key) {
  const k = escRe(key);
  // Short single words must match as whole words (optionally plural); longer keys may be prefixes.
  const re = key.length <= 4 && !key.includes(' ')
    ? new RegExp(`(^|[^a-z0-9])${k}s?($|[^a-z0-9])`)
    : new RegExp(`(^|[^a-z0-9])${k}`);
  return re.test(text);
}

function levenshtein(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

const STOP = new Set(['what', 'your', 'about', 'with', 'have', 'that', 'this', 'there', 'their', 'where', 'when', 'which', 'would', 'could', 'should', 'from', 'they', 'them', 'then', 'than', 'does', 'doing', 'done', 'tell', 'like', 'know', 'want', 'give', 'show', 'some', 'other', 'much', 'many', 'very', 'just', 'also', 'been', 'were', 'will', 'into', 'only', 'over', 'such', 'here', 'please', 'make', 'made', 'more', 'good', 'well', 'really', 'thing', 'things', 'about', 'these', 'those', 'being']);

const VOCAB = (() => {
  const words = new Set();
  const add = phrase => phrase.split(/[\s\-_]+/).forEach(w => { if (/^[a-z]{4,}$/.test(w)) words.add(w); });
  topics.forEach(t => t.keys.forEach(add));
  entities.forEach(e => e.aliases.forEach(add));
  attributes.forEach(a => a.keys.forEach(add));
  return [...words];
})();

function correctTypos(text) {
  return text.split(' ').map(tok => {
    if (tok.length < 4 || !/^[a-z]+$/.test(tok) || STOP.has(tok) || VOCAB.includes(tok)) return tok;
    const max = tok.length >= 7 ? 2 : 1;
    let best = null, bestD = max + 1;
    for (const w of VOCAB) {
      if (w[0] !== tok[0]) continue;
      const d = levenshtein(tok, w, max);
      if (d < bestD) { best = w; bestD = d; }
    }
    return best || tok;
  }).join(' ');
}

// ---- Agent ----
function createAgent() {
  const state = { entity: null, topic: null, moreUsed: false, pending: null, name: null };

  const findEntity = text => {
    let best = null;
    for (const e of entities) {
      for (const a of e.aliases) {
        if (hasKey(text, a) && (!best || a.length > best.alias.length)) best = { e, alias: a };
      }
    }
    if (!best) return null;
    return { e: best.e, rest: text.replace(new RegExp(escRe(best.alias), 'g'), ' ') };
  };

  const findAttr = text => {
    let best = null, bestLen = 0;
    for (const a of attributes) {
      for (const k of a.keys) if (hasKey(text, k) && k.length > bestLen) { best = a.id; bestLen = k.length; }
    }
    return best;
  };

  const rankTopics = text => topics
    .map(t => ({ t, s: t.keys.reduce((sum, k) => sum + (hasKey(text, k) ? k.length : 0), 0) }))
    .filter(x => x.s >= 2)
    .sort((a, b) => b.s - a.s);

  const entityNext = e => [
    ...(e.detail ? ['Tell me more'] : []),
    ...(e.kind === 'paper' ? (e.status ? ["What's its status?"] : []) : (e.tech ? ['What did you use to build it?'] : [])),
    ...(e.link ? ['Link?'] : []),
    e.kind === 'paper' ? 'Other papers?' : 'Other projects?'
  ].slice(0, 4);

  function answerEntity(e, attr) {
    state.entity = e; state.topic = null;
    const next = entityNext(e);
    switch (attr) {
      case 'link':
        return e.link
          ? { text: e.kind === 'paper' ? `Here's ${e.name} on arXiv: ${e.link}` : `Here's the code for ${e.name}: ${e.link}`, next: next.filter(n => n !== 'Link?') }
          : { text: e.kind === 'paper'
                ? `${e.name} isn't public yet. ${e.status || ''} Happy to share more over email: ${EMAIL}.`
                : `${e.name} doesn't have a public repo, but I'm happy to talk about it. Email me at ${EMAIL}.`, next };
      case 'tech':
        return e.tech
          ? { text: `For ${e.name}, I used ${joinList(e.tech)}.`, next: next.filter(n => n !== 'What did you use to build it?') }
          : { text: `I haven't written up the details for ${e.name} here yet. The repo is the best place to look: ${e.link}`, next };
      case 'status':
        return { text: e.status || `${e.name} is a project rather than a paper${e.link ? `, and it's open source on GitHub: ${e.link}` : '.'}`, next: next.filter(n => n !== "What's its status?") };
      case 'detail':
        if (e.detail) return { text: e.detail, next: next.filter(n => n !== 'Tell me more') };
        return { text: `That's the main idea! ${e.link ? `The repo has the full details: ${e.link}` : `Happy to go deeper over email: ${EMAIL}.`}`, next };
      default: {
        let text = e.summary;
        if (e.kind === 'paper' && e.status) text += ' ' + e.status;
        if (e.link) {
          text += e.kind === 'paper' ? ' Want the arXiv link?' : ' Want the GitHub link?';
          state.pending = () => answerEntity(e, 'link');
        }
        return { text, next };
      }
    }
  }

  function answerTopic(t) {
    state.topic = t; state.entity = null; state.moreUsed = false;
    const next = t.more ? t.next : t.next.filter(n => n !== 'Tell me more');
    return { text: pick(t.reply), next };
  }

  return function respond(raw) {
    const original = raw.slice(0, 400);
    let text = correctTypos(normalize(original));
    if (!text) return { text: `Could you type that again? I didn't catch anything.`, next: DEFAULT_NEXT };

    // Yes / no to a question I just asked
    if (state.pending) {
      const pending = state.pending;
      state.pending = null;
      if (/^(y|yes|yeah|yep|yup|sure|ok|okay|please|yes please|go ahead|of course|definitely)\b/.test(text)) return pending();
      if (/^(no|nope|nah|not now|no thanks|maybe later)\b/.test(text)) return { text: `No problem! Anything else you'd like to know?`, next: DEFAULT_NEXT };
    }

    // Visitor introduces themselves
    let greetName = null;
    const nameMatch = original.match(/\b(?:my name is|i am|i'm|im|this is)\s+([A-Za-z]{2,})/i);
    const notNames = ['a', 'an', 'the', 'looking', 'interested', 'from', 'working', 'curious', 'here', 'just', 'not', 'good', 'fine', 'doing', 'trying', 'professor', 'student', 'researcher', 'recruiter', 'wondering', 'new', 'very', 'so', 'also', 'really', 'on', 'in', 'at', 'with', 'great', 'awesome', 'cool', 'nice', 'amazing', 'helpful', 'interesting', 'impressive', 'sure', 'okay', 'glad', 'happy', 'sorry', 'back', 'done', 'confused', 'impressed'];
    if (nameMatch && !notNames.includes(nameMatch[1].toLowerCase()) && /my name is|this is/i.test(nameMatch[0]) || (nameMatch && /^[A-Z]/.test(nameMatch[1]) && !notNames.includes(nameMatch[1].toLowerCase()))) {
      state.name = nameMatch[1][0].toUpperCase() + nameMatch[1].slice(1).toLowerCase();
      greetName = state.name;
      text = normalize(original.replace(nameMatch[0], ' '));
    }

    const ent = findEntity(text);
    const attr = findAttr(ent ? ent.rest : text);
    const ranked = rankTopics(text);
    const top = ranked[0];
    const withName = res => greetName ? { ...res, text: `Nice to meet you, ${greetName}! ${res.text}` } : res;

    // 1. A specific project or paper
    if (ent) return withName(answerEntity(ent.e, attr));

    // 2. Follow-up about the project/paper we were just discussing ("link?", "what did you use?")
    const wordCount = text.split(' ').length;
    const refersBack = /(^|\s)(it|its|it's|that|this|them|those|the project|the paper)(\s|$|\?)/.test(text) || wordCount <= 4;
    if (attr && state.entity && refersBack && (!top || top.s < 6 || attr === 'link')) {
      return withName(answerEntity(state.entity, attr));
    }

    // 3. "Tell me more" about the last topic
    const wantsMore = /^(tell me more|more|go on|continue|elaborate|and|more details?|details?|explain more|say more)\b/.test(text) || text.includes('tell me more');
    if (wantsMore && (!top || top.t.id === (state.topic && state.topic.id))) {
      if (state.topic && state.topic.more && !state.moreUsed) {
        state.moreUsed = true;
        return { text: state.topic.more, next: state.topic.next.filter(n => n !== 'Tell me more') };
      }
      return { text: `That's pretty much the short version! My CV has the full details, and I'm always happy to go deeper over email at ${EMAIL}.`, next: DEFAULT_NEXT };
    }

    // 4. General topics
    if (top) {
      let primary = top.t;
      let prefix = '';
      const substantive = ranked.find(r => !SOCIAL.includes(r.t.id));
      if (SOCIAL.includes(primary.id) && substantive) {
        prefix = (greetName ? '' : primary.social + ' ');
        primary = substantive.t;
      }
      const res = answerTopic(primary);
      res.text = prefix + res.text;

      // Two distinct questions in one message ("research and projects")
      const second = ranked.find(r => r.t !== primary && !SOCIAL.includes(r.t.id) && r.t.id !== 'bot');
      if (second && /\band\b|&|,|\balso\b/.test(text) && !SOCIAL.includes(primary.id)) {
        res.text += '\n\n' + pick(second.t.reply);
      }
      return withName(res);
    }

    if (greetName) return { text: `Nice to meet you, ${greetName}! What would you like to know about my work?`, next: DEFAULT_NEXT };

    // 5. Fallback
    state.topic = null;
    return {
      text: `Hmm, I'm not sure how to answer that one. I can tell you about my research, projects, papers, skills, background, PhD plans, or job opportunities. Or email me at ${EMAIL} and I'll reply personally.`,
      next: DEFAULT_NEXT
    };
  };
}

// ---- Rendering: text with clickable links ----
function renderRich(el, text) {
  const re = /(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.]+|\b[\w-]+\.(?:html|pdf)\b)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    let token = m[0];
    const trail = token.match(/[.,!?]+$/);
    if (trail) token = token.slice(0, -trail[0].length);
    el.appendChild(document.createTextNode(text.slice(last, m.index)));
    const a = document.createElement('a');
    a.textContent = token;
    if (token.includes('@') && !token.startsWith('http')) a.href = 'mailto:' + token;
    else a.href = token;
    if (/^https?:|\.pdf$/.test(token)) { a.target = '_blank'; a.rel = 'noopener'; }
    el.appendChild(a);
    last = m.index + token.length;
  }
  el.appendChild(document.createTextNode(text.slice(last)));
}

function mountChat() {
  const STORE = 'likhon-chat-v3';
  const widget = document.createElement('div');
  widget.className = 'chat-widget';
  widget.innerHTML = `
    <div class="chat-panel" id="chatPanel" role="dialog" aria-label="Chat with Likhon" hidden>
      <div class="chat-header">
        <div class="chat-id">
          <img class="chat-avatar" src="assets/profile.jpg" alt="">
          <div>
            <h4>Chat with Likhon</h4>
            <p>Automated assistant · answers written by me</p>
          </div>
        </div>
        <div class="chat-actions">
          <button class="chat-reset" type="button" aria-label="Restart chat" title="Restart chat">↺</button>
          <button class="chat-close" type="button" aria-label="Close">&times;</button>
        </div>
      </div>
      <div class="chat-messages" aria-live="polite"></div>
      <div class="quick"></div>
      <form class="chat-form">
        <input type="text" maxlength="400" aria-label="Type your message" placeholder="Ask about my projects, papers, or plans…" autocomplete="off">
        <button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
      </form>
    </div>
    <button class="chat-toggle" type="button" aria-label="Chat with Likhon" aria-expanded="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>
    </button>`;
  document.body.appendChild(widget);

  const avatar = widget.querySelector('.chat-avatar');
  avatar.addEventListener('error', () => { avatar.src = '/assets/profile.jpg'; }, { once: true });

  const panel = widget.querySelector('.chat-panel');
  const toggle = widget.querySelector('.chat-toggle');
  const messages = widget.querySelector('.chat-messages');
  const quick = widget.querySelector('.quick');
  const form = widget.querySelector('.chat-form');
  const input = form.querySelector('input');

  let respond = createAgent();
  let history = [];
  let lastNext = DEFAULT_NEXT;
  let busy = false;
  const sentLog = [];
  let logIdx = 0;

  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify({ history: history.slice(-40), lastNext })); } catch (e) {} };
  const scroll = () => { messages.scrollTop = messages.scrollHeight; };

  const add = (text, who, persist = true) => {
    const el = document.createElement('div');
    el.className = 'msg ' + who;
    if (who === 'bot') renderRich(el, text); else el.textContent = text;
    messages.appendChild(el);
    scroll();
    if (persist) { history.push({ who, text }); save(); }
  };

  const setSuggestions = list => {
    lastNext = list;
    quick.innerHTML = '';
    list.forEach(label => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', () => ask(label));
      quick.appendChild(b);
    });
    save();
  };

  const botSay = (text, next) => {
    busy = true;
    quick.innerHTML = '';
    const typing = document.createElement('div');
    typing.className = 'msg bot typing';
    typing.setAttribute('aria-label', 'Likhon is typing');
    typing.innerHTML = '<span></span><span></span><span></span>';
    messages.appendChild(typing);
    scroll();
    setTimeout(() => {
      typing.remove();
      add(text, 'bot');
      setSuggestions(next || []);
      busy = false;
      input.focus();
    }, Math.min(1500, 400 + text.length * 3));
  };

  function ask(q) {
    q = q.trim();
    if (!q || busy) return;
    add(q, 'user');
    sentLog.push(q); logIdx = sentLog.length;
    const { text, next } = respond(q);
    botSay(text, next);
  }

  const greet = () => botSay(`Hi, I'm Likhon 👋 Ask me about my research, projects, papers, or plans. Follow-ups like "link?" or "what did you use to build it?" work too.`, DEFAULT_NEXT);

  // Restore this tab's conversation across pages
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (saved && saved.history && saved.history.length) {
      history = saved.history;
      history.forEach(m => add(m.text, m.who, false));
      setSuggestions(saved.lastNext || DEFAULT_NEXT);
    }
  } catch (e) {}

  const setOpen = open => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      input.focus();
      if (!history.length && !busy) greet();
      scroll();
    }
  };

  toggle.addEventListener('click', () => setOpen(panel.hidden));
  widget.querySelector('.chat-close').addEventListener('click', () => setOpen(false));
  widget.querySelector('.chat-reset').addEventListener('click', () => {
    if (busy) return;
    history = []; messages.innerHTML = ''; respond = createAgent();
    try { sessionStorage.removeItem(STORE); } catch (e) {}
    greet();
  });
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); input.value = ''; });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && sentLog.length && logIdx > 0) { logIdx--; input.value = sentLog[logIdx]; e.preventDefault(); }
    if (e.key === 'ArrowDown' && logIdx < sentLog.length) { logIdx++; input.value = sentLog[logIdx] || ''; e.preventDefault(); }
  });

  document.addEventListener('mousedown', e => {
    if (!panel.hidden && !widget.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); }
  });
}

// ----- Visit count -----
// Site-wide total from GoatCounter, appended to the footer. Stays hidden if the
// request fails (counter disabled, blocked, offline).
function showVisitCount() {
  const year = document.getElementById('year');
  const line = year && year.parentElement;
  if (!line) return;
  fetch('https://khalequzzamanlikhon.goatcounter.com/counter/TOTAL.json')
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (!data || !data.count) return;
      const span = document.createElement('span');
      span.className = 'visit-count';
      span.append(' · ');
      const n = document.createElement('b');
      n.textContent = String(data.count).trim();
      span.append(n, ' visits');
      line.append(span);
    })
    .catch(() => {});
}

// ----- Init -----
document.addEventListener('DOMContentLoaded', () => {
  setTheme(document.documentElement.getAttribute('data-theme') || 'light');
  document.querySelectorAll('.theme-toggle').forEach(b => b.addEventListener('click', toggleTheme));
  const menuBtn = document.querySelector('.menu-btn');
  if (menuBtn) menuBtn.addEventListener('click', toggleMenu);
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  initFilters();
  initReveal();
  mountChat();
  showVisitCount();
});
