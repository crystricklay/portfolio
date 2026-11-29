import type { Hive } from './types';

/** Chronological by first tier start. Source: SPEC 7.1 (LinkedIn dates win over the résumé). */
export const hives: Hive[] = [
  {
    slug: 'khnure',
    type: 'university',
    name: 'Kharkiv National University of Radio Electronics',
    shortName: 'KhNURE',
    monogram: 'KN',
    location: 'Kharkiv, Ukraine',
    summary: "Bachelor's degree in Software Engineering, including a university internship as Scrum Master.",
    tiers: [
      {
        title: 'B.Sc. Software Engineering',
        start: '2018-09',
        end: '2022-07',
        frames: ['Completed the four-year Software Engineering programme', 'Earned C# (Basic) certification from HackerRank'],
      },
      {
        title: 'Scrum Master — university internship',
        start: '2021-09',
        end: '2022-01',
        frames: [
          'Planned and facilitated sprint planning, daily stand-ups and retrospectives for a student team',
          'Improved task distribution and estimation, tracked progress and removed blockers',
          'Documented requirements and processes and ran communication with the client',
        ],
      },
    ],
    skills: ['scrum', 'requirements', 'csharp', 'dotnet'],
  },
  {
    slug: 'onereach',
    type: 'company',
    name: 'OneReach.ai',
    monogram: 'OR',
    context: 'Conversational AI platform',
    location: 'Kyiv, Ukraine · on-site',
    summary: 'Solutions developer in an international team building and running voice and chat bots for customer service.',
    tiers: [
      {
        title: 'Solutions Developer',
        start: '2022-06',
        end: '2023-06',
        frames: [
          'Supported and extended voice bots and chatbots for customer service',
          'Designed and structured databases using SQL',
          'Created, configured and maintained APIs',
          'Built diagrams and visualizations for data analysis',
        ],
      },
    ],
    skills: ['conversational-ai', 'sql', 'rest-api', 'solution-design', 'data-viz', 'usability', 'ai'],
  },
  {
    slug: 'kpi',
    type: 'university',
    name: 'Igor Sikorsky Kyiv Polytechnic Institute',
    shortName: 'Igor Sikorsky KPI',
    monogram: 'KPI',
    location: 'Kyiv, Ukraine',
    summary: "Master's programme in Computer Science — coursework and exams completed, thesis remaining.",
    tiers: [
      {
        title: 'M.Sc. Computer Science',
        start: '2022-09',
        frames: ['Completed all master’s coursework and exams'],
      },
    ],
    skills: ['csharp', 'dotnet', 'sql'],
  },
  {
    slug: 'archysoft',
    type: 'company',
    name: 'Archysoft',
    monogram: 'AS',
    context: 'Software development company',
    location: 'Kyiv, Ukraine · remote',
    summary: 'Full-stack low-code developer combining low-code platforms with backend development and integrations to ship web apps and AI products.',
    tiers: [
      {
        title: 'Full-stack Low-code Developer',
        start: '2023-09',
        end: '2024-09',
        frames: [
          'AI-powered lead search across about 40 million data points',
          'Micro-learning platform with AI integration for video, audio, image and text',
          'Full development cycle of a New York real-estate search platform with Stripe payments',
          'Optimized and extended a pet-search platform operating in three European countries',
        ],
      },
    ],
    skills: ['bubble', 'ai', 'stripe', 'rest-api', 'javascript', 'git'],
  },
  {
    slug: 'upwork',
    type: 'company',
    name: 'Freelance (Upwork)',
    shortName: 'Upwork',
    monogram: 'UP',
    location: 'Remote',
    summary: 'Freelance IT consultant: 9 contracts and about 500 hours in web development, automation and API integrations.',
    tiers: [
      {
        title: 'Freelance IT Consultant',
        start: '2024-01',
        end: '2024-07',
        frames: [
          'Completed 9 contracts (about 500 hours) with strong client feedback',
          'Live-video storage and playback built on AWS S3',
          'AI-based learning platform: backend logic and API integrations',
          'Performance fixes for existing web applications',
          'Notification system for a rental-property platform',
        ],
      },
    ],
    skills: ['aws-s3', 'rest-api', 'javascript', 'automation', 'git', 'ai'],
  },
  {
    slug: 'vanylven',
    type: 'company',
    name: 'Vanylven kommune',
    monogram: 'VK',
    context: 'Norwegian municipality',
    location: 'Fiskå, Norway · on-site',
    summary: 'Kept the municipality’s IT infrastructure stable and secure: user support, identity and access, and device management.',
    tiers: [
      {
        title: 'IT Operations & Support Specialist (IKT, part-time)',
        start: '2025-02',
        end: '2026-08',
        frames: [
          'User support for local IT systems and networks',
          'Set up and maintained workstations, user accounts and access control',
          'Administered Microsoft 365 and rolled out security policies',
          'Managed identity and access in Entra ID',
          'Device management and compliance with Microsoft Intune',
        ],
      },
    ],
    skills: ['m365', 'intune', 'entra-id', 'security-policies', 'networking', 'windows-clients', 'cisco-rooms', 'pureservice'],
  },
  {
    slug: 'veni',
    type: 'company',
    name: 'Veni',
    monogram: 'VE',
    context: 'Norwegian tech consultancy — Microsoft cloud, low-code & AI',
    location: 'Stavanger, Norway · on-site',
    summary: 'IT consultant building business apps, automations and AI agents on Microsoft 365, Power Platform and Azure.',
    draft: true,
    tiers: [
      {
        title: 'IT Consultant',
        start: '2026-09',
        frames: [
          'Builds business apps and workflow automation with Power Apps and Power Automate on top of Microsoft 365',
          'Designs and ships AI agents in Copilot Studio, grounded in organizational data',
          'Prototypes and deploys generative AI solutions on Azure AI Foundry',
          'Helps clients adopt and govern Microsoft 365',
        ],
      },
    ],
    skills: ['m365', 'power-apps', 'power-automate', 'copilot-studio', 'ai-foundry', 'azure', 'ai', 'automation'],
  },
];
