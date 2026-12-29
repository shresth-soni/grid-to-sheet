import {launch} from './launch.mjs'
import {openTool} from './handoff.mjs'

chrome.action.onClicked.addListener(tab=>launch(tab.id))
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id || !sender.tab || msg?.type!=='preview') return
  openTool(msg.data).then(()=>reply(true),()=>reply(false))
  return true
})
