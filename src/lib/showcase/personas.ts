import { DEMO_PROFILE } from "@/lib/demo/demo-data";
import type { Profile } from "@/lib/types";

/**
 * FICTIONAL sample profiles for the public landing page. They are labelled as
 * samples wherever they appear. Institutions and employers are deliberately
 * named "Sample …" so nobody mistakes them for real people.
 */

const blank: Profile = {
  id: "sample",
  full_name: null,
  headline: null,
  location: null,
  linkedin_url: null,
  github_url: null,
  portfolio_url: null,
  education: [],
  experience: [],
  projects: [],
  skills: [],
  achievements: [],
  interests: [],
  target_roles: [],
  preferred_industries: [],
  preferred_stages: [],
  preferred_locations: [],
  preferred_company_sizes: [],
  resume_path: null,
  resume_text: null,
  resume_uploaded_at: null,
  field_sources: {},
  onboarding_step: 4,
  onboarding_completed_at: null,
  is_demo: true,
  created_at: "",
  updated_at: "",
} as unknown as Profile;

export type SamplePersona = { key: string; label: string; role: string; profile: Profile };

export const SAMPLE_PERSONAS: SamplePersona[] = [
  {
    key: "riya",
    label: "Riya",
    role: "Full-stack student",
    // The same fictional profile the demo account uses, so the demo continues this story.
    profile: { ...blank, ...DEMO_PROFILE, id: "sample-riya" } as unknown as Profile,
  },
  {
    key: "asha",
    label: "Asha",
    role: "ML engineer",
    profile: {
      ...blank,
      id: "sample-asha",
      full_name: "Asha Rao",
      headline: "ML engineer working on speech and Indian-language NLP",
      location: "Bengaluru, Karnataka",
      skills: ["Python", "PyTorch", "NLP", "Speech recognition", "LLMs"],
      interests: ["Indic languages", "open source"],
      target_roles: ["ML Engineer"],
      preferred_industries: ["Artificial Intelligence"],
      preferred_locations: ["Bengaluru"],
      education: [{ institution: "Sample College of Engineering", degree: "B.Tech", field: "Computer Science", start: "2019", end: "2023", grade: "" }],
      experience: [
        {
          company: "Sample Voice Labs",
          role: "ML Engineering Intern",
          start: "2022",
          end: "2023",
          summary: "Fine-tuned transformer models for Hindi speech recognition using PyTorch.",
        },
      ],
      projects: [{ name: "Bhasha ASR", description: "Speech-to-text for Hindi and Kannada using deep learning.", tech: ["pytorch", "nlp"], url: null }],
    },
  },
  {
    key: "divya",
    label: "Divya",
    role: "Aerospace engineer",
    profile: {
      ...blank,
      id: "sample-divya",
      full_name: "Divya Iyer",
      headline: "Aerospace engineer focused on propulsion and CFD",
      location: "Chennai, Tamil Nadu",
      skills: ["SolidWorks", "ANSYS", "CFD", "Propulsion", "Python"],
      interests: ["Space tech"],
      target_roles: ["Propulsion Engineer"],
      preferred_industries: ["Spacetech"],
      preferred_locations: ["Chennai", "Hyderabad"],
      education: [{ institution: "Sample Institute of Aeronautics", degree: "B.Tech", field: "Aerospace Engineering", start: "2020", end: "2024", grade: "" }],
      projects: [
        { name: "Student rocketry team", description: "Designed and tested a solid-fuel rocket motor casing.", tech: ["solidworks", "ansys"], url: null },
      ],
    },
  },
];
