
import React, { useState } from 'react';
import { DashboardIcon, CampaignIcon, ImageIcon, SettingsIcon, BellIcon } from './components/icons';
import Dashboard from './components/Dashboard';
import CampaignManager from './components/CampaignManager';
import ImageEditor from './components/ImageEditor';
import Reminders from './components/Reminders';
import { Campaign } from './types';

const MOCK_CAMPAIGNS: Campaign[] = [
    {
        id: '1',
        name: 'Q3 SaaS Outreach',
        goal: 'Book a demo for our new SaaS product.',
        contactList: [
            { id: 'c1', name: 'Alice Johnson', phone: '555-0101', status: 'Pending' },
            { id: 'c2', name: 'Bob Williams', phone: '555-0102', status: 'Pending' },
            { id: 'c3', name: 'Charlie Brown', phone: '555-0103', status: 'Pending' },
            { id: 'c4', name: 'Diana Miller', phone: '555-0104', status: 'Pending' },
        ],
        script: "Hi [Name], this is Alex from TechCorp. I'm calling about our new platform that helps companies like yours increase efficiency by 30%. Would you be open to a quick 15-minute demo next week?",
        objectionHandlers: [{id: 'oh1', objection: "I'm not interested", response: "I understand. Many of our top clients felt the same way initially. Could I ask what your current solution is for process management?" }],
        voice: 'Zephyr',
        model: 'gemini-3-pro-preview',
        stats: { totalCalls: 0, appointmentsSet: 0, conversionRate: 0 },
        callLogs: [],
        isSimulating: false,
    }
];

type View = 'dashboard' | 'campaigns' | 'imageEditor' | 'reminders';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [campaigns, setCampaigns] = useState<Campaign[]>(MOCK_CAMPAIGNS);

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard setActiveView={setActiveView} />;
      case 'campaigns':
        return <CampaignManager campaigns={campaigns} setCampaigns={setCampaigns} />;
      case 'imageEditor':
        return <ImageEditor />;
      case 'reminders':
        return <Reminders campaigns={campaigns} setCampaigns={setCampaigns} />;
      default:
        return <Dashboard setActiveView={setActiveView} />;
    }
  };

  const NavItem: React.FC<{ view: View; icon: React.ReactNode; label: string }> = ({ view, icon, label }) => (
    <li
      onClick={() => setActiveView(view)}
      className={`flex items-center p-3 my-1 rounded-lg cursor-pointer transition-all duration-200 ${
        activeView === view
          ? 'bg-indigo-600 text-white shadow-lg'
          : 'text-gray-400 hover:bg-gray-700 hover:text-white'
      }`}
    >
      {icon}
      <span className="ml-4 font-medium">{label}</span>
    </li>
  );

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100">
      <aside className="w-64 bg-gray-800 p-4 border-r border-gray-700 flex flex-col">
        <div className="flex items-center mb-8">
          <SettingsIcon className="w-10 h-10 text-indigo-400" />
          <h1 className="text-2xl font-bold ml-2">AI Setter</h1>
        </div>
        <nav>
          <ul>
            <NavItem view="dashboard" icon={<DashboardIcon className="w-6 h-6" />} label="Dashboard" />
            <NavItem view="campaigns" icon={<CampaignIcon className="w-6 h-6" />} label="Campaigns" />
            <NavItem view="reminders" icon={<BellIcon className="w-6 h-6" />} label="Reminders" />
            <NavItem view="imageEditor" icon={<ImageIcon className="w-6 h-6" />} label="Image Studio" />
          </ul>
        </nav>
        <div className="mt-auto p-4 bg-gray-900 rounded-lg text-center">
            <p className="text-sm text-gray-400">Your AI Sales Assistant</p>
            <p className="text-xs text-gray-500 mt-1">Version 1.1.0</p>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        {renderView()}
      </main>
    </div>
  );
};

export default App;
