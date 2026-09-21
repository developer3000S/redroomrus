export async function notifyOwner(data: { title: string; content: string }): Promise<boolean> {
  console.log(`[Notification to Owner] ${data.title}: ${data.content}`);
  return true;
}
