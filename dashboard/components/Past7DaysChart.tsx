import React, { useEffect, useRef } from 'react';
import { Chart } from 'chart.js';
import { Session, getLast7DaysChartData, groupSessionsByDate, formatDisplayDate, formatDateKey } from '../utils/chartUtils';

interface Past7DaysChartProps {
  sessions: Session[];
}

const Past7DaysChart: React.FC<Past7DaysChartProps> = ({ sessions }) => {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    // get last 7 days data and calculate average scores
    const last7DaysData = getLast7DaysChartData(sessions);
    const groupedData = groupSessionsByDate(sessions);
    
    // create arrays for last 7 dates
    const dates: string[] = [];
    const averageScores: number[] = [];
    const highScores: number[] = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateKey = formatDateKey(date);
      const displayDate = formatDisplayDate(dateKey);
      const dayData = groupedData.get(dateKey);
      
      dates.push(displayDate);
      averageScores.push(dayData ? dayData.averageScore : 0);
      highScores.push(dayData ? dayData.highScore : 0);
    }

    const hasData = sessions.length > 0;

    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: dates,
        datasets: [
          {
            type: 'bar',
            label: 'Average Score',
            data: averageScores,
            backgroundColor: 'rgba(25, 118, 210, 0.6)',
            borderColor: '#1976d2',
            borderWidth: 1,
            borderRadius: 4,
            borderSkipped: false,
          },
          {
            type: 'line',
            label: 'High Score',
            data: highScores,
            borderColor: '#0d47a1',
            backgroundColor: 'rgba(13, 71, 161, 0.1)',
            borderWidth: 3,
            fill: false,
            tension: 0.1,
            pointBackgroundColor: '#0d47a1',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7,
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: false
          },
          legend: {
            display: true,
            position: 'top',
            labels: {
              color: '#333',
              font: {
                size: 12
              },
              usePointStyle: true,
              pointStyle: 'circle'
            }
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleColor: 'white',
            bodyColor: 'white',
            borderColor: '#1976d2',
            borderWidth: 1,
            cornerRadius: 6,
            displayColors: true,
            callbacks: {
              title: (tooltipItems) => {
                const label = tooltipItems[0].label;
                // convert MM/DD back to full date for display
                const currentYear = new Date().getFullYear();
                const [month, day] = label.split('/');
                const date = new Date(currentYear, parseInt(month) - 1, parseInt(day));
                return date.toLocaleDateString('en-US', { 
                  weekday: 'short',
                  month: 'short', 
                  day: 'numeric'
                });
              },
              label: (context) => {
                const value = context.parsed.y;
                if (value === 0) return `${context.dataset.label}: No data`;
                return `${context.dataset.label}: ${value}`;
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
              color: '#666',
              font: {
                size: 11
              }
            }
          },
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.1)',
              drawTicks: false
            },
            ticks: {
              color: '#666',
              font: {
                size: 11
              },
              precision: 0,
              padding: 8
            },
            title: {
              display: true,
              text: 'Score',
              color: '#666',
              font: {
                size: 12,
                weight: 'normal'
              }
            }
          }
        },
        elements: {
          point: {
            hoverRadius: 7
          },
          bar: {
            hoverBackgroundColor: 'rgba(25, 118, 210, 0.8)'
          }
        },
        interaction: {
          intersect: false,
          mode: 'index'
        }
      }
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [sessions]);

  const hasData = sessions.length > 0;

  if (!hasData) {
    return (
      <div style={{ 
        height: '300px', 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center', 
        color: '#666',
        backgroundColor: '#f8f9fa',
        borderRadius: '8px',
        border: '1px dashed #ddd'
      }}>
        <div style={{ fontSize: '24px', marginBottom: '16px', opacity: 0.3 }}>No Data</div>
        <p style={{ margin: 0, fontSize: '16px', fontWeight: '500' }}>No practice data yet</p>
        <p style={{ margin: '4px 0 0 0', fontSize: '14px', opacity: 0.7 }}>Complete some practice sessions to see your 7-day progress</p>
      </div>
    );
  }

  return (
    <div style={{ height: '300px', position: 'relative' }}>
      <canvas ref={chartRef} />
    </div>
  );
};

export default Past7DaysChart;