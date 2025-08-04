export interface Problem {
  question: string;
  answer: string;
  latency: number;
}

export interface Session {
  id: string;
  timestamp: Date;
  score: number;
  problems: Problem[];
}

export interface DailyStats {
  date: string; // YYYY-MM-DD format
  highScore: number;
  averageScore: number;
  attemptCount: number;
  totalProblems: number;
  averageLatency: number;
  sessions: Session[];
}

export interface ChartDataPoint {
  x: string;
  y: number;
}

export interface WeeklyTrend {
  scores: ChartDataPoint[];
  attempts: ChartDataPoint[];
  latency: ChartDataPoint[];
}

/**
 * formats date to YYYY-MM-DD string
 */
export const formatDateKey = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

/**
 * groups sessions by date and calculates daily statistics
 */
export const groupSessionsByDate = (sessions: Session[]): Map<string, DailyStats> => {
  const grouped = new Map<string, DailyStats>();
  
  if (sessions.length === 0) {
    return grouped;
  }
  
  sessions.forEach(session => {
    const dateKey = formatDateKey(session.timestamp);
    
    if (!grouped.has(dateKey)) {
      grouped.set(dateKey, {
        date: dateKey,
        highScore: session.score,
        averageScore: session.score,
        attemptCount: 1,
        totalProblems: session.problems.length,
        averageLatency: calculateAverageLatency(session.problems),
        sessions: [session]
      });
    } else {
      const existing = grouped.get(dateKey)!;
      existing.highScore = Math.max(existing.highScore, session.score);
      existing.attemptCount += 1;
      existing.totalProblems += session.problems.length;
      existing.sessions.push(session);
      
      // recalculate averages
      const allScores = existing.sessions.map(s => s.score);
      existing.averageScore = allScores.reduce((sum, score) => sum + score, 0) / allScores.length;
      
      const allProblems = existing.sessions.flatMap(s => s.problems);
      existing.averageLatency = calculateAverageLatency(allProblems);
    }
  });
  
  return grouped;
};

/**
 * calculates average latency from problems array
 */
export const calculateAverageLatency = (problems: Problem[]): number => {
  if (problems.length === 0) return 0;
  const totalLatency = problems.reduce((sum, p) => sum + p.latency, 0);
  return Math.round(totalLatency / problems.length / 1000 * 10) / 10;
};

/**
 * filters sessions to last N days from current date
 */
export const getLastNDaysData = (sessions: Session[], days: number = 7): Session[] => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  cutoffDate.setHours(0, 0, 0, 0);
  
  return sessions.filter(session => session.timestamp >= cutoffDate);
};

/**
 * generates chart data for last 7 days with proper date filling
 */
export const getLast7DaysChartData = (sessions: Session[]): WeeklyTrend => {
  const last7Days = getLastNDaysData(sessions, 7);
  const groupedData = groupSessionsByDate(last7Days);
  
  // create array of last 7 dates
  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    dates.push(formatDateKey(date));
  }
  
  const scores: ChartDataPoint[] = [];
  const attempts: ChartDataPoint[] = [];
  const latency: ChartDataPoint[] = [];
  
  dates.forEach(date => {
    const dayData = groupedData.get(date);
    const displayDate = formatDisplayDate(date);
    
    if (dayData) {
      scores.push({ x: displayDate, y: dayData.highScore });
      attempts.push({ x: displayDate, y: dayData.attemptCount });
      latency.push({ x: displayDate, y: dayData.averageLatency });
    } else {
      // fill missing days with zero values
      scores.push({ x: displayDate, y: 0 });
      attempts.push({ x: displayDate, y: 0 });
      latency.push({ x: displayDate, y: 0 });
    }
  });
  
  return { scores, attempts, latency };
};

/**
 * formats date string for display (MM/DD)
 */
export const formatDisplayDate = (dateString: string): string => {
  const date = new Date(dateString + 'T00:00:00');
  return `${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')}`;
};

/**
 * gets all-time statistics from sessions
 */
export const getAllTimeStats = (sessions: Session[]) => {
  if (sessions.length === 0) {
    return {
      totalSessions: 0,
      bestScore: 0,
      averageScore: 0,
      totalProblems: 0,
      averageLatency: 0,
      firstSessionDate: null,
      lastSessionDate: null
    };
  }
  
  const scores = sessions.map(s => s.score);
  const allProblems = sessions.flatMap(s => s.problems);
  const timestamps = sessions.map(s => s.timestamp);
  
  return {
    totalSessions: sessions.length,
    bestScore: Math.max(...scores),
    averageScore: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length * 10) / 10,
    totalProblems: allProblems.length,
    averageLatency: calculateAverageLatency(allProblems),
    firstSessionDate: new Date(Math.min(...timestamps.map(t => t.getTime()))),
    lastSessionDate: new Date(Math.max(...timestamps.map(t => t.getTime())))
  };
};

