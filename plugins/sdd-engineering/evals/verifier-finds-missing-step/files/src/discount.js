export function applyDiscount(total, percent) {
  if (percent < 0) throw new RangeError('percent must not be below 0');
  return total - (total * percent) / 100;
}
