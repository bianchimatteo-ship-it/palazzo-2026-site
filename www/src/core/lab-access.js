const none = Object.freeze({ enabled: false, allowed: false, user: null, reason: null, checkedFor: null });
export const labAccess = () => none;
export const onLabAccess = () => () => {};
export async function refreshLabAccess() { return none; }
