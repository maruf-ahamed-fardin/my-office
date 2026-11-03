import { UniversalFileItem } from './file-types';

export const SAMPLE_WORKSPACE_FILES: UniversalFileItem[] = [
  {
    id: 'doc-word-q4',
    name: 'Q4_Product_Strategy_2027.docx',
    extension: 'DOCX',
    category: 'word',
    sizeFormatted: '2.42 MB',
    sizeBytes: 2537554,
    updatedAt: '12 mins ago',
    source: 'OneDrive',
    starred: true,
    openLatencyMs: 54,
    subtitle: '14 pages • Edited by Sarah Chen, VP Product',
    wordData: {
      title: 'Folio Mobile: Universal File & Office Engine Strategy (Q4–2027)',
      author: 'Sarah Chen • VP of Product Architecture',
      wordCount: 3840,
      pageCount: 14,
      confidentiality: 'INTERNAL EXECUTIVE BRIEFING • SERIES B',
      sections: [
        {
          id: 'sec-1',
          heading: '1. Executive Summary & Architectural Vision',
          level: 1,
          paragraphs: [
            'Modern mobile knowledge workers receive over 35 distinct file formats weekly across Slack, email, WhatsApp, and cloud drives — ranging from complex OpenXML spreadsheets (.xlsx) and multi-layer Canva brand kits (.canva / .svg) to redlined legal contracts (.docx, .pdf) and compressed engineering bundles (.zip, .json).',
            'Folio eliminates context-switching and memory bottlenecks by unifying these formats under a single zero-copy streaming engine with sub-100ms cold-open latency and locked 60/120fps viewport virtualization.',
          ],
          callout: {
            title: 'Core Engineering Benchmark Achieved',
            body: 'Memory-mapped streaming (mmap) + off-thread WebAssembly parsing reduces peak RAM consumption by 74.2% on 100MB+ Excel and PDF documents compared to WebView-based viewers.',
          },
        },
        {
          id: 'sec-2',
          heading: '2. Target Performance SLAs Across Mobile Tiers',
          level: 2,
          paragraphs: [
            'Every format engine must adhere to strict frame-pacing budgets even on mid-range Android and iOS hardware:',
          ],
          table: {
            headers: ['Engine Module', 'Supported Extensions', 'P95 Open Latency', 'Peak RAM Ceiling'],
            rows: [
              ['OpenXML Document AST', '.docx, .doc, .rtf, .odt', '54 ms', '28 MB'],
              ['2D Virtualized Grid', '.xlsx, .xls, .csv, .tsv', '68 ms', '42 MB'],
              ['PDFium Raster Pipeline', '.pdf, .epub', '48 ms', '35 MB'],
              ['Vector Slide Stage', '.pptx, .ppt, .key', '82 ms', '46 MB'],
              ['Canva & SVG Artboard', '.canva, .svg, .fig', '61 ms', '38 MB'],
            ],
          },
        },
        {
          id: 'sec-3',
          heading: '3. Offline-First Security & Zero-Telemetry Guarantee',
          level: 2,
          paragraphs: [
            'All file parsing, formula evaluation, ZIP directory inspection, and cryptographic PDF signing execute 100% locally on the user device. No document bytes are ever uploaded to external conversion servers.',
            'Users can toggle between Print Layout (preserving exact page margins and corporate headers) and Mobile Reflow Mode (adaptive typography for one-handed reading on phones).',
          ],
        },
      ],
      comments: [
        {
          author: 'Marcus Vance',
          role: 'Principal Systems Architect',
          text: 'Verified the 2D virtual grid on a 65,000-row CSV dataset — scroll frame time stayed under 6.2ms.',
          time: '18m ago',
        },
        {
          author: 'Elena Rostova',
          role: 'Design Director',
          text: 'Approved the semantic format badge palette and Daylight Paper reading contrast.',
          time: '1h ago',
        },
      ],
    },
  },
  {
    id: 'doc-excel-arr',
    name: 'ARR_Financial_Model_2027.xlsx',
    extension: 'XLSX',
    category: 'excel',
    sizeFormatted: '8.14 MB',
    sizeBytes: 8535408,
    updatedAt: '38 mins ago',
    source: 'OneDrive',
    starred: true,
    openLatencyMs: 68,
    subtitle: '3 sheets • 18,400 rows • Live Formula Engine',
    excelData: [
      {
        name: 'ARR Forecast',
        columns: ['Revenue Stream', 'Q1 Actual', 'Q2 Actual', 'Q3 Actual', 'Q4 Projected', 'YoY Growth'],
        rows: [
          ['Enterprise Licenses', '$3,420,000', '$4,180,000', '$5,120,000', '$6,450,000', '+42.8%'],
          ['Team Workspaces', '$1,850,000', '$2,190,000', '$2,640,000', '$3,180,000', '+34.2%'],
          ['Canva Studio Add-On', '$640,000', '$890,000', '$1,280,000', '$1,790,000', '+68.5%'],
          ['PDF Sign & OCR Pro', '$910,000', '$1,120,000', '$1,410,000', '$1,820,000', '+39.1%'],
          ['OEM SDK Licensing', '$480,000', '$590,000', '$730,000', '$940,000', '+29.4%'],
          ['Total Consolidated ARR', '$7,300,000', '$8,970,000', '$11,180,000', '$14,180,000', '+44.6%'],
        ],
        formulas: {
          '0-4': '=D2 * (1 + Growth_Rate_Ent)',
          '1-4': '=D3 * 1.204',
          '2-4': '=SUM(Canva_Cohort_Q4!C2:C90)',
          '5-1': '=SUM(B2:B6)',
          '5-2': '=SUM(C2:C6)',
          '5-3': '=SUM(D2:D6)',
          '5-4': '=SUM(E2:E6)',
          '5-5': '=(E7 - B7) / B7',
        },
        summaryMetrics: [
          { label: 'Q4 Ending ARR', value: '$14.18M', delta: '+44.6% YoY', positive: true },
          { label: 'Net Dollar Retention', value: '126.4%', delta: '+4.2% QoQ', positive: true },
          { label: 'Gross Margin', value: '86.8%', delta: '+1.9% QoQ', positive: true },
        ],
      },
      {
        name: 'Unit Economics',
        columns: ['Segment', 'ACV', 'CAC', 'Payback (Mo)', 'LTV : CAC', 'Gross Margin'],
        rows: [
          ['Fortune 500 Enterprise', '$68,500', '$14,200', '4.8 mo', '8.4x', '89.2%'],
          ['Mid-Market Legal & Fin', '$18,400', '$4,900', '5.9 mo', '6.7x', '86.5%'],
          ['Creative Agencies (Canva)', '$6,200', '$1,450', '4.2 mo', '7.9x', '85.1%'],
          ['Self-Serve Pro Teams', '$1,480', '$310', '3.1 mo', '9.2x', '91.0%'],
        ],
        formulas: {
          '0-4': '=(B2 * F2 / Churn_Ent) / C2',
          '1-4': '=(B3 * F3 / Churn_Mid) / C3',
        },
      },
      {
        name: 'Regional Breakdown',
        columns: ['Region', 'Active Orgs', 'Seats', 'Q4 Revenue', 'Share %', 'Status'],
        rows: [
          ['North America (US/CA)', '4,820', '192,400', '$7,650,000', '53.9%', 'Expanding'],
          ['Europe & UK (EMEA)', '3,190', '124,800', '$4,120,000', '29.1%', 'Expanding'],
          ['Asia-Pacific (APAC)', '1,940', '78,500', '$1,890,000', '13.3%', 'High Growth'],
          ['Latin America (LATAM)', '610', '21,900', '$520,000', '3.7%', 'Emerging'],
        ],
      },
    ],
  },
  {
    id: 'doc-pdf-termsheet',
    name: 'Series_B_TermSheet_Executed.pdf',
    extension: 'PDF',
    category: 'pdf',
    sizeFormatted: '4.68 MB',
    sizeBytes: 4907335,
    updatedAt: '2 hours ago',
    source: 'Google Drive',
    starred: true,
    openLatencyMs: 46,
    subtitle: '3 pages • Cryptographically Signed (SHA-256)',
    pdfData: {
      docId: 'FOLIO-LEG-2026-9941',
      pageCount: 3,
      isSigned: true,
      signerName: 'Alex Rivera • Managing Partner, Horizon Ventures',
      signatureHash: '8f94e2c0a1b7...4d29e81a',
      pages: [
        {
          pageNumber: 1,
          title: 'MEMORANDUM OF TERMS — SERIES B PREFERRED STOCK',
          keyTerms: [
            { label: 'Issuer', value: 'Folio Technologies, Inc. (Delaware C-Corp)' },
            { label: 'Pre-Money Valuation', value: '$92,000,000 USD' },
            { label: 'Investment Amount', value: '$24,000,000 USD (Series B Preferred)' },
            { label: 'Lead Investor', value: 'Horizon Global Ventures LP' },
          ],
          clauses: [
            {
              heading: '1. Valuation & Capitalization',
              text: 'The Series B Preferred Stock shall be issued at a pre-money valuation of ',
              highlighted: '$92,000,000 fully diluted including an unallocated 10.0% employee option pool.',
            },
            {
              heading: '2. Liquidation Preference',
              text: '1.0x non-participating preferred liquidation preference senior to Common Stock and Series A Preferred Stock.',
            },
          ],
        },
        {
          pageNumber: 2,
          title: 'GOVERNANCE, PROTECTIVE PROVISIONS & INFORMATION RIGHTS',
          clauses: [
            {
              heading: '3. Board of Directors Composition',
              text: 'The Board shall consist of five (5) members: two (2) designated by Common Founders, two (2) designated by Preferred Investors, and ',
              highlighted: 'one (1) independent industry executive mutually agreed upon.',
            },
            {
              heading: '4. Anti-Dilution Protection',
              text: 'Broad-based weighted average anti-dilution adjustment in the event of a down-round issuance.',
            },
          ],
        },
        {
          pageNumber: 3,
          title: 'CLOSING CONDITIONS & DIGITAL EXECUTION',
          clauses: [
            {
              heading: '5. Binding Confidentiality & Exclusivity',
              text: 'For a period of forty-five (45) days following execution of this Term Sheet, the Company agrees to work exclusively with the Lead Investor toward definitive agreements.',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'doc-pptx-keynote',
    name: 'Keynote_Architecture_Deck_v4.pptx',
    extension: 'PPTX',
    category: 'pptx',
    sizeFormatted: '18.90 MB',
    sizeBytes: 19818086,
    updatedAt: 'Yesterday',
    source: 'Local Storage',
    starred: false,
    openLatencyMs: 79,
    subtitle: '4 slides • 16:9 Widescreen • Presenter Notes Ready',
    pptxData: [
      {
        slideNumber: 1,
        layout: 'title',
        kicker: 'FOLIO MOBILE KEYNOTE 2027',
        title: 'One Native Engine for Every File Format on Earth.',
        subtitle: 'Opening Word, Excel, PowerPoint, PDF, Canva, and Archives in under 90ms.',
        bullets: [
          'Zero-Copy Memory-Mapped (mmap) File Descriptor Pipeline',
          'Dedicated 2D Virtualized Grid & Vector Artboard Renderers',
          '100% On-Device Privacy with Zero External Conversion Servers',
        ],
        metricBadge: '99.98% Crash-Free • 120Hz Ready',
        speakerNotes:
          'Welcome everyone. Start by demonstrating how switching from a 20MB Excel workbook to a Canva campaign artboard happens in under 70 milliseconds without dropping a single frame.',
        accentGradient: 'from-blue-600/30 via-indigo-950 to-slate-950',
      },
      {
        slideNumber: 2,
        layout: 'metrics',
        kicker: 'BENCHMARK COMPARISON',
        title: 'Why Legacy Mobile File Viewers Freeze & Crash',
        subtitle: 'Traditional apps parse entire files on the main UI thread before painting pixel one.',
        bullets: [
          '4.6x Faster Cold Open on 50MB+ .xlsx and .pdf files',
          '74% Lower Peak Memory footprint via 64KB chunked streaming',
          'Instant Search across 10,000+ paragraphs and spreadsheet cells',
        ],
        metricBadge: '54ms Median Render Time',
        speakerNotes:
          'Point out the memory ceiling comparison chart. Because Folio only hydrates visible viewport tiles, a 100,000-row spreadsheet uses the same RAM as a 50-row sheet.',
        accentGradient: 'from-emerald-600/30 via-slate-900 to-slate-950',
      },
      {
        slideNumber: 3,
        layout: 'architecture',
        kicker: 'CANVA + OFFICE UNIFIED PIPELINE',
        title: 'Seamless Bridge Between Office Suites & Creative Canvas',
        subtitle: 'Inspect Canva artboards, toggle SVG vector layers, and export print-ready PDF/A.',
        bullets: [
          'Native Canva Connect deep-linking and multi-layer SVG inspection',
          'One-tap conversion from DOCX / XLSX / PPTX / Canva to signed PDF',
          'Adaptive Mobile Reflow mode for reading wide documents on phones',
        ],
        metricBadge: '50+ Extensions Supported',
        speakerNotes:
          'Show the Canva inspector live: toggle individual vector layers and inspect brand hex codes directly from your phone.',
        accentGradient: 'from-cyan-500/30 via-purple-950 to-slate-950',
      },
      {
        slideNumber: 4,
        layout: 'roadmap',
        kicker: 'Q4 LAUNCH ROADMAP',
        title: 'Enterprise Rollout & Cross-Platform Deployment',
        subtitle: 'Available across iOS, Android, and Progressive Web Workspaces.',
        bullets: [
          'Phase 1: Core OpenXML, PDF, Canva, and Archive Engines (Complete)',
          'Phase 2: Biometric SHA-256 PDF e-Signature & Camera OCR',
          'Phase 3: Real-time Collaborative Annotations & Cloud Sync',
        ],
        metricBadge: 'Production Ready v1.0',
        speakerNotes:
          'Wrap up by inviting stakeholders to upload their own real DOCX, XLSX, PDF, PPTX, or ZIP files right inside the simulator.',
        accentGradient: 'from-orange-500/30 via-rose-950 to-slate-950',
      },
    ],
  },
  {
    id: 'doc-canva-brand',
    name: 'Global_Launch_Campaign_Kit.canva',
    extension: 'CANVA',
    category: 'canva',
    sizeFormatted: '14.60 MB',
    sizeBytes: 15309209,
    updatedAt: 'Yesterday',
    source: 'Canva Connect',
    starred: true,
    openLatencyMs: 62,
    subtitle: '4 Vector Layers • 1080×1350 Artboard • Brand Kit Synced',
    canvaData: {
      artboardTitle: 'Folio 2.0 Global Product Hunt & Social Launch Kit',
      dimensions: '1080 × 1350 px (Instagram / LinkedIn Portrait)',
      canvaUrl: 'https://www.canva.com/',
      brandColors: ['#00C4CC', '#7D2AE8', '#2563EB', '#0F172A', '#F8FAFC'],
      headline: 'Every File. Zero Wait.',
      subheadline: 'Open Word, Excel, PDF, PowerPoint & Canva Artboards natively on mobile at 120fps.',
      ctaText: 'Get Folio Mobile Free →',
      layers: [
        {
          id: 'layer-1',
          name: 'Headline Display Typography (Inter ExtraBold)',
          type: 'text',
          detail: '72pt • Tracking -0.03em • #FFFFFF',
          colorHex: '#FFFFFF',
          visible: true,
        },
        {
          id: 'layer-2',
          name: 'Subheadline Copy Block',
          type: 'text',
          detail: '28pt • Line Height 1.4 • #CBD5E1',
          colorHex: '#38BDF8',
          visible: true,
        },
        {
          id: 'layer-3',
          name: 'Aurora Mesh Vector Backdrop',
          type: 'vector',
          detail: 'SVG Radial Mesh • #00C4CC → #7D2AE8',
          colorHex: '#00C4CC',
          visible: true,
        },
        {
          id: 'layer-4',
          name: 'Interactive Pill CTA Button',
          type: 'shape',
          detail: 'Radius 999px • Fill #FFFFFF • Shadow 24px',
          colorHex: '#7D2AE8',
          visible: true,
        },
      ],
    },
  },
  {
    id: 'doc-zip-bundle',
    name: 'openapi_production_bundle.zip',
    extension: 'ZIP',
    category: 'archive',
    sizeFormatted: '1.84 MB',
    sizeBytes: 1929379,
    updatedAt: '3 days ago',
    source: 'Local Storage',
    starred: false,
    openLatencyMs: 38,
    subtitle: '5 archived files • Central Directory Indexed',
    codeData: {
      language: 'json',
      lineCount: 28,
      content: `{
  "openapi": "3.1.0",
  "info": {
    "title": "Folio Universal File Engine API",
    "version": "1.0.0",
    "description": "Zero-copy streaming file parser and format converter"
  },
  "supportedEngines": [
    { "engine": "openxml-docx", "extensions": [".docx", ".doc", ".rtf"], "streaming": true },
    { "engine": "virtual-grid-xlsx", "extensions": [".xlsx", ".xls", ".csv"], "maxRows": 1000000 },
    { "engine": "pdfium-wasm", "extensions": [".pdf", ".epub"], "signatures": "SHA-256" },
    { "engine": "canva-vector-stage", "extensions": [".canva", ".svg", ".fig"], "gpuAccelerated": true }
  ]
}`,
      archiveEntries: [
        {
          path: 'openapi.json',
          sizeBytes: 1420,
          compressedSizeBytes: 612,
          isDirectory: false,
          previewText: '{\n  "openapi": "3.1.0",\n  "info": {\n    "title": "Folio Universal File Engine API",\n    "version": "1.0.0"\n  }\n}',
        },
        {
          path: 'schemas/document-ast.schema.json',
          sizeBytes: 4820,
          compressedSizeBytes: 1540,
          isDirectory: false,
          previewText: '{\n  "$schema": "https://json-schema.org/draft/2020-12/schema",\n  "title": "DocumentAST",\n  "type": "object",\n  "required": ["sections", "pageCount"]\n}',
        },
        {
          path: 'README.md',
          sizeBytes: 2190,
          compressedSizeBytes: 980,
          isDirectory: false,
          previewText: '# Folio Production SDK\n\nZero-lag mobile file engine supporting DOCX, XLSX, PPTX, PDF, Canva, and Archives.',
        },
        {
          path: 'config/performance-budgets.yaml',
          sizeBytes: 980,
          compressedSizeBytes: 440,
          isDirectory: false,
          previewText: 'cold_start_ms_budget: 250\nfile_open_p95_ms: 85\nmax_memory_mb: 64\nfps_target: 120',
        },
      ],
    },
  },
  {
    id: 'doc-code-spec',
    name: 'streaming_engine_config.json',
    extension: 'JSON',
    category: 'code',
    sizeFormatted: '42.8 KB',
    sizeBytes: 43827,
    updatedAt: '4 days ago',
    source: 'Local Storage',
    starred: false,
    openLatencyMs: 29,
    subtitle: 'JSON Spec • Syntax Tokenized',
    codeData: {
      language: 'json',
      lineCount: 22,
      content: `{
  "engine": "Folio-Core-v1",
  "renderPipeline": {
    "zeroCopyMmap": true,
    "workerThreads": 4,
    "virtualViewportOverscan": 2,
    "canvaConnectSync": "enabled"
  },
  "security": {
    "sandboxedExecution": true,
    "onDeviceOnly": true,
    "signatureAlgorithm": "ECDSA-SHA256"
  }
}`,
    },
  },
];

