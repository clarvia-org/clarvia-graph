export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startNotificationSweeper } = await import("@/lib/notify");
    startNotificationSweeper();
  }
}
