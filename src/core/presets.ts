import type { ProjectData } from './types';

export const DEMO_PRESETS: Record<string, ProjectData> = {
  repolaunch: {
    owner: 'Nguyensang123-code',
    repo: 'repolaunch',
    title: 'RepoLaunch',
    tagline:
      'Turn any public GitHub repository into a high-converting product landing page and README social banner in seconds.',
    installCommand: 'npx repolaunch@latest',
    features: [
      {
        title: '1-Click Repo Parsing',
        description:
          'Paste any GitHub link to automatically extract tagline, install snippet, top features, and live star count.'
      },
      {
        title: 'Standalone HTML Export',
        description:
          'Download a zero-dependency, XSS-safe index.html ready for GitHub Pages, Vercel, or Cloudflare Pages.'
      },
      {
        title: 'Synchronized Social Banners',
        description:
          'Render crisp 1280x640 README headers, Product Hunt cards, and X/Twitter launch visuals from one theme.'
      },
      {
        title: 'Inline Live Studio',
        description:
          'Edit headlines, feature cards, and CTAs live in the browser with instant desktop and mobile previews.'
      }
    ],
    stars: 1280,
    forks: 94,
    language: 'TypeScript',
    repoUrl: 'https://github.com/Nguyensang123-code/repolaunch',
    homepageUrl: 'https://nguyensang123-code.github.io/repolaunch/',
    topics: ['github', 'landing-page', 'developer-tools', 'open-source']
  },
  'bolt-cli': {
    owner: 'acme-labs',
    repo: 'bolt-cli',
    title: 'Bolt CLI',
    tagline:
      'Ultra-fast Rust task runner and monorepo cache engine that cuts CI build times by 70%.',
    installCommand: 'cargo install bolt-cli',
    features: [
      {
        title: 'Content-Addressed Cache',
        description:
          'Hashes file inputs and environment variables so unchanged packages never rebuild twice.'
      },
      {
        title: 'Parallel DAG Execution',
        description:
          'Schedules tasks across all CPU cores while streaming color-coded logs without interleaving.'
      },
      {
        title: 'Zero-YAML Config',
        description:
          'Infers workspace pipelines automatically from package.json, Cargo.toml, and pyproject.toml.'
      },
      {
        title: 'Remote Artifact Sync',
        description:
          'Share build caches across your team and GitHub Actions using any S3-compatible bucket.'
      }
    ],
    stars: 4890,
    forks: 215,
    language: 'Rust',
    repoUrl: 'https://github.com/acme-labs/bolt-cli',
    homepageUrl: 'https://bolt-cli.example.dev',
    topics: ['rust', 'cli', 'monorepo', 'build-tool']
  },
  'neural-rag': {
    owner: 'open-ai-stack',
    repo: 'neural-rag',
    title: 'NeuralRAG Lite',
    tagline:
      'Local-first Python retrieval engine for indexing PDFs, Markdown, and codebases in 5 lines of code.',
    installCommand: 'pip install neural-rag',
    features: [
      {
        title: 'Hybrid Vector + BM25',
        description:
          'Combines semantic embeddings with exact keyword ranking for pinpoint code and doc retrieval.'
      },
      {
        title: 'Single-File SQLite Store',
        description:
          'No external vector database servers required — ships as one portable .db file.'
      },
      {
        title: 'AST-Aware Code Chunking',
        description:
          'Splits TypeScript, Python, and Go files along function and class boundaries automatically.'
      },
      {
        title: 'Streaming Citations',
        description:
          'Returns exact source file paths and line ranges with every generated answer.'
      }
    ],
    stars: 3150,
    forks: 340,
    language: 'Python',
    repoUrl: 'https://github.com/open-ai-stack/neural-rag',
    homepageUrl: '',
    topics: ['python', 'rag', 'ai', 'sqlite']
  }
};
