export function sameRequestOrigin(req: Request) {
  try {
    const origin = new URL(req.headers.get("origin") || "");
    return (
      (origin.protocol === "https:" || origin.protocol === "http:") &&
      origin.host === req.headers.get("host")
    );
  } catch {
    return false;
  }
}
