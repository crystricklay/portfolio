import type { Profile } from './types';

export const profile: Profile = {
  name: 'Vladyslav Nenchyn',
  role: 'Software Developer',
  location: 'Norway',
  photo: '/images/vladyslav.webp',
  // Draft — awaiting the owner's review (SPEC 7.1).
  bio:
    'Software developer with 3+ years of experience across .NET, full-stack web apps, low-code and AI solutions, and IT infrastructure. ' +
    'Today I build business apps, automations and AI agents on the Microsoft cloud — Power Platform, Copilot Studio and Azure AI Foundry — ' +
    'backed by hands-on Microsoft 365, Intune and Entra ID operations experience.',
  email: 'vladyslav.nenchyn@gmail.com',
  socials: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/vladyslav-nenchyn/' },
    // TODO(content): owner approved both links; URLs not provided yet.
    { label: 'GitHub', href: null },
    { label: 'Upwork', href: null },
  ],
  // TODO(content): owner will upload a redacted public CV later.
  cvPath: null,
  languages: [
    { name: 'Norwegian', level: 'Fluent' },
    { name: 'English', level: 'Fluent' },
    { name: 'Ukrainian', level: 'Native' },
    { name: 'Russian', level: 'Native' },
  ],
  certifications: [
    { name: 'C# (Basic)', issuer: 'HackerRank', date: '2022-07' },
    {
      name: 'Foundations of Project Management & Project Initiation',
      issuer: 'Google',
      date: '2022-05',
    },
  ],
};
