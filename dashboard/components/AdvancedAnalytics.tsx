import React from 'react';
import { Session, Problem } from '../utils/chartUtils';

interface OperationStats {
  operation: string;
  totalProblems: number;
  averageLatency: number;
  totalLatency: number;
  fastestTime: number;
  slowestTime: number;
}

interface AdvancedAnalyticsProps {
  sessions: Session[];
}

const AdvancedAnalytics: React.FC<AdvancedAnalyticsProps> = ({ sessions }) => {
  const analyzeOperationStats = (sessions: Session[]): OperationStats[] => {
    if (sessions.length === 0) {
      return [];
    }

    const operationData: Record<string, number[]> = {
      addition: [],
      subtraction: [],
      multiplication: [],
      division: []
    };

    // collect all problems from all sessions
    const allProblems = sessions.flatMap(session => session.problems);

    // categorize problems by operation type
    allProblems.forEach(problem => {
      let operation = 'unknown';
      if (problem.question.includes('+')) operation = 'addition';
      else if (problem.question.includes('-')) operation = 'subtraction';
      else if (problem.question.includes('×') || problem.question.includes('*')) operation = 'multiplication';
      else if (problem.question.includes('÷') || problem.question.includes('/')) operation = 'division';
      
      if (operationData[operation]) {
        operationData[operation].push(problem.latency);
      }
    });

    // calculate stats for each operation
    const stats: OperationStats[] = [];
    
    Object.entries(operationData).forEach(([operation, latencies]) => {
      if (latencies.length > 0) {
        const totalLatency = latencies.reduce((sum, l) => sum + l, 0);
        const averageLatency = totalLatency / latencies.length;
        
        stats.push({
          operation: operation.charAt(0).toUpperCase() + operation.slice(1),
          totalProblems: latencies.length,
          averageLatency: Math.round(averageLatency / 1000 * 10) / 10, // convert to seconds
          totalLatency: Math.round(totalLatency / 1000 * 10) / 10,
          fastestTime: Math.round(Math.min(...latencies) / 1000 * 10) / 10,
          slowestTime: Math.round(Math.max(...latencies) / 1000 * 10) / 10
        });
      }
    });

    // sort by average latency (slowest first)
    return stats.sort((a, b) => b.averageLatency - a.averageLatency);
  };

  const operationStats = analyzeOperationStats(sessions);
  const totalProblems = operationStats.reduce((sum, stat) => sum + stat.totalProblems, 0);

  if (operationStats.length === 0) {
    return (
      <div style={{ 
        backgroundColor: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        textAlign: 'center' as const
      }}>
        <h2 style={{ marginTop: 0, color: '#1976d2', marginBottom: '15px' }}>Operation Breakdown</h2>
        <div style={{ color: '#666', fontSize: '14px' }}>
          No problem data available. Complete some sessions to see detailed analytics by operation type.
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
      <h2 style={{ marginTop: 0, color: '#1976d2', marginBottom: '15px' }}>Operation Breakdown</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <div style={{ 
          fontSize: '14px', 
          color: '#666',
          textAlign: 'center' as const,
          marginBottom: '20px'
        }}>
          Analysis of {totalProblems} problems across {sessions.length} sessions
        </div>

        <div style={{ 
          display: 'grid', 
          gap: '15px'
        }}>
          {operationStats.map((stat, index) => (
            <div 
              key={stat.operation}
              style={{ 
                border: '1px solid #e0e0e0',
                borderRadius: '8px',
                padding: '16px',
                backgroundColor: index === 0 ? '#f8f9fa' : 'white'
              }}
            >
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                marginBottom: '12px'
              }}>
                <h3 style={{ 
                  margin: 0, 
                  color: '#1976d2',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}>
                  {stat.operation}
                  {index === 0 && (
                    <span style={{ 
                      fontSize: '12px',
                      color: '#f44336',
                      marginLeft: '8px',
                      fontWeight: 'normal'
                    }}>
                      NEEDS WORK
                    </span>
                  )}
                </h3>
                <div style={{ 
                  fontSize: '18px', 
                  fontWeight: 'bold', 
                  color: '#1976d2' 
                }}>
                  {stat.averageLatency}s
                </div>
              </div>
              
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(4, 1fr)', 
                gap: '12px',
                fontSize: '12px'
              }}>
                <div>
                  <div style={{ color: '#666', marginBottom: '2px' }}>Problems</div>
                  <div style={{ fontWeight: 'bold', color: '#333' }}>{stat.totalProblems}</div>
                </div>
                <div>
                  <div style={{ color: '#666', marginBottom: '2px' }}>Fastest</div>
                  <div style={{ fontWeight: 'bold', color: '#4caf50' }}>{stat.fastestTime}s</div>
                </div>
                <div>
                  <div style={{ color: '#666', marginBottom: '2px' }}>Slowest</div>
                  <div style={{ fontWeight: 'bold', color: '#f44336' }}>{stat.slowestTime}s</div>
                </div>
                <div>
                  <div style={{ color: '#666', marginBottom: '2px' }}>Total Time</div>
                  <div style={{ fontWeight: 'bold', color: '#333' }}>{stat.totalLatency}s</div>
                </div>
              </div>

              <div style={{ 
                marginTop: '12px',
                height: '4px',
                backgroundColor: '#e0e0e0',
                borderRadius: '2px',
                overflow: 'hidden'
              }}>
                <div style={{ 
                  height: '100%',
                  width: `${(stat.totalProblems / totalProblems) * 100}%`,
                  backgroundColor: '#1976d2',
                  borderRadius: '2px'
                }} />
              </div>
              <div style={{ 
                fontSize: '11px', 
                color: '#666', 
                marginTop: '4px',
                textAlign: 'right' as const
              }}>
                {Math.round((stat.totalProblems / totalProblems) * 100)}% of total problems
              </div>
            </div>
          ))}
        </div>

        <div style={{ 
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#e3f2fd',
          borderRadius: '8px',
          borderLeft: '4px solid #1976d2'
        }}>
          <p style={{ 
            fontSize: '12px',
            fontWeight: 'bold',
            color: '#1976d2',
            margin: '0 0 5px 0',
            textTransform: 'uppercase' as const
          }}>
            Performance Insight
          </p>
          <p style={{ 
            fontSize: '14px',
            color: '#333',
            margin: 0
          }}>
            {operationStats.length > 0 ? (
              operationStats[0].averageLatency > 3 ? 
                `Your ${operationStats[0].operation.toLowerCase()} is taking ${operationStats[0].averageLatency}s on average. Focus on ${operationStats[0].operation.toLowerCase()} drills to improve speed.` :
                `Great work! Your response times are well balanced across all operations. Keep practicing to maintain consistency.`
            ) : (
              'Complete more sessions to get detailed performance insights.'
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdvancedAnalytics;