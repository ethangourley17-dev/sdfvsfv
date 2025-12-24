
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CampaignIcon, ImageIcon, BellIcon } from './icons';
import Card from './shared/Card';

const data = [
  { name: 'Jan', Appointments: 12, Calls: 240 },
  { name: 'Feb', Appointments: 19, Calls: 221 },
  { name: 'Mar', Appointments: 30, Calls: 229 },
  { name: 'Apr', Appointments: 28, Calls: 200 },
  { name: 'May', Appointments: 35, Calls: 218 },
  { name: 'Jun', Appointments: 42, Calls: 250 },
];

interface DashboardProps {
  setActiveView: (view: 'campaigns' | 'imageEditor' | 'reminders') => void;
}

const Dashboard: React.FC<DashboardProps> = ({ setActiveView }) => {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-bold text-white">Dashboard</h1>
        <p className="text-lg text-gray-400 mt-2">Welcome back! Here's a summary of your sales outreach.</p>
      </header>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-gray-300">Total Appointments Set</h3>
          <p className="text-4xl font-bold text-indigo-400 mt-2">166</p>
          <p className="text-sm text-green-400 mt-1">+15% from last month</p>
        </Card>
        <Card>
          <h3 className="text-lg font-semibold text-gray-300">Total Calls Made</h3>
          <p className="text-4xl font-bold text-indigo-400 mt-2">1,358</p>
          <p className="text-sm text-gray-400 mt-1">June Performance</p>
        </Card>
        <Card>
          <h3 className="text-lg font-semibold text-gray-300">Overall Conversion Rate</h3>
          <p className="text-4xl font-bold text-indigo-400 mt-2">12.2%</p>
          <p className="text-sm text-green-400 mt-1">+1.2% from last month</p>
        </Card>
      </div>

      <Card>
        <h3 className="text-xl font-bold mb-4">Monthly Performance</h3>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
              <XAxis dataKey="name" stroke="#A0AEC0" />
              <YAxis stroke="#A0AEC0" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#2D3748',
                  border: '1px solid #4A5568',
                  borderRadius: '0.5rem',
                }}
                labelStyle={{ color: '#E2E8F0' }}
              />
              <Legend wrapperStyle={{ color: '#A0AEC0' }} />
              <Bar dataKey="Calls" fill="#818CF8" />
              <Bar dataKey="Appointments" fill="#6366F1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div onClick={() => setActiveView('campaigns')} className="bg-gray-800 rounded-lg p-6 hover:bg-gray-700 cursor-pointer transition-colors duration-200 border border-gray-700 hover:border-indigo-500">
            <div className="flex items-center">
                <CampaignIcon className="w-10 h-10 text-indigo-400"/>
                <div className="ml-4">
                    <h3 className="text-xl font-bold">Manage Campaigns</h3>
                    <p className="text-gray-400 mt-1">Create, edit, and launch your AI calling campaigns.</p>
                </div>
            </div>
        </div>
        <div onClick={() => setActiveView('reminders')} className="bg-gray-800 rounded-lg p-6 hover:bg-gray-700 cursor-pointer transition-colors duration-200 border border-gray-700 hover:border-indigo-500">
            <div className="flex items-center">
                <BellIcon className="w-10 h-10 text-indigo-400"/>
                <div className="ml-4">
                    <h3 className="text-xl font-bold">View Reminders</h3>
                    <p className="text-gray-400 mt-1">Track upcoming appointments and reminder status.</p>
                </div>
            </div>
        </div>
         <div onClick={() => setActiveView('imageEditor')} className="bg-gray-800 rounded-lg p-6 hover:bg-gray-700 cursor-pointer transition-colors duration-200 border border-gray-700 hover:border-indigo-500">
            <div className="flex items-center">
                <ImageIcon className="w-10 h-10 text-indigo-400"/>
                <div className="ml-4">
                    <h3 className="text-xl font-bold">AI Image Studio</h3>
                    <p className="text-gray-400 mt-1">Use AI to edit and generate images for your brand.</p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
