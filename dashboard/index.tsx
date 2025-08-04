import React from 'react';
import { createRoot } from 'react-dom/client';
import Dashboard from './Dashboard';
import { 
  Chart,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

// register all Chart.js components at app startup
Chart.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend
);

console.log('Dashboard entry point loaded');
console.log('Chart.js components registered:', {
  BarController: !!Chart.registry.getController('bar'),
  LineController: !!Chart.registry.getController('line'),
  CategoryScale: !!Chart.registry.getScale('category'),
  LinearScale: !!Chart.registry.getScale('linear'),
  BarElement: !!Chart.registry.getElement('bar'),
  LineElement: !!Chart.registry.getElement('line'),
  PointElement: !!Chart.registry.getElement('point')
});

try {
  const rootElement = document.getElementById('dashboard-root');
  console.log('Root element found:', rootElement);
  
  if (!rootElement) {
    throw new Error('Dashboard root element not found');
  }
  
  const root = createRoot(rootElement);
  console.log('React root created');
  
  root.render(<Dashboard />);
  console.log('Dashboard component rendered');
} catch (error) {
  console.error('Dashboard initialization error:', error);
}