/**
 * prepares monthly aggregated data for all-time charts
 */
export const getMonthlyAggregatedData = (sessions: Session[]) => {
  const monthlyData = new Map<string, DailyStats>();
  
  sessions.forEach(session => {
    const monthKey = session.timestamp.toISOString().substring(0, 7); // YYYY-MM
    
    if (!monthlyData.has(monthKey)) {
      monthlyData.set(monthKey, {
        date: monthKey,
        highScore: session.score,
        averageScore: session.score,
        attemptCount: 1,
        totalProblems: session.problems.length,
        averageLatency: calculateAverageLatency(session.problems),
        sessions: [session]
      });
    } else {
      const existing = monthlyData.get(monthKey)!;
      existing.highScore = Math.max(existing.highScore, session.score);
      existing.attemptCount += 1;
      existing.totalProblems += session.problems.length;
      existing.sessions.push(session);
      
      // recalculate averages
      const allScores = existing.sessions.map(s => s.score);
      existing.averageScore = allScores.reduce((sum, score) => sum + score, 0) / allScores.length;
      
      const allProblems = existing.sessions.flatMap(s => s.problems);
      existing.averageLatency = calculateAverageLatency(allProblems);
    }
  });
  
  // convert to sorted array
  const sortedData = Array.from(monthlyData.values()).sort((a, b) => a.date.localeCompare(b.date));
  
  return sortedData.map(data => ({
    month: formatMonthDisplay(data.date),
    highScore: data.highScore,
    averageScore: Math.round(data.averageScore * 10) / 10,
    attemptCount: data.attemptCount,
    averageLatency: data.averageLatency
  }));
};

/**
 * formats month string for display (MMM YYYY)
 */
export const formatMonthDisplay = (monthString: string): string => {
  const date = new Date(monthString + '-01');
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

/**
 * calculates performance trends and recommendations
 */
export const calculatePerformanceTrends = (sessions: Session[]) => {
  if (sessions.length < 2) {
    return {
      scoreImprovement: 0,
      latencyImprovement: 0,
      consistencyScore: 0,
      trending: 'stable' as 'up' | 'down' | 'stable'
    };
  }
  
  // compare recent 5 sessions with previous 5 sessions
  const recentSessions = sessions.slice(0, Math.min(5, sessions.length));
  const previousSessions = sessions.slice(5, Math.min(10, sessions.length));
  
  if (previousSessions.length === 0) {
    return {
      scoreImprovement: 0,
      latencyImprovement: 0,
      consistencyScore: calculateConsistency(recentSessions),
      trending: 'stable' as 'up' | 'down' | 'stable'
    };
  }
  
  const recentAvgScore = recentSessions.reduce((sum, s) => sum + s.score, 0) / recentSessions.length;
  const previousAvgScore = previousSessions.reduce((sum, s) => sum + s.score, 0) / previousSessions.length;
  
  const recentProblems = recentSessions.flatMap(s => s.problems);
  const previousProblems = previousSessions.flatMap(s => s.problems);
  
  const recentAvgLatency = calculateAverageLatency(recentProblems);
  const previousAvgLatency = calculateAverageLatency(previousProblems);
  
  const scoreImprovement = ((recentAvgScore - previousAvgScore) / previousAvgScore) * 100;
  const latencyImprovement = ((previousAvgLatency - recentAvgLatency) / previousAvgLatency) * 100;
  
  let trending: 'up' | 'down' | 'stable' = 'stable';
  if (scoreImprovement > 5) trending = 'up';
  else if (scoreImprovement < -5) trending = 'down';
  
  return {
    scoreImprovement: Math.round(scoreImprovement * 10) / 10,
    latencyImprovement: Math.round(latencyImprovement * 10) / 10,
    consistencyScore: calculateConsistency(recentSessions),
    trending
  };
};

/**
 * calculates consistency score based on score variance
 */
export const calculateConsistency = (sessions: Session[]): number => {
  if (sessions.length < 2) return 100;
  
  const scores = sessions.map(s => s.score);
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
  const standardDeviation = Math.sqrt(variance);
  
  // normalize to 0-100 scale (lower variance = higher consistency)
  const consistencyScore = Math.max(0, 100 - (standardDeviation / mean) * 100);
  return Math.round(consistencyScore);
};