import { createRoot } from 'react-dom/client';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/funnel-display';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
