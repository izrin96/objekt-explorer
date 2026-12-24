/** Waits for a loader's read only while rendering on the server; in the browser the page opens at once on its own placeholders. */
export async function awaitOnServer(read: Promise<unknown>) {
  if (import.meta.env.SSR) await read;
}
