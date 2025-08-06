import React, { useState, useEffect } from 'react';
import RecommendationsPanel from './components/RecommendationsPanel';
import Past7DaysChart from './components/Past7DaysChart';
import AllTimeChart from './components/AllTimeChart';
import AdvancedAnalytics from './components/AdvancedAnalytics';

const Dashboard: React.FC = () => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const isTokenExpired = (tokenTimestamp: number) => {
    // Firebase tokens expire after 1 hour (3600 seconds)
    const expirationTime = tokenTimestamp + (3600 * 1000); // Convert to milliseconds
    const bufferTime = 5 * 60 * 1000; // 5 minute buffer
    return Date.now() > (expirationTime - bufferTime);
  };

  const ensureValidToken = async () => {
    const storage = await chrome.storage.local.get(['authToken', 'userId', 'refreshToken', 'tokenTimestamp']);
    
    // If no token or expired, try to refresh
    if (!storage.authToken || (storage.tokenTimestamp && isTokenExpired(storage.tokenTimestamp))) {
      console.log('Token missing or expired, attempting refresh...');
      
      if (storage.refreshToken) {
        const refreshedAuth = await refreshAuthToken(storage.refreshToken);
        if (refreshedAuth) {
          // Add timestamp to track when token was issued
          await chrome.storage.local.set({ ...refreshedAuth, tokenTimestamp: Date.now() });
          return refreshedAuth;
        }
      }
      
      // Fallback to creating new user
      const newAuth = await createAnonymousUser();
      if (newAuth) {
        await chrome.storage.local.set({ ...newAuth, tokenTimestamp: Date.now() });
        return newAuth;
      }
      
      return null;
    }
    
    return storage;
  };

  useEffect(() => {
    loadSessions();
    
    // automatic refresh every 30 seconds
    const refreshInterval = setInterval(() => {
      loadSessions();
    }, 30000);
    
    return () => clearInterval(refreshInterval);
  }, []);

  const refreshAuthToken = async (refreshToken: string) => {
    try {
      console.log('refreshing existing auth token...');
      const { getFirebaseApiKey } = await import('../config/firebase-config.js');
      const apiKey = await getFirebaseApiKey();
      
      if (!apiKey) {
        console.error('Firebase API key not available');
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
        console.log('auth token refreshed for existing user:', data.user_id);
        return tokenData;
      } else {
        console.error('token refresh failed:', data);
        return null;
      }
    } catch (error) {
      console.error('token refresh error:', error);
      return null;
    }
  };

  const createAnonymousUser = async () => {
    try {
      console.log('creating new anonymous user...');
      const { getFirebaseApiKey } = await import('../config/firebase-config.js');
      const apiKey = await getFirebaseApiKey();
      
      if (!apiKey) {
        console.error('Firebase API key not available');
        return null;
      }
      
      const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          returnSecureToken: true
        })
      });
      
      const data = await response.json();
      if (data.localId) {
        const tokenData = {
          authToken: data.idToken,
          refreshToken: data.refreshToken,
          userId: data.localId,
          tokenTimestamp: Date.now()
        };
        
        await chrome.storage.local.set(tokenData);
        console.log('new anonymous user created:', data.localId);
        return tokenData;
      } else {
        console.error('anonymous user creation failed:', data);
        return null;
      }
    } catch (error) {
      console.error('anonymous user creation error:', error);
      return null;
    }
  };

  const loadSessions = async () => {
    try {
      let storage = await chrome.storage.local.get(['authToken', 'userId', 'refreshToken']);
      console.log('auth storage:', { hasToken: !!storage.authToken, userId: storage.userId, hasRefreshToken: !!storage.refreshToken });
      
      // Ensure we have a valid token before making requests
      const validAuth = await ensureValidToken();
      if (!validAuth) {
        setError('Failed to authenticate');
        setLoading(false);
        return;
      }
      storage = validAuth;

      let response = await fetch(
        `https://firestore.googleapis.com/v1/projects/smart-zetamac-coach/databases/(default)/documents/sessions`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${storage.authToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('fetch response status:', response.status);

      // if 401, try to refresh token first, then create new user as fallback
      if (response.status === 401) {
        console.log('token expired, attempting to refresh...');
        let newAuth = null;
        
        // try to refresh existing token if we have one
        if (storage.refreshToken) {
          newAuth = await refreshAuthToken(storage.refreshToken);
        }
        
        // if refresh failed or no refresh token, create new anonymous user
        if (!newAuth) {
          console.log('token refresh failed or unavailable, creating new anonymous user...');
          newAuth = await createAnonymousUser();
        }
        
        if (!newAuth) {
          setError('Failed to refresh authentication');
          setLoading(false);
          return;
        }
        
        // retry with new token
        response = await fetch(
          `https://firestore.googleapis.com/v1/projects/smart-zetamac-coach/databases/(default)/documents/sessions`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${newAuth.authToken}`,
              'Content-Type': 'application/json'
            }
          }
        );
        
        console.log('retry response status:', response.status);
        storage = newAuth;
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch sessions: ${response.status}`);
      }

      const data = await response.json();
      console.log('raw firestore data:', data);
      console.log('response has documents:', !!data.documents);
      console.log('current userId for filtering:', storage.userId);
      
      if (data.documents) {
        console.log('found documents:', data.documents.length);
        
        // log all document user ids
        data.documents.forEach((doc: any, index: number) => {
          console.log(`document ${index} userId:`, doc.fields.userId?.stringValue);
        });
        
        const userSessions = data.documents
          .filter((doc: any) => {
            const docUserId = doc.fields.userId?.stringValue;
            const matches = docUserId === storage.userId;
            console.log(`doc userId ${docUserId} matches current ${storage.userId}: ${matches}`);
            return matches;
          })
          .map((doc: any) => ({
            id: doc.name.split('/').pop(),
            timestamp: new Date(doc.fields.timestamp.timestampValue),
            score: parseInt(doc.fields.score.integerValue),
            problems: doc.fields.problems?.arrayValue?.values?.map((p: any) => ({
              question: p.mapValue.fields.question.stringValue,
              answer: p.mapValue.fields.answer.stringValue,
              latency: parseInt(p.mapValue.fields.latency.integerValue)
            })) || []
          }));
        
        // sort sessions by timestamp descending
        userSessions.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        
        console.log('user sessions after filtering:', userSessions.length, userSessions);
        setSessions(userSessions);
        setLastRefresh(new Date());
      } else {
        console.log('no documents found in response');
        setLastRefresh(new Date());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const calculateAvgLatency = (problems: any[]) => {
    if (problems.length === 0) return 0;
    const totalLatency = problems.reduce((sum, p) => sum + p.latency, 0);
    return Math.round(totalLatency / problems.length / 1000 * 10) / 10;
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <h2>Loading Dashboard...</h2>
        <p>Fetching your Zetamac performance data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#d32f2f' }}>
        <h2>Error Loading Dashboard</h2>
        <p>{error}</p>
        <button onClick={loadSessions} style={{ marginTop: '20px', padding: '10px 20px' }}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <header style={{ marginBottom: '30px', textAlign: 'center' }}>
        <h1 style={{ color: '#1976d2', marginBottom: '10px' }}>Smart Zetamac Coach</h1>
        <p style={{ color: '#666', fontSize: '16px' }}>Performance Analysis & Personalized Coaching</p>
        <button 
          onClick={loadSessions} 
          disabled={loading}
          style={{ 
            marginTop: '10px', 
            padding: '8px 16px', 
            backgroundColor: '#1976d2', 
            color: 'white', 
            border: 'none', 
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1
          }}
        >
          {loading ? 'Refreshing...' : 'Refresh Data'}
        </button>
        {lastRefresh && (
          <p style={{ color: '#888', fontSize: '12px', marginTop: '5px' }}>
            Last updated: {lastRefresh.toLocaleTimeString()}
          </p>
        )}
      </header>

      {sessions.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <h2>Welcome to Smart Zetamac Coach!</h2>
          <p>No sessions found yet. Play some games on Zetamac to see your performance analysis.</p>
          <a href="https://arithmetic.zetamac.com" target="_blank" rel="noopener noreferrer">
            <button style={{ marginTop: '20px', padding: '10px 20px', backgroundColor: '#1976d2', color: 'white', border: 'none', borderRadius: '4px' }}>
              Go to Zetamac
            </button>
          </a>
        </div>
      ) : (
        <>
          {/* quick stats cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#1976d2' }}>Recent Score</h3>
              <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{sessions[0]?.score || 0}</p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#1976d2' }}>Best Score</h3>
              <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{Math.max(...sessions.map(s => s.score))}</p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#1976d2' }}>Sessions Played</h3>
              <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{sessions.length}</p>
            </div>
          </div>

          {/* recommendations panel */}
          <div style={{ marginBottom: '30px' }}>
            <RecommendationsPanel sessions={sessions} />
          </div>

          {/* charts section */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px', marginBottom: '30px' }}>
            <div>
              <h2 style={{ color: '#1976d2', marginBottom: '15px', fontSize: '18px' }}>Past 7 Days Performance</h2>
              <Past7DaysChart sessions={sessions} />
            </div>
            <div>
              <h2 style={{ color: '#1976d2', marginBottom: '15px', fontSize: '18px' }}>All-Time Performance</h2>
              <AllTimeChart sessions={sessions} />
            </div>
          </div>

          {/* advanced analytics */}
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ color: '#1976d2', marginBottom: '15px', fontSize: '18px' }}>Operation Analysis</h2>
            <AdvancedAnalytics sessions={sessions} />
          </div>

          {/* recent sessions table */}
          <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <h2 style={{ marginTop: 0, color: '#1976d2' }}>Recent Sessions</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f5f5f5' }}>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Date</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #ddd' }}>Score</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #ddd' }}>Problems</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #ddd' }}>Avg Time (s)</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.slice(0, 10).map((session, index) => (
                    <tr key={session.id || index} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '12px' }}>{formatDate(session.timestamp)}</td>
                      <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold' }}>
                        {session.score}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        {session.problems.length}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        {calculateAvgLatency(session.problems)}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;