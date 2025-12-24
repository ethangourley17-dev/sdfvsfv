
import React, { useEffect, useMemo } from 'react';
import { Campaign, CallLog, Reminder } from '../types';
import Card from './shared/Card';

interface RemindersProps {
    campaigns: Campaign[];
    setCampaigns: React.Dispatch<React.SetStateAction<Campaign[]>>;
}

const Reminders: React.FC<RemindersProps> = ({ campaigns, setCampaigns }) => {
    
    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date();
            let changed = false;
            const updatedCampaigns = campaigns.map(campaign => ({
                ...campaign,
                callLogs: campaign.callLogs.map(log => {
                    if (log.reminders) {
                        const updatedReminders = log.reminders.map(r => {
                            if (r.status === 'Pending' && new Date(r.sendAt) <= now) {
                                changed = true;
                                return { ...r, status: 'Sent' as const };
                            }
                            return r;
                        });
                        return { ...log, reminders: updatedReminders };
                    }
                    return log;
                })
            }));
            if (changed) {
                setCampaigns(updatedCampaigns);
            }
        }, 5000); // Check every 5 seconds

        return () => clearInterval(interval);
    }, [campaigns, setCampaigns]);

    const upcomingAppointments = useMemo(() => {
        return campaigns
            .flatMap(c => c.callLogs.map(log => ({...log, campaignName: c.name})))
            .filter(log => log.outcome === 'Appointment Set' && log.appointmentDateTime && new Date(log.appointmentDateTime) > new Date())
            .sort((a, b) => new Date(a.appointmentDateTime!).getTime() - new Date(b.appointmentDateTime!).getTime());
    }, [campaigns]);

    const ReminderStatus: React.FC<{ reminders: Reminder[], type: 'SMS' | 'Email', timing: '24h' | '1h' }> = ({ reminders, type, timing }) => {
        const idPart = `${type.toLowerCase()}-${timing}`;
        const reminder = reminders.find(r => r.id.includes(idPart));
        
        if (!reminder) {
            return <span className="text-xs text-gray-500">N/A</span>;
        }

        const statusColor = reminder.status === 'Sent' ? 'text-green-400' : 'text-yellow-400';
        return (
            <div className="flex flex-col items-center">
                <span className={`font-semibold text-sm ${statusColor}`}>{reminder.status}</span>
                <span className="text-xs text-gray-400">{new Date(reminder.sendAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit'})}</span>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-4xl font-bold text-white">Appointment Reminders</h1>
                <p className="text-lg text-gray-400 mt-2">Tracking upcoming appointments and automated reminders.</p>
            </header>

            <Card>
                {upcomingAppointments.length > 0 ? (
                    <div className="space-y-4">
                        {upcomingAppointments.map(log => (
                            <div key={log.id} className="bg-gray-700 p-4 rounded-lg border border-gray-600">
                                <div className="flex flex-col md:flex-row justify-between md:items-center">
                                    <div>
                                        <p className="text-xl font-bold text-white">{log.contactName}</p>
                                        <p className="text-sm text-indigo-300">{log.campaignName}</p>
                                        <p className="text-gray-300 mt-1">
                                            {new Date(log.appointmentDateTime!).toLocaleString(undefined, {
                                                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                                            })}
                                        </p>
                                    </div>
                                    <div className="mt-4 md:mt-0 grid grid-cols-2 gap-x-8 gap-y-4 text-center">
                                        <div>
                                            <p className="text-sm font-medium text-gray-300 mb-1">24h Reminders</p>
                                            <div className="flex space-x-4 justify-center">
                                                <ReminderStatus reminders={log.reminders || []} type="Email" timing="24h" />
                                                <ReminderStatus reminders={log.reminders || []} type="SMS" timing="24h" />
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-300 mb-1">1h Reminders</p>
                                            <div className="flex space-x-4 justify-center">
                                                <ReminderStatus reminders={log.reminders || []} type="Email" timing="1h" />
                                                <ReminderStatus reminders={log.reminders || []} type="SMS" timing="1h" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-gray-400 text-center py-8">No upcoming appointments scheduled.</p>
                )}
            </Card>
        </div>
    );
};

export default Reminders;
