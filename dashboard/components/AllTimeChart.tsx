import React, { useEffect, useRef } from 'react';
import { Chart } from 'chart.js';
import { Session, groupSessionsByDate, formatDisplayDate, formatDateKey } from '../utils/chartUtils';

interface AllTimeChartProps {
  sessions: Session[];
}

const AllTimeChart: React.FC<AllTimeChartProps> = ({ sessions }) => {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    // group all sessions by date
    const groupedData = groupSessionsByDate(sessions);
    
    // sort dates chronologically
    const sortedDates = Array.from(groupedData.keys()).sort();
    
    // prepare data arrays
    const dates: string[] = [];
    const highScores: number[] = [];
    const averageScores: number[] = [];
    const attempts: number[] = [];
    
    sortedDates.forEach(dateKey => {
      const dayData = groupedData.get(dateKey)!;
      dates.push(formatDisplayDate(dateKey));
      highScores.push(dayData.highScore);
      averageScores.push(Math.round(dayData.averageScore * 10) / 10);
      attempts.push(dayData.attemptCount);
    });

    // smart date labeling for large datasets
    const getSmartLabels = (dateArray: string[]): string[] => {
      if (dateArray.length <= 10) {
        return dateArray;
      }
      
      const step = Math.ceil(dateArray.length / 8);
      return dateArray.map((date, index) => {
        return index % step === 0 ? date : '';
      });
    };

    const smartLabels = getSmartLabels(dates);
    const hasData = sessions.length > 0;

    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: smartLabels,
        datasets: [
          {
            type: 'bar',
            label: 'Daily Attempts',
            data: attempts,
            backgroundColor: 'rgba(25, 118, 210, 0.3)',
            borderColor: 'rgba(25, 118, 210, 0.6)',
            borderWidth: 1,
            borderRadius: 3,
            borderSkipped: false,
            yAxisID: 'y1',
          },
          {
            type: 'line',
            label: 'Daily High Score',
            data: highScores,
            borderColor: '#0d47a1',
            backgroundColor: 'rgba(13, 71, 161, 0.1)',
            borderWidth: 3,
            fill: false,
            tension: 0.1,
            pointBackgroundColor: '#0d47a1',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            yAxisID: 'y',
          },
          {
            type: 'line',
            label: 'Daily Average Score',
            data: averageScores,
            borderColor: '#1976d2',
            backgroundColor: 'rgba(25, 118, 210, 0.1)',
            borderWidth: 2,
            fill: false,
            tension: 0.1,
            pointBackgroundColor: '#1976d2',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 3,
            pointHoverRadius: 5,
            yAxisID: 'y',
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
              pointStyle: 'circle',
              padding: 16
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
                const dataIndex = tooltipItems[0].dataIndex;
                const originalDate = dates[dataIndex];
                // convert MM/DD back to full date for display
                const currentYear = new Date().getFullYear();
                const [month, day] = originalDate.split('/');
                const date = new Date(currentYear, parseInt(month) - 1, parseInt(day));
                return date.toLocaleDateString('en-US', { 
                  weekday: 'short',
                  month: 'short', 
                  day: 'numeric',
                  year: 'numeric'
                });
              },
              label: (context) => {
                const value = context.parsed.y;
                if (context.dataset.label === 'Daily Attempts') {
                  return `${context.dataset.label}: ${value} session${value !== 1 ? 's' : ''}`;
                }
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
                size: 10
              },
              maxRotation: 45,
              minRotation: 0
            }
          },
          y: {
            type: 'linear',
            display: true,
            position: 'left',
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
          },
          y1: {
            type: 'linear',
            display: true,
            position: 'right',
            beginAtZero: true,
            grid: {
              drawOnChartArea: false,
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
              text: 'Sessions',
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
            hoverRadius: 6
          },
          bar: {
            hoverBackgroundColor: 'rgba(25, 118, 210, 0.5)'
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
        <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}>📈</div>
        <p style={{ margin: 0, fontSize: '16px', fontWeight: '500' }}>No practice history yet</p>
        <p style={{ margin: '4px 0 0 0', fontSize: '14px', opacity: 0.7 }}>Complete practice sessions to see your all-time progress</p>
      </div>
    );
  }

  return (
    <div style={{ height: '300px', position: 'relative' }}>
      <canvas ref={chartRef} />
    </div>
  );
};

export default AllTimeChart;