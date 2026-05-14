/**
 * Main application component with React Router
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useModel } from './hooks/useModel';
import { Topbar } from './components/layout/Topbar';
import { TabBar } from './components/layout/TabBar';
import { ModelLoader } from './components/ModelLoader';
import { CodebaseView } from './views/CodebaseView';
import { ConfigurationsView } from './views/ConfigurationsView';
import { IssuesView } from './views/IssuesView';
import './styles/variables.css';
import './App.css';

function AppContent() {
  const model = useModel();

  return (
    <div className="app">
      <Topbar />
      <TabBar />

      <div className="mainContent">
        {!model ? (
          <ModelLoader />
        ) : (
          <Routes>
            <Route path="/" element={<Navigate to="/codebase" />} />
            <Route path="/codebase/*" element={<CodebaseView />} />
            <Route path="/configurations" element={<ConfigurationsView />} />
            <Route path="/issues" element={<IssuesView />} />
            <Route path="*" element={<Navigate to="/codebase" />} />
          </Routes>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
