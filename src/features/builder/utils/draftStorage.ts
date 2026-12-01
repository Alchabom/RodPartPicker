// localStorage keys for the signed-out draft: its parts ({ rod: 'rod-12', … })
// and the questionnaire's reason for each part
export const DRAFT_KEY = 'rpp:build:v2'
export const NOTES_KEY = 'rpp:notes:v1'
// Fired on window after each write of the draft, so readers in this tab update
// (other tabs get the browser's storage event)
export const DRAFT_CHANGE_EVENT = 'rpp:draft-change'
