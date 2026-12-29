import {openTool} from './handoff.mjs'
import {readTables} from './read.mjs'
chrome.action.onClicked.addListener(async tab=>{
  let payload
  try {
    const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:readTables})
    payload=result || {error:'Table capture failed. Try a smaller page.'}
  } catch { payload={error:'Open a standard web page containing an HTML table and click Grid to Sheet again.'} }
  await openTool(payload)
})
