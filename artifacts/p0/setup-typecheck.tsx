import Database from 'better-sqlite3';
import { Text } from 'ink';
import type { ReactElement } from 'react';

export function setupTypes(db: Database.Database): ReactElement {
  const statement: Database.Statement = db.prepare('SELECT 1');
  return <Text>{String(statement.get())}</Text>;
}
