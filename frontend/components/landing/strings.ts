export const landingStrings = {
  header: { title: "Resume ATS Scanner" },
  hero: {
    title: "Optimize Your Resume",
    description:
      "Tailor your resume to any job description with AI-powered insights and ATS scoring.",
  },
  modes: {
    groupLabel: "Analysis type",
    score: "Resume ATS Score",
    compare: "Resume vs Job Description",
    createResume: "Create Resume",
  },
  estimateNote:
    "This score is an estimate. It does not guarantee selection by an employer.",
  upload: {
    title: "Upload Documents",
    resumeLabel: "Resume (PDF)",
    prompt: "Click to upload or drag and drop",
    dropNow: "Drop your PDF here",
    requirements: "PDF only, up to 5 MB",
    jobDescriptionLabel: "Job Description",
    jobDescriptionPlaceholder:
      "Paste the full job description here to compare keywords...",
    characters: (count: number) =>
      `${count.toLocaleString("en")} ${count === 1 ? "character" : "characters"}`,
    analyzing: "Analyzing...",
    analyzeCompare: "Analyze & Compare",
    analyzeScore: "Calculate Score",
    pdfOnly: "Only PDF resumes are supported.",
    tooLarge: "The resume is larger than 5 MB. Please choose a smaller PDF.",
    missingFile: "Please upload a resume first.",
    missingJobDescription: "Please enter a job description.",
    replaceHint: "Click or drop another PDF to replace it",
  },
  progress: {
    title: "Resume analysis",
    ready: "Your resume analysis is ready!",
    stages: {
      uploading: { label: "Upload", message: "Uploading your resume..." },
      extracting: {
        label: "Read resume",
        message: "Extracting resume content...",
      },
      organizing: {
        label: "Find sections",
        message: "Identifying the sections of your resume...",
      },
      analyzing: {
        label: "Analyze skills and experience",
        message: "Analyzing your skills and experience...",
      },
      rating: {
        label: "Rate the writing",
        message: "Rating impact, clarity and evidence...",
      },
      recommending: {
        label: "Write recommendations",
        message: "Generating personalized recommendations...",
      },
      scoring: {
        label: "Calculate score",
        message: "Calculating your ATS score...",
      },
      comparing: {
        label: "Compare with job description",
        message: "Comparing your resume with the job description...",
      },
    },
  },
  atsScore: {
    title: "ATS Score",
    outOf: "out of 100",
    good: "Strong",
    average: "Needs work",
    poor: "Weak",
    breakdown: "Score breakdown",
    improvements: "What to improve",
    strengths: "Strengths",
    personalInformation: "Personal information",
    keywords: "Keywords",
    technicalSkills: "Technical skills",
    softSkills: "Soft skills",
    experience: "Experience",
    education: "Education",
    projects: "Projects",
    certifications: "Certifications",
    notFound: "Not found",
  },
  jobMatch: {
    heading: "Analysis Results",
    title: "ATS Match Score",
    good: "Good Match",
    average: "Average",
    poor: "Poor Match",
    matchedCount: "Keywords matched",
    missingCount: "Keywords missing",
    formatting: "Formatting score",
    matched: "Matched Keywords",
    missing: "Missing Keywords",
    missingHint:
      "Add the ones that reflect your real experience, using the same wording.",
    none: "None",
  },
  profile: {
    heading: "Extracted Profile",
    noTechnicalSkills: "No technical skills extracted",
    noSoftSkills: "No soft skills extracted",
    unknown: "Unknown result format",
  },
  footer: {
    copyright: "© 2025 Resume ATS Scanner. All rights reserved.",
    connect: "Feel free to connect:",
    linkedin: "LinkedIn",
    github: "GitHub",
    email: "Email",
  },
};
