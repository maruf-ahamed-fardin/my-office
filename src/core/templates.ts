import { UniversalFileItem } from './file-types';

export interface DocumentTemplateSpec {
  id: string;
  title: string;
  badge: string;
  category: 'word' | 'excel' | 'pptx' | 'pdf';
  desc: string;
  buildFile: () => UniversalFileItem;
}

export const PROFESSIONAL_TEMPLATES: DocumentTemplateSpec[] = [
  {
    id: 'tpl-resume-docx',
    title: 'Software Engineer Resume / CV',
    badge: 'DOCX',
    category: 'word',
    desc: 'ATS-ready executive CV with experience & technical stack matrix',
    buildFile: () => ({
      id: `tpl-resume-${Date.now()}`,
      name: 'Senior_Engineer_Resume_CV.docx',
      extension: 'DOCX',
      category: 'word',
      sizeFormatted: '38.4 KB',
      sizeBytes: 39321,
      updatedAt: 'Template • Ready to edit',
      source: 'Local Storage',
      starred: true,
      openLatencyMs: 14,
      subtitle: '1p • ATS Resume Template • Editable DOCX',
      wordData: {
        title: 'FARDIN — SENIOR SOFTWARE ENGINEER',
        author: 'Dhaka / Remote • github.com/fardin • Full-Stack & Mobile Systems',
        wordCount: 215,
        pageCount: 1,
        confidentiality: 'CURRICULUM VITAE // ATS OPTIMIZED',
        sections: [
          {
            id: 'cv-sec-1',
            heading: '1. Executive Summary',
            level: 1,
            paragraphs: [
              'Senior Full-Stack & React Native Software Engineer specializing in high-performance mobile architectures, local-first document engines, and scalable cloud microservices.',
            ],
          },
          {
            id: 'cv-sec-2',
            heading: '2. Professional Experience',
            level: 2,
            paragraphs: [
              'Principal Product Engineer — Architected a cross-platform React Native + Expo SDK 58 document suite with sub-35ms OpenXML/PDF compilation and offline storage.',
              'Senior Frontend Architect — Led design system migration to strict 4pt/8pt spatial tokens, reducing bundle size by 42% and improving 120Hz frame pacing.',
            ],
            table: {
              headers: ['Domain', 'Core Technologies', 'Proficiency'],
              rows: [
                ['Mobile & UI', 'React Native, Expo SDK 58, TypeScript', 'Expert'],
                ['Backend & Cloud', 'Node.js, PostgreSQL, GraphQL, Docker', 'Advanced'],
                ['Architecture', 'OpenXML, PDF Streams, CI/CD, EAS Build', 'Expert'],
              ],
            },
          },
          {
            id: 'cv-sec-3',
            heading: '3. Education & Certifications',
            level: 2,
            paragraphs: [
              'B.Sc. in Computer Science & Engineering — Specialized in Distributed Systems and Compiler Design.',
            ],
          },
        ],
      },
    }),
  },
  {
    id: 'tpl-invoice-xlsx',
    title: 'Commercial Tax Invoice',
    badge: 'XLSX',
    category: 'excel',
    desc: 'Auto-calculating invoice grid with live =SUM formulas',
    buildFile: () => ({
      id: `tpl-invoice-${Date.now()}`,
      name: 'Commercial_Tax_Invoice_2026.xlsx',
      extension: 'XLSX',
      category: 'excel',
      sizeFormatted: '29.2 KB',
      sizeBytes: 29900,
      updatedAt: 'Template • Ready to edit',
      source: 'Local Storage',
      starred: true,
      openLatencyMs: 12,
      subtitle: '1 Sheet • Live Formula Invoice Grid',
      excelData: [
        {
          name: 'Invoice #INV-2026',
          columns: ['Service Description', 'Hours / Qty', 'Rate ($)', 'Line Total'],
          rows: [
            ['Mobile App Architecture & UI Overhaul', '40', '$85', '$3,400'],
            ['PDF & OpenXML Compiler Integration', '24', '$95', '$2,280'],
            ['EAS Android APK Build Optimization', '12', '$80', '$960'],
            ['Total Invoice Amount', '76', '-', '$6,640'],
          ],
          formulas: {
            '0-3': '=B2*C2',
            '1-3': '=B3*C3',
            '2-3': '=B4*C4',
            '3-1': '=SUM(B2:B4)',
            '3-3': '=SUM(D2:D4)',
          },
          summaryMetrics: [
            { label: 'Invoice Total', value: '$6,640', delta: 'Due on Receipt', positive: true },
            { label: 'Billable Hours', value: '76 hrs', delta: '=SUM(B2:B4)', positive: true },
            { label: 'Tax / VAT', value: '0.0%', delta: 'Exempt Export', positive: true },
            { label: 'Status', value: 'APPROVED', delta: 'Ready to Export', positive: true },
          ],
        },
      ],
    }),
  },
  {
    id: 'tpl-pitch-pptx',
    title: 'Startup Series-A Pitch Deck',
    badge: 'PPTX',
    category: 'pptx',
    desc: '4-slide investor keynote with metrics & teleprompter notes',
    buildFile: () => ({
      id: `tpl-pitch-${Date.now()}`,
      name: 'Series_A_Investor_Pitch_Deck.pptx',
      extension: 'PPTX',
      category: 'pptx',
      sizeFormatted: '84.0 KB',
      sizeBytes: 86016,
      updatedAt: 'Template • Ready to edit',
      source: 'Local Storage',
      starred: true,
      openLatencyMs: 16,
      subtitle: '4 Slides • 16:9 Investor Deck',
      pptxData: [
        {
          slideNumber: 1,
          layout: 'title',
          kicker: 'SLIDE 01 // EXECUTIVE THESIS',
          title: 'Next-Gen Local-First Document Suite',
          subtitle: 'Zero-latency mobile & web office compiler for modern engineering teams',
          bullets: [
            'Eliminates cloud round-trips with on-device OpenXML & PDF compilation',
            '3.4x faster cold-start and 65% smaller APK footprint on Android',
            'Unified workspace for Word, Excel, PowerPoint, and CamScanner PDF',
          ],
          metricBadge: '$4.2M ARR RUN-RATE',
          speakerNotes: 'Open with our core speed advantage and local-first privacy architecture.',
          accentGradient: '',
        },
        {
          slideNumber: 2,
          layout: 'metrics',
          kicker: 'SLIDE 02 // UNIT ECONOMICS',
          title: 'Hyper-Efficient Growth & Retention',
          subtitle: 'Q4 cohort performance across mobile and desktop workspaces',
          bullets: [
            'Net Dollar Retention (NDR) reached 138% across enterprise seats',
            'Organic mobile APK distribution grew 210% quarter-over-quarter',
            'Gross margin expanded to 86% via on-device compute offloading',
          ],
          metricBadge: '138% NDR • 86% GM',
          speakerNotes: 'Highlight how local on-device document processing keeps server costs near zero.',
          accentGradient: '',
        },
      ],
    }),
  },
  {
    id: 'tpl-nda-pdf',
    title: 'Mutual NDA & Services Contract',
    badge: 'PDF',
    category: 'pdf',
    desc: 'Legal agreement with Key Terms, watermark & SHA-256 e-Sign',
    buildFile: () => ({
      id: `tpl-nda-${Date.now()}`,
      name: 'Mutual_NDA_Master_Contract.pdf',
      extension: 'PDF',
      category: 'pdf',
      sizeFormatted: '62.5 KB',
      sizeBytes: 64000,
      updatedAt: 'Template • Ready to edit',
      source: 'Local Storage',
      starred: true,
      openLatencyMs: 15,
      subtitle: '2 HD Scan Pages • Legal Contract Template',
      pdfData: {
        docId: 'NDA-2026-8841',
        pageCount: 2,
        isSigned: true,
        signerName: 'Fardin • Authorized Signatory',
        signatureHash: '7f91c40e...29b8a11d',
        watermark: 'CONFIDENTIAL',
        pages: [
          {
            pageNumber: 1,
            title: 'MUTUAL NON-DISCLOSURE & SERVICES AGREEMENT',
            keyTerms: [
              { label: 'Disclosing Party', value: 'Folio Technologies Inc.' },
              { label: 'Receiving Party', value: 'Enterprise Partner LLC' },
              { label: 'Governing Law', value: 'International Commercial Arbitration' },
              { label: 'Term Duration', value: '36 Months from Execution' },
            ],
            clauses: [
              {
                heading: '1. Definition of Confidential Information',
                text: 'All proprietary source code, product specifications, financial models, and customer data disclosed between the parties shall be strictly protected.',
                highlighted: ' [Protected under AES-256 & Fiduciary Duty]',
              },
              {
                heading: '2. Obligations of Receiving Party',
                text: 'The Receiving Party shall restrict access strictly to authorized personnel who have executed binding confidentiality covenants.',
              },
            ],
          },
          {
            pageNumber: 2,
            title: 'SCHEDULE A — INTELLECTUAL PROPERTY & EXECUTION',
            clauses: [
              {
                heading: '3. Ownership of Deliverables',
                text: 'All pre-existing intellectual property remains the sole property of its respective creator. Custom deliverables vest upon full invoice settlement.',
              },
              {
                heading: '4. Cryptographic Execution',
                text: 'This agreement may be executed via cryptographic SHA-256 digital stamp with full legal effect.',
                highlighted: ' [Digital Signature Verified]',
              },
            ],
          },
        ],
      },
    }),
  },
];

