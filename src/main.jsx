import { createRoot } from 'react-dom/client';
import '@fontsource-variable/rubik';
import App from './App';
import { startCloud } from './lib/cloud';
import './index.css';

startCloud()
  .catch((error) => console.error('Shared club did not open', error))
  .then(() => createRoot(document.getElementById('root')).render(<App />));
