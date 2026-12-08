export const ROLE_LABELS = {
  customer: 'Customer',
  agent: 'Delivery Agent',
  admin: 'Administrator',
};

export function getInitials(name) {
  if (!name) return 'SP';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
