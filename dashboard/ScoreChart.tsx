import React, { useEffect, useRef } from 'react';
import { Chart } from 'chart.js';
import { UserStats } from '../types/models';

interface ScoreChartProps {
  userStats: UserStats;
}

const ScoreChart: React.FC<ScoreChartProps> = ({ userStats }) => {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!chartRef.current || !userStats.trends.scores.length) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    const labels = userStats.trends.dates.map((date, index) => {
      if (userStats.trends.dates.length > 10) {
        return index % Math.ceil(userStats.trends.dates.length / 10) === 0 
          ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
          : '';
      }
      return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
    });

    chartInstanceRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Score',
          data: userStats.trends.scores,
          borderColor: '#1976d2',
          backgroundColor: 'rgba(25, 118, 210, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.1,
          pointBackgroundColor: '#1976d2',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: false
          },
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleColor: 'white',
            bodyColor: 'white',
            callbacks: {
              title: (tooltipItems) => {
                const index = tooltipItems[0].dataIndex;
                return new Intl.DateTimeFormat('en-US', { 
                  month: 'short', 
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                }).format(userStats.trends.dates[index]);
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              maxTicksLimit: 8
            }
          },
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.1)'
            },
            ticks: {
              precision: 0
            }
          }
        },
        elements: {
          point: {
            hoverRadius: 6
          }
        }
      }
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [userStats]);

  if (!userStats.trends.scores.length) {
    return (
      <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>
        <p>No score data available yet</p>
      </div>
    );
  }

  return (
    <div style={{ height: '300px', position: 'relative' }}>
      <canvas ref={chartRef} />
    </div>
  );
};

export default ScoreChart;