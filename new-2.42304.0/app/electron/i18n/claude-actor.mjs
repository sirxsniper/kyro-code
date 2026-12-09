// Copy carried over from Claude Desktop where "Claude" is the assistant doing the work ("Claude is working…",
// "Tell Claude what to change"): the source strings stay as shipped (the generated chunks and the fidelity tests
// hold them), and t() shows them with "DeepSeek" instead, which then follows the running core's assistant like the
// rest of the copy. One line is about the app itself and names it. Mentions of Claude the model or Claude Code
// (core taglines, workflow parity notes) are not listed and keep their wording.
export const CLAUDE_ACTOR = Object.freeze({
  "Claude thinks longer with Max effort and uses your limits faster than High.": "Kyro thinks longer with Max effort and uses your limits faster than High.",
  "Starts as Claude proposed": "Starts as Kyro proposed",
  "This task starts with the options Claude proposed. You can’t change them in this version of the desktop app.": "This task starts with the options Kyro proposed. You can’t change them in this version of the desktop app.",
  "Claude pauses so you can approve each action.": "Kyro pauses so you can approve each action.",
  "Claude handles permission decisions": "Kyro handles permission decisions",
  "Claude runs on its own and pauses to ask if anything looks unsafe.": "Kyro runs on its own and pauses to ask if anything looks unsafe.",
  "Claude never pauses, even for unsafe actions.": "Kyro never pauses, even for unsafe actions.",
  "Claude asks before using new tools or opening new sites.": "Kyro asks before using new tools or opening new sites.",
  "Unhide apps when Claude finishes": "Unhide apps when Kyro finishes",
  "Claude makes its changes in a separate copy of this repository, so your folder stays as it is.": "Kyro makes its changes in a separate copy of this repository, so your folder stays as it is.",
  "Claude is blocked in {count, plural, one {# session} other {# sessions}}": "Kyro is blocked in {count, plural, one {# session} other {# sessions}}",
  "Claude is blocked in {count, plural, one {# more session} other {# more sessions}}": "Kyro is blocked in {count, plural, one {# more session} other {# more sessions}}",
  "Claude is working — wait for the turn to finish": "Kyro is working — wait for the turn to finish",
  "You’re leaving Claude to visit an external link:": "You’re leaving OpenClaude Desktop to visit an external link:",
  "Tell Claude what to change": "Tell Kyro what to change",
  "It can’t be created from here. Ask Claude to create it.": "It can’t be created from here. Ask Kyro to create it.",
  "Couldn’t create {name}. You can select Create file again or ask Claude to create it.": "Couldn’t create {name}. You can select Create file again or ask Kyro to create it.",
  "Add {folder} to open this file. Claude can then use that folder in this session.": "Add {folder} to open this file. Kyro can then use that folder in this session.",
  "This file is outside this session’s folders. You can ask Claude to copy it into one of them, then download the copy.": "This file is outside this session’s folders. You can ask Kyro to copy it into one of them, then download the copy.",
  "Opens beside the chat. Claude can see and act on the page.": "Opens beside the chat. Kyro can see and act on the page.",
  "{n, plural, one {# more selected element was sent to Claude, not shown here} other {# more selected elements were sent to Claude, not shown here}}": "{n, plural, one {# more selected element was sent to Kyro, not shown here} other {# more selected elements were sent to Kyro, not shown here}}",
  "Sends Claude a screenshot plus the element’s HTML, styles, selector and any React component details.": "Sends Kyro a screenshot plus the element’s HTML, styles, selector and any React component details.",
  "Scroll through what Claude sent to allow it.": "Scroll through what Kyro sent to allow it.",
});
