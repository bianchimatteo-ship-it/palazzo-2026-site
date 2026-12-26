// The mark of the accounts opened by the QA fixture of TEST (worker-qa.js). Who carries it plays like anybody else but never enters a ranking, its archive or its prizes. In production nobody has it: the list is always empty.
export const QA_MARK = 'qa-test';
export async function qaUsers(db) {
  const rows = await db.prepare('SELECT DISTINCT user_id AS id FROM entitlements WHERE source_token_hash = ?').bind(QA_MARK).all().catch(() => null);
  return new Set((rows?.results ?? []).map(row => row.id));
}
