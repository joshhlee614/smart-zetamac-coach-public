import React from 'react';
import { Session } from '../utils/chartUtils';

interface AnalysisResult {
  recentScore: number;
  bestScore: number;
  sessionCount: number;
  slowestOperation: string | null;
  recommendation: string;
}

interface RecommendationsPanelProps {
  sessions: Session[];
}

const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({ sessions }) => {
  const analyzeSessionStats = (sessions: Session[]): AnalysisResult | null => {
    if (sessions.length === 0) {
      return null;
    }

    const recentScore = sessions[0].score;
    const bestScore = Math.max(...sessions.map(s => s.score));
    const sessionCount = sessions.length;

    let slowestOperation = null;
    if (sessions[0].problems.length > 0) {
      const operationLatencies: Record<string, number[]> = {};
      
      for (const problem of sessions[0].problems) {
        let operation = 'unknown';
        if (problem.question.includes('+')) operation = 'addition';
        else if (problem.question.includes('-')) operation = 'subtraction';
        else if (problem.question.includes('×') || problem.question.includes('*')) operation = 'multiplication';
        else if (problem.question.includes('÷') || problem.question.includes('/')) operation = 'division';
        
        if (!operationLatencies[operation]) {
          operationLatencies[operation] = [];
        }
        operationLatencies[operation].push(problem.latency);
      }
      
      let maxAvgLatency = 0;
      for (const [op, latencies] of Object.entries(operationLatencies)) {
        const avgLatency = latencies.reduce((sum, l) => sum + l, 0) / latencies.length;
        if (avgLatency > maxAvgLatency) {
          maxAvgLatency = avgLatency;
          slowestOperation = op;
        }
      }
    }

    return {
      recentScore,
      bestScore,
      sessionCount,
      slowestOperation,
      recommendation: slowestOperation ? `Focus on ${slowestOperation} practice to improve your speed` : 'Keep practicing to improve your mental math skills!'
    };
  };

  const stats = analyzeSessionStats(sessions);

  if (!stats) {
    return (
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        textAlign: 'center' as const
      }}>
        <h2 style={{ marginTop: 0, color: '#1976d2', marginBottom: '15px' }}>Practice Tips</h2>
        <div style={{ color: '#666', fontSize: '14px' }}>
          No session data available. Start practicing to get personalized recommendations!
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      backgroundColor: 'white', 
      padding: '20px', 
      borderRadius: '8px', 
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)' 
    }}>
      <h2 style={{ marginTop: 0, color: '#1976d2', marginBottom: '15px' }}>Practice Tips</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(3, 1fr)', 
          gap: '15px',
          marginBottom: '20px'
        }}>
          <div style={{ textAlign: 'center' as const }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1976d2' }}>
              {stats.recentScore}
            </div>
            <div style={{ fontSize: '12px', color: '#666' }}>Recent Score</div>
          </div>
          <div style={{ textAlign: 'center' as const }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1976d2' }}>
              {stats.bestScore}
            </div>
            <div style={{ fontSize: '12px', color: '#666' }}>Best Score</div>
          </div>
          <div style={{ textAlign: 'center' as const }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1976d2' }}>
              {stats.sessionCount}
            </div>
            <div style={{ fontSize: '12px', color: '#666' }}>Sessions</div>
          </div>
        </div>

        {stats.slowestOperation && stats.slowestOperation !== 'unknown' && (
          <div style={{ 
            background: '#e3f2fd',
            borderRadius: '8px',
            padding: '15px',
            borderLeft: '4px solid #1976d2'
          }}>
            <p style={{ 
              fontSize: '12px',
              fontWeight: 'bold',
              color: '#1976d2',
              margin: '0 0 5px 0',
              textTransform: 'uppercase' as const
            }}>
              Practice Tip
            </p>
            <p style={{ 
              fontSize: '14px',
              color: '#333',
              margin: 0
            }}>
              {stats.recommendation}
            </p>
          </div>
        )}

        {(!stats.slowestOperation || stats.slowestOperation === 'unknown') && (
          <div style={{ 
            background: '#e3f2fd',
            borderRadius: '8px',
            padding: '15px',
            borderLeft: '4px solid #1976d2'
          }}>
            <p style={{ 
              fontSize: '12px',
              fontWeight: 'bold',
              color: '#1976d2',
              margin: '0 0 5px 0',
              textTransform: 'uppercase' as const
            }}>
              Practice Tip
            </p>
            <p style={{ 
              fontSize: '14px',
              color: '#333',
              margin: 0
            }}>
              {stats.recommendation}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecommendationsPanel;