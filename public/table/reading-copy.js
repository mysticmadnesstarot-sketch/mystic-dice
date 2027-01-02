// Shared allowance copy. The server resets at midnight UTC; show that instant in the reader's time zone.
(function () {
  function resetLabel(b, now = new Date()) {
    if (b?.signin) return '';
    const next = new Date(now);
    next.setUTCHours(24, 0, 0, 0);
    const supplied = b?.resetAt ? new Date(b.resetAt) : next;
    const reset = Number.isFinite(+supplied) && supplied > now ? supplied : next;
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const day = reset.toDateString() === now.toDateString() ? 'today'
      : reset.toDateString() === tomorrow.toDateString() ? 'tomorrow'
      : reset.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return 'Resets ' + day + ' at ' + reset.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  function allowanceText(b, bonus = false, now = new Date()) {
    if (!b || !Number.isFinite(b.left) || !Number.isFinite(b.limit)) return 'Reading count unavailable. Refresh to check.';
    if (b.signin) return b.left > 0 ? 'One free AI reading to try.' : 'Create a free account for 3 AI readings a day.';
    if (bonus && b.left <= 0) return 'Daily AI reading limit reached. Unlock 3 more.';
    return b.left + ' of ' + b.limit + ' AI readings left · ' + resetLabel(b, now);
  }
  globalThis.mmReadingCopy = { resetLabel, allowanceText };
})();
