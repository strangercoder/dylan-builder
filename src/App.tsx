import { useEffect } from 'react';
import { useProjectStore } from './hooks/useProjectStore';
import WizardLayout from './components/Wizard/WizardLayout';

export default function App() {
  const { loaded, loadProject } = useProjectStore();

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  if (!loaded) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading project...</p>
        </div>
      </div>
    );
  }

  return <WizardLayout />;
}
