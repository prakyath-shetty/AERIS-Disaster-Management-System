const reportTracker = new Map<
  string,
  number[]
>();

export const canReportIncident = (
  ip: string
) => {
  const now = Date.now();

  const fiveMinutesAgo =
    now - 5 * 60 * 1000;

  const reports =
    reportTracker.get(ip) || [];

  const recentReports =
    reports.filter(
      (time) =>
        time > fiveMinutesAgo
    );

  if (recentReports.length >= 3) {
    return false;
  }

  recentReports.push(now);

  reportTracker.set(
    ip,
    recentReports
  );

  return true;
};