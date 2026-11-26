import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import { AuthProvider, CatalogProvider } from '@/app/api/store';
import '@/styles/index.css';

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <CatalogProvider>
      <App />
    </CatalogProvider>
  </AuthProvider>
);
