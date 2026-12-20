const URI_CHARACTERS = /^(?:[a-z\d_.~:/?#[\]@!$&'()*+,;=-]|%[a-f\d]{2})+$/i;

export function isUri(value: unknown): boolean {
  if (typeof value !== 'string' || !URI_CHARACTERS.test(value) || /\s/.test(value)) {
    return false;
  }

  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}
