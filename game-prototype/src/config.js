// Profile links and portfolio content.
// LinkedIn URL is taken from the existing site (../index.html).
// RESUME_URL is intentionally left empty: no CV file exists in the project yet.
// Put the PDF in game-prototype/public/ and set e.g. RESUME_URL = '/Priya_Chaudhary_CV.pdf'.

export const LINKEDIN_URL = 'https://www.linkedin.com/in/priyachaudhary19/'
export const RESUME_URL = ''

export const RESEARCH = {
  eyebrow: 'The Observatory of Research',
  title: 'AI Research',
  intro:
    'Research across language models, reasoning and structured data — turning research ideas into working, evaluated systems.',
  focus: ['NL2SQL', 'LLM Agents', 'RAG / TAG', 'Execution Feedback', 'Small Language Models', 'Autoformalisation'],
  entries: [
    {
      period: 'June 2026 — September 2026',
      role: 'Research Intern, AI & Data Systems',
      org: 'DIAS Laboratory, EPFL',
      body:
        'Researching NL2SQL systems that translate natural-language questions into executable SQL over complex database schemas. The work focuses on LLM-agent pipelines, multi-step reasoning, execution feedback, schema linking, RAG/TAG and evaluation on BIRD.',
      tags: ['LLM agents', 'Schema linking', 'Execution feedback', 'BIRD'],
    },
    {
      period: 'June 2024 — August 2024',
      role: 'Undergraduate Researcher',
      org: 'Royal Holloway, University of London',
      body:
        'Evaluated small language models including Llama 3, Gemma and Phi-3 on game-theoretic reasoning tasks. Explored natural-language game descriptions, Prolog formalisation, fine-tuning workflows and structured error analysis.',
      tags: ['Llama 3', 'Gemma', 'Phi-3', 'Prolog'],
    },
    {
      period: 'Dissertation · 88%',
      role: 'Small Language Models for Autoformalising Game-Theoretic Simulations',
      org: 'BSc Computer Science, Royal Holloway',
      body:
        'Designed a Python–Prolog framework to convert natural-language game descriptions into formal logic specifications, evaluated with syntactic accuracy, BLEU, Levenshtein distance and Prolog-based validation.',
      tags: ['Python', 'Prolog', 'Evaluation'],
    },
  ],
}
