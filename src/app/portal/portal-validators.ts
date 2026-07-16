export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function isValidDni(dni: string): boolean {
  return /^\d{8}$/.test(dni.replace(/\D/g, ''));
}

export function isValidRuc(ruc: string): boolean {
  return /^\d{11}$/.test(ruc.replace(/\D/g, ''));
}

export function isValidPeruPhone(phone: string): boolean {
  if (!phone.trim()) {
    return true;
  }
  return /^9\d{8}$/.test(phone.replace(/\D/g, ''));
}

export function isStrongEnoughPassword(password: string): boolean {
  return password.length >= 6;
}

export function passwordsMatch(password: string, confirm: string): boolean {
  return password === confirm;
}
