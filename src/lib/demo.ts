const demoEmail = process.env.DEMO_USER_EMAIL?.toLowerCase() ?? "";

export const isDemoEmail = (email: string): boolean => {
  if (!email) return false;
  return email.toLowerCase() === demoEmail;
};
 