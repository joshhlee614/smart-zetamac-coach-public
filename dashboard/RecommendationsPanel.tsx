import React from 'react';
import { ZetamacSettings, WeaknessAnalysis } from '../types/models';

interface RecommendationsPanelProps {
  recommendations: ZetamacSettings;
  weaknessAnalysis: WeaknessAnalysis | null;
}

const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({ 
  recommendations, 
  weaknessAnalysis 
}) => {
  const openZetamacWithSettings = () => {
    let url = 'https://arithmetic.zetamac.com/';
    
    const params = new URLSearchParams();
    
    if (recommendations.operation !== 'Mixed') {
      const operationMap: Record<string, string> = {
        'Addition': 'a',
        'Subtraction': 's', 
        'Multiplication': 'm',
        'Division': 'd'
      };
      params.set('op', operationMap[recommendations.operation] || '');
    }
    
    if (recommendations.range !== '2-20') {
      const [min, max] = recommendations.range.split('-');
      if (min && max) {
        params.set('min', min);
        params.set('max', max);
      }
    }
    
    if (recommendations.duration !== 120) {
      params.set('time', recommendations.duration.toString());
    }
    
    if (params.toString()) {
      url += '?' + params.toString();
    }
    
    window.open(url, '_blank');
  };

  return (
    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
      <h2 style={{ marginTop: 0, color: '#1976d2', marginBottom: '15px' }}>Recommendations</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '16px', margin: '0 0 8px 0', color: '#333' }}>Suggested Practice</h3>
        <div style={{ backgroundColor: '#f5f5f5', padding: '15px', borderRadius: '6px', marginBottom: '15px' }}>
          <div style={{ marginBottom: '8px' }}>
            <strong>Operation:</strong> {recommendations.operation}
          </div>
          <div style={{ marginBottom: '8px' }}>
            <strong>Range:</strong> {recommendations.range}
          </div>
          <div style={{ marginBottom: '8px' }}>
            <strong>Duration:</strong> {recommendations.duration}s
          </div>
        </div>
        <p style={{ margin: '0 0 15px 0', color: '#666', fontSize: '14px' }}>
          {recommendations.description}
        </p>
        
        <button 
          onClick={openZetamacWithSettings}
          style={{ 
            width: '100%',
            padding: '12px', 
            backgroundColor: '#1976d2', 
            color: 'white', 
            border: 'none', 
            borderRadius: '6px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#1565c0'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#1976d2'}
        >
          Practice on Zetamac
        </button>
      </div>

      {weaknessAnalysis && weaknessAnalysis.problemAreas.length > 0 && (
        <div>
          <h3 style={{ fontSize: '16px', margin: '0 0 12px 0', color: '#333' }}>Performance Analysis</h3>
          <div style={{ fontSize: '14px' }}>
            {weaknessAnalysis.problemAreas.slice(0, 3).map((area, index) => (
              <div key={area.operation} style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                marginBottom: '8px',
                padding: '8px',
                backgroundColor: index === 0 ? '#fff3e0' : '#f5f5f5',
                borderRadius: '4px',
                border: index === 0 ? '1px solid #ffcc02' : 'none'
              }}>
                <span style={{ textTransform: 'capitalize' }}>{area.operation}</span>
                <span style={{ fontWeight: 'bold', color: index === 0 ? '#f57c00' : '#666' }}>
                  {(area.avgLatency / 1000).toFixed(1)}s
                </span>
              </div>
            ))}
          </div>
          
          {weaknessAnalysis.slowestOperation !== 'none' && (
            <div style={{ 
              marginTop: '15px', 
              padding: '10px', 
              backgroundColor: '#e3f2fd', 
              borderRadius: '6px',
              fontSize: '14px'
            }}>
              💡 <strong>Tip:</strong> Focus on {weaknessAnalysis.slowestOperation} to improve your speed
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RecommendationsPanel;