import type { Skill } from './types';

export const skills: Skill[] = [
  // Microsoft cloud & low-code
  { id: 'm365', name: 'Microsoft 365', category: 'platform' },
  { id: 'power-apps', name: 'Power Apps', category: 'platform' },
  { id: 'power-automate', name: 'Power Automate', category: 'platform' },
  { id: 'copilot-studio', name: 'Copilot Studio', category: 'platform' },
  { id: 'ai-foundry', name: 'Azure AI Foundry', category: 'platform' },
  { id: 'azure', name: 'Azure', category: 'platform' },
  { id: 'intune', name: 'Microsoft Intune', category: 'platform' },
  { id: 'entra-id', name: 'Entra ID', category: 'platform' },
  { id: 'bubble', name: 'Bubble.io', category: 'platform' },
  { id: 'aws-s3', name: 'AWS S3', category: 'platform' },
  // Languages & frameworks
  { id: 'csharp', name: 'C#', category: 'language' },
  { id: 'dotnet', name: '.NET', category: 'framework', icon: '/icons/dotnet.svg' },
  { id: 'javascript', name: 'JavaScript', category: 'language', icon: '/icons/javascript.svg' },
  { id: 'sql', name: 'SQL', category: 'language' },
  // Tools
  { id: 'rest-api', name: 'REST APIs', category: 'tool' },
  { id: 'git', name: 'Git', category: 'tool', icon: '/icons/git.svg' },
  { id: 'stripe', name: 'Stripe', category: 'tool', icon: '/icons/stripe.svg' },
  { id: 'pureservice', name: 'Pureservice', category: 'tool' },
  { id: 'cisco-rooms', name: 'Cisco meeting rooms', category: 'tool', icon: '/icons/cisco.svg' },
  // Practices
  { id: 'ai', name: 'Generative AI', category: 'practice' },
  { id: 'conversational-ai', name: 'Conversational AI', category: 'practice' },
  { id: 'automation', name: 'Automation', category: 'practice' },
  { id: 'solution-design', name: 'Solution design', category: 'practice' },
  { id: 'data-viz', name: 'Data visualization', category: 'practice' },
  { id: 'usability', name: 'Usability testing', category: 'practice' },
  { id: 'security-policies', name: 'Security policies', category: 'practice' },
  { id: 'networking', name: 'Networking', category: 'practice' },
  { id: 'windows-clients', name: 'Windows client management', category: 'practice' },
  { id: 'scrum', name: 'Scrum', category: 'practice' },
  { id: 'requirements', name: 'Requirements documentation', category: 'practice' },
];
