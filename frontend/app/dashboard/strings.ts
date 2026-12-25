export const dashboardStrings = {
  title: "Welcome back, John!",
  subtitle: "Here's your resume optimization dashboard",
  quickActions: "Quick Actions",
  recentActivity: "Recent Activity",
  stats: {
    resumes: { label: "Total Resumes", value: "12", change: "+2", note: "from last month" },
    score: { label: "Avg Match Score", value: "78%", change: "+5%", note: "improvement" },
    applications: { label: "Applications", value: "24", change: "+8", note: "this week" },
    interviews: { label: "Interviews", value: "6", change: "", note: "25% conversion rate" },
  },
  actions: {
    upload: {
      title: "Upload Resume",
      description: "Upload a new resume to get started with ATS analysis",
      button: "Upload Now",
    },
    analyze: {
      title: "ATS Analysis",
      description: "Get detailed ATS compatibility analysis for your resume",
      button: "Analyze",
    },
    match: {
      title: "Match to Job",
      description: "See how well your resume matches a job description",
      button: "Match",
    },
  },
  activity: {
    analyzed: {
      title: "Resume analyzed successfully",
      detail: "Software_Engineer_Resume.pdf scored 85% ATS compatibility",
      status: "High Match",
      time: "2 hours ago",
    },
    uploaded: {
      title: "New resume uploaded",
      detail: "Product_Manager_Resume.pdf",
      status: "Processing",
      time: "5 hours ago",
    },
    optimized: {
      title: "AI optimization completed",
      detail: "15 improvements suggested for your resume",
      status: "Action Required",
      time: "1 day ago",
    },
  },
};
