export function getAuthErrorMessage(ctx: { response: Response; error: { message?: string } }): string {
  if (ctx.response.status === 429) {
    const retryAfter = Number(ctx.response.headers.get("X-Retry-After"));

    if (Number.isFinite(retryAfter) && retryAfter > 0) {
      const unit = retryAfter === 1 ? "second" : "seconds";
      return `Too many attempts. Try again in ${retryAfter} ${unit}.`;
    }

    return "Too many attempts. Please try again later.";
  }

  return ctx.error.message || "Something went wrong. Please try again.";
}