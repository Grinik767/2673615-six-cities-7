export function normalizeEmail(email: string): string {
  const domainStart = email.lastIndexOf('@') + 1;
  return email.slice(0, domainStart) + email.slice(domainStart).toLowerCase();
}
