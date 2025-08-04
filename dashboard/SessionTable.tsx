import React from 'react';
import { Session } from '../types/models';

interface SessionTableProps {
  sessions: Session[];
}

const SessionTable: React.FC<SessionTableProps> = ({ sessions }) => {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const calculateAvgLatency = (session: Session) => {
    if (session.problems.length === 0) return 0;
    const totalLatency = session.problems.reduce((sum, p) => sum + p.latency, 0);
    return Math.round(totalLatency / session.problems.length / 1000 * 10) / 10;
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
        <thead>
          <tr style={{ backgroundColor: '#f5f5f5' }}>
            <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Date</th>
            <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #ddd' }}>Score</th>
            <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #ddd' }}>Problems</th>
            <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #ddd' }}>Avg Time (s)</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((session, index) => (
            <tr key={session.id || index} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '12px' }}>{formatDate(session.timestamp)}</td>
              <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold' }}>
                {session.score}
              </td>
              <td style={{ padding: '12px', textAlign: 'center' }}>
                {session.problems.length}
              </td>
              <td style={{ padding: '12px', textAlign: 'center' }}>
                {calculateAvgLatency(session)}s
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {sessions.length === 0 && (
        <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
          <p>No sessions found. Play some games on Zetamac to see your history!</p>
        </div>
      )}
    </div>
  );
};

export default SessionTable;