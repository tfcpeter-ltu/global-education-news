// This lower bound predates this site's creation. The displayed start date is
// discovered from the first recorded session, never assumed from this bound.
export const HISTORY_START = '2015-08-14';

async function countryRows(runReport, dateRanges) {
  const rows = [];
  let expectedRows;
  do {
    const report = await runReport({
      dateRanges, dimensions: [{ name: 'country' }, { name: 'countryId' }], metrics: [{ name: 'sessions' }],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }, { dimension: { dimensionName: 'country' } }],
      limit: 10000, offset: rows.length
    });
    expectedRows = Number(report.rowCount || 0);
    if (!report.rows?.length && rows.length < expectedRows) throw new Error('Incomplete GA4 country report.');
    rows.push(...(report.rows || []));
  } while (rows.length < expectedRows);
  return rows.map(row => ({
    mapName: row.dimensionValues?.[0]?.value || '(not set)', countryCode: row.dimensionValues?.[1]?.value || '',
    sessions: Number(row.metricValues?.[0]?.value || 0)
  }));
}

export async function updateAnnualArchive(runReport, previous, { startDate, endDate, timeZone, now }) {
  if (previous && (previous.schemaVersion !== 1 || previous.timeZone !== timeZone || previous.firstDataDate !== startDate)) {
    throw new Error('Annual archive metadata changed; preserve the archive and investigate.');
  }
  const years = structuredClone(previous?.years || {});
  const currentYear = Number(endDate.slice(0, 4));
  for (let year = Number(startDate.slice(0, 4)); year <= currentYear; year++) {
    const old = years[year];
    if (old?.status === 'final') continue;
    const from = year === Number(startDate.slice(0, 4)) ? startDate : `${year}-01-01`;
    const to = year === currentYear ? endDate : `${year}-12-31`;
    const dateRanges = [{ startDate: from, endDate: to }];
    const report = await runReport({ dateRanges, metrics: [{ name: 'sessions' }, { name: 'totalUsers' }, { name: 'screenPageViews' }] });
    const totalSessions = Number(report.rows?.[0]?.metricValues?.[0]?.value || 0);
    if (old?.totalSessions > 0 && totalSessions === 0) throw new Error(`Refusing to replace saved ${year} traffic with an empty report.`);
    const final = year < currentYear && endDate >= `${year + 1}-01-07`;
    years[year] = {
      year, startDate: from, endDate: to, status: final ? 'final' : year < currentYear ? 'closing' : 'open',
      updatedAt: now.toISOString(), ...(final ? { finalizedAt: now.toISOString() } : {}),
      totalSessions, totalUsers: Number(report.rows?.[0]?.metricValues?.[1]?.value || 0),
      views: Number(report.rows?.[0]?.metricValues?.[2]?.value || 0),
      countries: await countryRows(runReport, dateRanges)
    };
  }
  const totals = { totalSessions: 0, views: 0, annualUserTotal: 0 };
  const countries = new Map();
  for (const year of Object.values(years)) {
    totals.totalSessions += year.totalSessions;
    totals.views += year.views;
    totals.annualUserTotal += year.totalUsers;
    for (const country of year.countries) {
      const key = country.countryCode || country.mapName;
      const combined = countries.get(key) || { ...country, sessions: 0 };
      combined.sessions += country.sessions;
      countries.set(key, combined);
    }
  }
  return {
    archive: { schemaVersion: 1, source: 'GA4', firstDataDate: startDate, timeZone, updatedAt: now.toISOString(),
      userCountNote: 'Yearly users are unique within each year only; adding them does not produce cross-year unique users.', years },
    ...totals, countries: [...countries.values()].sort((a, b) => b.sessions - a.sessions || a.mapName.localeCompare(b.mapName))
  };
}

export async function buildReadershipSummary(runReport, now = new Date(), previousArchive = null) {
  const articleReport = await runReport({
    dateRanges: [{ startDate: '6daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'pageTitle' }, { name: 'pagePath' }],
    metrics: [{ name: 'screenPageViews' }],
    dimensionFilter: { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'BEGINS_WITH', value: '/news/' } } },
    orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 5
  });
  const firstReport = previousArchive ? null : await runReport({
    dateRanges: [{ startDate: HISTORY_START, endDate: 'today' }],
    dimensions: [{ name: 'date' }], metrics: [{ name: 'sessions' }],
    orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 1
  });
  const first = firstReport?.rows?.[0]?.dimensionValues?.[0]?.value;
  const startDate = previousArchive?.firstDataDate || (/^\d{8}$/.test(first || '') ? `${first.slice(0, 4)}-${first.slice(4, 6)}-${first.slice(6)}` : null);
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
  let totalReport;
  try {
    totalReport = await runReport({ dateRanges, metrics: [{ name: 'sessions' }, { name: 'totalUsers' }] });
  } catch (error) {
    if (!previousArchive?.timeZone) throw error;
    // A failed historic query must not erase saved annual traffic. Fresh annual
    // queries below still must succeed; cross-year unique users remain unknown.
  }
  const timeZone = totalReport?.metadata?.timeZone || previousArchive?.timeZone;
  if (!timeZone) throw new Error('GA4 report time zone is missing; cannot label the cumulative date range.');
  const endDate = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const annual = await updateAnnualArchive(runReport, previousArchive, { startDate, endDate, timeZone, now });
  const totalSessions = annual.totalSessions;
  const allTimeSessions = totalReport ? Number(totalReport.rows?.[0]?.metricValues?.[0]?.value || 0) : null;
  const totalUsers = allTimeSessions !== null && allTimeSessions >= totalSessions ? Number(totalReport.rows?.[0]?.metricValues?.[1]?.value || 0) : null;
  const regionNames = new Intl.DisplayNames(['zh-Hant'], { type: 'region' });
  const countries = annual.countries.map(({ mapName: rawName, countryCode, sessions }) => {
    const name = countryCode === 'TW' ? '台灣' : /^[A-Z]{2}$/.test(countryCode) ? regionNames.of(countryCode) : '未識別地區';
    return { name, mapName: rawName, countryCode, sessions, share: totalSessions > 0 ? Number((sessions / totalSessions * 100).toFixed(1)) : 0 };
  });
  return { ...summary, status: 'ready', audienceDisplay: 'ready', endDate, timeZone, totalSessions, totalUsers, countries,
    aggregation: 'archived-years-plus-current-year', totalViews: annual.views,
    uniqueUsersStatus: totalUsers === null ? 'unavailable' : 'ga4-full-period',
    annualArchive: annual.archive };
}
