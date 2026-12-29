import {openTool} from './handoff.mjs'
import {installReader} from './read.mjs'
import {pickTables} from './picker.mjs'

export async function launch(tabId) {
  const target={tabId}
  try {
    await chrome.scripting.executeScript({target,func:installReader})
    await chrome.scripting.executeScript({target,func:pickTables})
  } catch {
    await openTool({error:'Open a normal website, then click Grid to Sheet on a page containing a table. Chrome settings, the Web Store and PDF viewers are unavailable.'})
  }
}
