export const commonStrings = {
  brand: "ResumeMatchAI",
  theme: {
    trigger: (preference: string) => `Theme: ${preference}`,
    menuLabel: "Theme",
    light: "Light",
    dark: "Dark",
    system: "System",
  },
  nav: {
    notifications: (count: number) => `Notifications, ${count} unread`,
    userMenu: "Open user menu",
    profile: "Profile",
    settings: "Settings",
    logout: "Log out",
    userName: "John Doe",
    userEmail: "john.doe@example.com",
    userInitials: "JD",
  },
};
