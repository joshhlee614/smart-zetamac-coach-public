import { Session, WeaknessAnalysis, Problem } from '../types/models';
import { classifyProblem } from './DataService';

export function analyzeWeaknesses(sessions: Session[]): WeaknessAnalysis {
  const operationStats: Record<string, { totalLatency: number; count: number }> = {};
  
  for (const session of sessions) {
    for (const problem of session.problems) {
      const operation = classifyProblem(problem.question);
      if (!operation) continue;
      
      if (!operationStats[operation]) {
        operationStats[operation] = { totalLatency: 0, count: 0 };
      }
      
      operationStats[operation].totalLatency += problem.latency;
      operationStats[operation].count += 1;
    }
  }
  
  const problemAreas = Object.entries(operationStats).map(([operation, stats]) => ({
    operation,
    avgLatency: Math.round(stats.totalLatency / stats.count),
    count: stats.count
  }));
  
  problemAreas.sort((a, b) => b.avgLatency - a.avgLatency);
  
  const slowestOperation = problemAreas[0]?.operation || 'none';
  const avgLatency = problemAreas[0]?.avgLatency || 0;
  
  return {
    slowestOperation,
    avgLatency,
    problemAreas
  };
}

export function analyzeSessionTrends(sessions: Session[]): {
  scoreImprovement: boolean;
  avgScoreChange: number;
  recentAvgScore: number;
} {
  if (sessions.length < 2) {
    return {
      scoreImprovement: false,
      avgScoreChange: 0,
      recentAvgScore: sessions[0]?.score || 0
    };
  }
  
  const sortedSessions = [...sessions].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  
  const firstHalf = sortedSessions.slice(0, Math.floor(sortedSessions.length / 2));
  const secondHalf = sortedSessions.slice(Math.floor(sortedSessions.length / 2));
  
  const firstHalfAvg = firstHalf.reduce((sum, s) => sum + s.score, 0) / firstHalf.length;
  const secondHalfAvg = secondHalf.reduce((sum, s) => sum + s.score, 0) / secondHalf.length;
  
  const recentSessions = sortedSessions.slice(-5);
  const recentAvgScore = recentSessions.reduce((sum, s) => sum + s.score, 0) / recentSessions.length;
  
  return {
    scoreImprovement: secondHalfAvg > firstHalfAvg,
    avgScoreChange: Math.round(secondHalfAvg - firstHalfAvg),
    recentAvgScore: Math.round(recentAvgScore)
  };
}