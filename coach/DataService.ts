import { Session, Problem } from '../types/models';

const isTokenExpired = (tokenTimestamp: number) => {
  // Firebase tokens expire after 1 hour (3600 seconds)
  const expirationTime = tokenTimestamp + (3600 * 1000); // Convert to milliseconds
  const bufferTime = 5 * 60 * 1000; // 5 minute buffer
  return Date.now() > (expirationTime - bufferTime);
};

const refreshAuthToken = async (refreshToken: string) => {
  try {
    console.log('DataService: Refreshing existing auth token...');
    const { getFirebaseApiKey } = await import('../config/firebase-config.js');
    const apiKey = await getFirebaseApiKey();
    
    if (!apiKey) {
      console.error('DataService: Firebase API key not available');
      return null;
    }
    
    const response = await fetch(`https://securetoken.googleapis.com/v1/token?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      })
    });
    
    const data = await response.json();
    if (data.access_token) {
      const tokenData = {
        authToken: data.access_token,
        refreshToken: data.refresh_token,
        userId: data.user_id,
        tokenTimestamp: Date.now()
      };
      
      await chrome.storage.local.set(tokenData);
      console.log('DataService: Auth token refreshed for existing user:', data.user_id);
      return tokenData;
    } else {
      console.error('DataService: Token refresh failed:', data);
      return null;
    }
  } catch (error) {
    console.error('DataService: Token refresh error:', error);
    return null;
  }
};

const ensureValidToken = async () => {
  const storage = await chrome.storage.local.get(['authToken', 'userId', 'refreshToken', 'tokenTimestamp']);
  
  // If no token or expired, try to refresh
  if (!storage.authToken || (storage.tokenTimestamp && isTokenExpired(storage.tokenTimestamp))) {
    console.log('DataService: Token missing or expired, attempting refresh...');
    
    if (storage.refreshToken) {
      const refreshedAuth = await refreshAuthToken(storage.refreshToken);
      if (refreshedAuth) {
        return refreshedAuth;
      }
    }
    
    console.warn('DataService: Could not refresh token, no valid auth available');
    return null;
  }
  
  return storage;
};

export async function getSessionsFromFirestore(): Promise<Session[]> {
  try {
    const storage = await ensureValidToken();
    
    if (!storage || !storage.authToken || !storage.userId) {
      console.warn('No valid auth token found for data service');
      return [];
    }

    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/smart-zetamac-coach/databases/(default)/documents/sessions?pageSize=100&orderBy=fields.timestamp.timestampValue%20desc`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${storage.authToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch sessions: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.documents) {
      return [];
    }

    return data.documents
      .filter((doc: any) => doc.fields.userId?.stringValue === storage.userId)
      .map((doc: any) => ({
        id: doc.name.split('/').pop(),
        timestamp: new Date(doc.fields.timestamp.timestampValue),
        score: parseInt(doc.fields.score.integerValue),
        userId: doc.fields.userId.stringValue,
        problems: doc.fields.problems?.arrayValue?.values?.map((p: any) => ({
          question: p.mapValue.fields.question.stringValue,
          answer: p.mapValue.fields.answer.stringValue,
          latency: parseInt(p.mapValue.fields.latency.integerValue)
        })) || []
      }));
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return [];
  }
}

export function classifyProblem(question: string): Problem['operation'] {
  if (question.includes('+')) return 'addition';
  if (question.includes('-')) return 'subtraction';
  if (question.includes('×') || question.includes('*')) return 'multiplication';
  if (question.includes('÷') || question.includes('/')) return 'division';
  return undefined;
}

export function extractOperands(question: string): number[] {
  const matches = question.match(/(\d+)/g);
  return matches ? matches.map(Number) : [];
}