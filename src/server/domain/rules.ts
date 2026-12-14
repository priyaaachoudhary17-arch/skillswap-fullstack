export function calculateRefund(credits: number, startsAt: Date, now = new Date()): number {
  if (!Number.isInteger(credits) || credits < 1 || credits > 5) throw new Error("INVALID_CREDIT_COST");
  const remaining = startsAt.getTime() - now.getTime();
  return remaining >= 2 * 60 * 60 * 1000 ? credits : Math.floor(credits / 2);
}
export function intervalsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}
export function canComplete(status: string, startsAt: Date, now = new Date()): boolean {
  return status === "BOOKED" && now.getTime() >= startsAt.getTime();
}
