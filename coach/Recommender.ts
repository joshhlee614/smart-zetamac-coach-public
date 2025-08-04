import { WeaknessAnalysis, ZetamacSettings } from '../types/models';

export function generateRecommendations(analysis: WeaknessAnalysis): ZetamacSettings {
  const { slowestOperation, avgLatency, problemAreas } = analysis;
  
  let operation = 'Mixed';
  let range = '2-20';
  let duration = 120;
  let description = 'Practice all operations for general improvement';
  
  if (problemAreas.length > 0 && avgLatency > 2000) {
    const weakestArea = problemAreas[0];
    
    switch (weakestArea.operation) {
      case 'addition':
        operation = 'Addition';
        range = avgLatency > 3000 ? '2-10' : '2-20';
        description = `Focus on addition practice. Your average response time is ${Math.round(avgLatency/1000)}s`;
        break;
        
      case 'subtraction':
        operation = 'Subtraction';
        range = avgLatency > 3000 ? '2-10' : '2-20';
        description = `Focus on subtraction practice. Your average response time is ${Math.round(avgLatency/1000)}s`;
        break;
        
      case 'multiplication':
        operation = 'Multiplication';
        range = avgLatency > 4000 ? '2-9' : '2-12';
        description = `Focus on multiplication practice. Your average response time is ${Math.round(avgLatency/1000)}s`;
        break;
        
      case 'division':
        operation = 'Division';
        range = avgLatency > 4000 ? '2-9' : '2-12';
        description = `Focus on division practice. Your average response time is ${Math.round(avgLatency/1000)}s`;
        break;
    }
    
    if (avgLatency > 5000) {
      duration = 60;
      description += '. Start with shorter sessions to build confidence';
    }
  } else if (problemAreas.length > 0) {
    const allAvgLatency = problemAreas.reduce((sum, area) => sum + area.avgLatency, 0) / problemAreas.length;
    
    if (allAvgLatency < 1500) {
      range = '10-99';
      description = 'Great speed! Try larger numbers for more challenge';
    }
  }
  
  return {
    operation,
    range,
    duration,
    description
  };
}

export async function saveRecommendationsToFirestore(recommendations: ZetamacSettings): Promise<void> {
  try {
    const storage = await chrome.storage.local.get(['authToken', 'userId']);
    
    if (!storage.authToken || !storage.userId) {
      console.warn('No auth token found for saving recommendations');
      return;
    }

    const userProfileData = {
      fields: {
        userId: { stringValue: storage.userId },
        preferredSettings: {
          mapValue: {
            fields: {
              operation: { stringValue: recommendations.operation },
              range: { stringValue: recommendations.range },
              duration: { integerValue: recommendations.duration.toString() },
              description: { stringValue: recommendations.description }
            }
          }
        },
        updatedAt: { timestampValue: new Date().toISOString() }
      }
    };

    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/smart-zetamac-coach/databases/(default)/documents/users/${storage.userId}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${storage.authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userProfileData)
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to save recommendations: ${response.status}`);
    }

    console.log('Recommendations saved successfully');
  } catch (error) {
    console.error('Error saving recommendations:', error);
  }
}