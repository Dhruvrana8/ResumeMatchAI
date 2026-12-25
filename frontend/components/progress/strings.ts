export const progressStrings = {
  step: (current: number, total: number) => `Step ${current} of ${total}`,
  percent: (percent: number) => `${percent}%`,
  completed: "Completed",
  inProgress: "In progress",
  failed: "Failed",
  pending: "Not started",
  retry: "Try again",
};
