// This lower bound predates this site's creation. The displayed start date is
// discovered from the first recorded session, never assumed from this bound.
export const HISTORY_START = '2015-08-14';

export async function buildReadershipSummary(runReport, now = new Date()) {
  const articleReport = await runReport({
    dateRanges: [{ startDate: '6daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'pageTitle' }, { name: 'pagePath' }],
    metrics: [{ name: 'screenPageViews' }],
    dimensionFilter: { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'BEGINS_WITH', value: '/news/' } } },
    orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 5
  });
  const firstReport = await runReport({
    dateRanges: [{ startDate: HISTORY_START, endDate: 'today' }],
    dimensions: [{ name: 'date' }], metrics: [{ name: 'sessions' }],
    orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 1
  });
  const first = firstReport.rows?.[0]?.dimensionValues?.[0]?.value;
  const startDate = /^\d{8}$/.test(first || '') ? `${first.slice(0, 4)}-${first.slice(4, 6)}-${first.slice(6)}` : null;
  const summary = {
    status: 'pending', updatedAt: now.toISOString(), period: 'all-time',
    articlePeriod: 'rolling-7-days', audiencePeriod: 'all-time',
    audienceDisplay: 'pending', startDate, endDate: null, timeZone: null,
    totalSessions: 0, totalUsers: 0,
    popularArticles: (articleReport.rows || []).map(row => ({
      title: (row.dimensionValues?.[0]?.value || '').replace(/\s*[｜|]\s*Global Education News.*$/i, '').trim(),
      path: row.dimensionValues?.[1]?.value || '#', views: Number(row.metricValues?.[0]?.value || 0)
    })), countries: []
  };
  if (!startDate) return summary;
  const dateRanges = [{ startDate, endDate: 'today' }];
  const totalReport = await runReport({ dateRanges, metrics: [{ name: 'sessions' }, { name: 'totalUsers' }] });
  const timeZone = totalReport.metadata?.timeZone;
  if (!timeZone) throw new Error('GA4 report time zone is missing; cannot label the cumulative date range.');
  const endDate = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const totalSessions = Number(totalReport.rows?.[0]?.metricValues?.[0]?.value || 0);
  const totalUsers = Number(totalReport.rows?.[0]?.metricValues?.[1]?.value || 0);
  const countryRows = [];
  let expectedRows;
  do {
    const report = await runReport({
      dateRanges, dimensions: [{ name: 'country' }, { name: 'countryId' }], metrics: [{ name: 'sessions' }],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }, { dimension: { dimensionName: 'country' } }],
      limit: 10000, offset: countryRows.length
    });
    expectedRows = Number(report.rowCount || 0);
    if (!report.rows?.length && countryRows.length < expectedRows) throw new Error('Incomplete GA4 country report.');
    countryRows.push(...(report.rows || []));
  } while (countryRows.length < expectedRows);
  const regionNames = new Intl.DisplayNames(['zh-Hant'], { type: 'region' });
  const countries = countryRows.map(row => {
    const rawName = row.dimensionValues?.[0]?.value || '(not set)';
    const countryCode = row.dimensionValues?.[1]?.value || '';
    const sessions = Number(row.metricValues?.[0]?.value || 0);
    const name = countryCode === 'TW' ? '台灣' : /^[A-Z]{2}$/.test(countryCode) ? regionNames.of(countryCode) : '未識別地區';
    return { name, mapName: rawName, countryCode, sessions, share: totalSessions > 0 ? Number((sessions / totalSessions * 100).toFixed(1)) : 0 };
  });
  return { ...summary, status: 'ready', audienceDisplay: 'ready', endDate, timeZone, totalSessions, totalUsers, countries };
}
