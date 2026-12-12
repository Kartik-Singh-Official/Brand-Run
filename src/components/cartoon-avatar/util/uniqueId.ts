let counter = 0;

export function uniqueId(prefix = 'ca_'): string {
  counter += 1;
  return `${prefix}${counter}`;
}
