// Temporary handoff to the extension tab. No page content goes to disk.
export async function openTool(payload) {
  const id = crypto.randomUUID()
  try { await chrome.storage.session.set({[id]:payload}) }
  catch { await chrome.storage.session.set({[id]:{error:'This capture is too large. Try a smaller page or window.'}}) }
  try {
    await chrome.tabs.create({url:chrome.runtime.getURL('index.html#'+id)})
  } catch (e) {
    await chrome.storage.session.remove(id)
    throw e
  }
}
