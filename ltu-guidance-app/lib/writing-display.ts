// Store timestamps in UTC; present every version consistently in Taiwan time.
export function formatWritingTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "日期待確認";
  return (
    new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date) + "（台灣時間）"
  );
}

export function writingTextFile(name: string, body: string) {
  return {
    name: name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").slice(0, 180),
    blob: new Blob(["\uFEFF", body], { type: "text/plain;charset=utf-8" }),
  };
}
