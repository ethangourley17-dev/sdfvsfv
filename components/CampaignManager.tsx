
import React, { useState, useCallback } from 'react';
import { Campaign, VoiceOption, Contact, CallLog, CallOutcome, Reminder } from '../types';
import { generateSpeech, runCallSimulation } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audio';
import { PlusIcon, TrashIcon, PlayIcon } from './icons';
import Button from './shared/Button';
import Spinner from './shared/Spinner';

interface CampaignManagerProps {
    campaigns: Campaign[];
    setCampaigns: React.Dispatch<React.SetStateAction<Campaign[]>>;
}

const CampaignManager: React.FC<CampaignManagerProps> = ({ campaigns, setCampaigns }) => {
    const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(campaigns[0]?.id || null);
    const [testingVoice, setTestingVoice] = useState(false);
    
    const selectedCampaign = campaigns.find(c => c.id === selectedCampaignId) || null;
    
    const updateCampaign = (updatedCampaign: Campaign) => {
        const newCampaigns = campaigns.map(c => c.id === updatedCampaign.id ? updatedCampaign : c);
        setCampaigns(newCampaigns);
    };

    const handleVoiceTest = async () => {
        if (!selectedCampaign) return;
        setTestingVoice(true);
        const audioData = await generateSpeech("Hello, this is a test of the selected voice.", selectedCampaign.voice);
        if (audioData) {
            const outputAudioContext = new (window.AudioContext)({ sampleRate: 24000 });
            const audioBuffer = await decodeAudioData(decode(audioData), outputAudioContext, 24000, 1);
            const source = outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputAudioContext.destination);
            source.start();
        }
        setTestingVoice(false);
    };
    
    const handleSimulation = useCallback(async () => {
        if (!selectedCampaign || selectedCampaign.isSimulating) return;

        let campaignToUpdate = { ...selectedCampaign, isSimulating: true };
        updateCampaign(campaignToUpdate);

        const contactsToCall = campaignToUpdate.contactList.filter(c => c.status === 'Pending');

        for (const contact of contactsToCall) {
            const placeholderLog: CallLog = {
                id: `${contact.id}-${Date.now()}`,
                contactId: contact.id,
                contactName: contact.name,
                transcript: `Calling ${contact.name}...`,
                outcome: 'In Progress',
                timestamp: new Date().toISOString(),
            };
            campaignToUpdate = { ...campaignToUpdate, callLogs: [placeholderLog, ...campaignToUpdate.callLogs] };
            updateCampaign(campaignToUpdate);
            
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            const result = await runCallSimulation(campaignToUpdate, contact);
            
            const newLog: CallLog = {
                id: placeholderLog.id,
                contactId: contact.id,
                contactName: contact.name,
                transcript: result.transcript,
                outcome: result.outcome,
                timestamp: new Date().toISOString(),
            };

            if (result.outcome === 'Appointment Set' && result.appointmentDateTime) {
                newLog.appointmentDateTime = result.appointmentDateTime;
                const appointmentDate = new Date(result.appointmentDateTime);
                
                const reminders: Reminder[] = [];
                const reminderTimes = [
                    { delta: 24 * 60 * 60 * 1000, type: '24h' },
                    { delta: 1 * 60 * 60 * 1000, type: '1h' },
                ];
                
                reminderTimes.forEach(rt => {
                    const sendAt = new Date(appointmentDate.getTime() - rt.delta);
                    if (sendAt > new Date()) { // Only schedule future reminders
                        reminders.push({ id: `${newLog.id}-sms-${rt.type}`, type: 'SMS', sendAt: sendAt.toISOString(), status: 'Pending' });
                        reminders.push({ id: `${newLog.id}-email-${rt.type}`, type: 'Email', sendAt: sendAt.toISOString(), status: 'Pending' });
                    }
                });
                newLog.reminders = reminders;
            }

            const updatedLogs = campaignToUpdate.callLogs.map(l => l.id === newLog.id ? newLog : l);
            const updatedContacts = campaignToUpdate.contactList.map(c => c.id === contact.id ? { ...c, status: 'Called' } : c);
            const appointmentsSet = updatedLogs.filter(l => l.outcome === 'Appointment Set').length;
            const totalCalls = updatedLogs.filter(l => l.outcome !== 'In Progress').length;
            
            campaignToUpdate = { ...campaignToUpdate, contactList: updatedContacts, callLogs: updatedLogs, stats: { totalCalls, appointmentsSet, conversionRate: totalCalls > 0 ? (appointmentsSet / totalCalls) * 100 : 0 }};
            updateCampaign(campaignToUpdate);

            await new Promise(resolve => setTimeout(resolve, 1500));
        }
        
        campaignToUpdate = { ...campaignToUpdate, isSimulating: false };
        updateCampaign(campaignToUpdate);
    }, [selectedCampaign, updateCampaign]);

    const handleHandlerChange = (id: string, field: 'objection' | 'response', value: string) => {
        if (!selectedCampaign) return;
        const newHandlers = selectedCampaign.objectionHandlers.map(h => h.id === id ? {...h, [field]: value} : h);
        updateCampaign({...selectedCampaign, objectionHandlers: newHandlers});
    };

    const addHandler = () => {
        if (!selectedCampaign) return;
        const newHandler = {id: `oh-${Date.now()}`, objection: '', response: ''};
        updateCampaign({...selectedCampaign, objectionHandlers: [...selectedCampaign.objectionHandlers, newHandler]});
    };
    
    const removeHandler = (id: string) => {
        if (!selectedCampaign) return;
        updateCampaign({...selectedCampaign, objectionHandlers: selectedCampaign.objectionHandlers.filter(h => h.id !== id)});
    };
    
    const getOutcomeColor = (outcome: CallOutcome) => {
        switch (outcome) {
            case 'Appointment Set': return 'bg-green-500 text-green-50';
            case 'Not Interested': return 'bg-red-500 text-red-50';
            case 'Error': return 'bg-red-700 text-red-100';
            case 'Follow-up': return 'bg-yellow-500 text-yellow-50';
            case 'Voicemail': return 'bg-blue-500 text-blue-50';
            case 'In Progress': return 'bg-gray-500 text-gray-50 animate-pulse';
            default: return 'bg-gray-600 text-gray-100';
        }
    }

    return (
        <div className="flex h-full space-x-6">
            <div className="w-1/3 bg-gray-800 rounded-lg p-4 overflow-y-auto">
                <h2 className="text-xl font-bold mb-4">Campaigns</h2>
                <ul>
                    {campaigns.map(c => (
                        <li key={c.id} onClick={() => setSelectedCampaignId(c.id)}
                            className={`p-3 rounded-md cursor-pointer mb-2 ${selectedCampaignId === c.id ? 'bg-indigo-600' : 'bg-gray-700 hover:bg-gray-600'}`}>
                            {c.name}
                        </li>
                    ))}
                </ul>
            </div>
            <div className="w-2/3 flex flex-col space-y-4">
                {selectedCampaign ? (
                    <>
                        <div className="bg-gray-800 rounded-lg p-6">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-3xl font-bold">{selectedCampaign.name}</h2>
                                    <p className="text-gray-400 mt-1">{selectedCampaign.goal}</p>
                                </div>
                                <Button onClick={handleSimulation} disabled={selectedCampaign.isSimulating}>
                                    {selectedCampaign.isSimulating ? <Spinner /> : 'Start Calling'}
                                </Button>
                            </div>
                            <div className="grid grid-cols-3 gap-4 mt-6 text-center">
                                <div>
                                    <p className="text-gray-400 text-sm">Calls Made</p>
                                    <p className="text-2xl font-semibold">{selectedCampaign.stats.totalCalls}</p>
                                </div>
                                <div>
                                    <p className="text-gray-400 text-sm">Appointments</p>
                                    <p className="text-2xl font-semibold">{selectedCampaign.stats.appointmentsSet}</p>
                                </div>
                                <div>
                                    <p className="text-gray-400 text-sm">Conversion</p>
                                    <p className="text-2xl font-semibold">{selectedCampaign.stats.conversionRate.toFixed(1)}%</p>
                                </div>
                            </div>
                        </div>
                        
                        <div className="bg-gray-800 p-6 rounded-lg">
                             <h3 className="text-xl font-bold mb-4">Configuration</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Voice</label>
                                    <div className="flex items-center space-x-2">
                                        <select value={selectedCampaign.voice}
                                            onChange={(e) => updateCampaign({...selectedCampaign, voice: e.target.value as VoiceOption})}
                                            className="w-full bg-gray-700 border-gray-600 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500">
                                            {(['Kore', 'Puck', 'Charon', 'Zephyr', 'Fenrir'] as VoiceOption[]).map(v => <option key={v}>{v}</option>)}
                                        </select>
                                        <button onClick={handleVoiceTest} disabled={testingVoice} className="p-2 bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:bg-gray-500">
                                            {testingVoice ? <Spinner small /> : <PlayIcon className="w-5 h-5"/>}
                                        </button>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">Hint: Add adverbs like 'slowly' to your script to adjust speed.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Intelligence Model</label>
                                    <select value={selectedCampaign.model}
                                        onChange={(e) => updateCampaign({...selectedCampaign, model: e.target.value})}
                                        className="w-full bg-gray-700 border-gray-600 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500">
                                        <option>gemini-3-pro-preview</option>
                                    </select>
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Call Script</label>
                                    <textarea rows={4} value={selectedCampaign.script} 
                                    onChange={(e) => updateCampaign({...selectedCampaign, script: e.target.value})}
                                    className="w-full bg-gray-700 border-gray-600 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500"></textarea>
                                </div>
                                 <div className="col-span-2">
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Objection Handling</label>
                                    <div className="space-y-2">
                                    {selectedCampaign.objectionHandlers.map((handler) => (
                                        <div key={handler.id} className="flex items-center space-x-2">
                                            <input type="text" placeholder="Objection phrase..." value={handler.objection} onChange={(e) => handleHandlerChange(handler.id, 'objection', e.target.value)} className="w-1/2 bg-gray-700 border-gray-600 rounded-md p-2"/>
                                            <input type="text" placeholder="AI Response..." value={handler.response} onChange={(e) => handleHandlerChange(handler.id, 'response', e.target.value)} className="w-1/2 bg-gray-700 border-gray-600 rounded-md p-2"/>
                                            <button onClick={() => removeHandler(handler.id)} className="p-2 text-gray-400 hover:text-red-400"><TrashIcon className="w-5 h-5"/></button>
                                        </div>
                                    ))}
                                    </div>
                                    <Button onClick={addHandler} variant="secondary" className="mt-2"><PlusIcon className="w-4 h-4 mr-1"/> Add Handler</Button>
                                </div>
                             </div>
                        </div>

                        <div className="bg-gray-800 p-6 rounded-lg flex-1 overflow-y-auto">
                            <h3 className="text-xl font-bold mb-4">Call Logs</h3>
                            <div className="space-y-4">
                                {selectedCampaign.callLogs.length > 0 ? selectedCampaign.callLogs.map(log => (
                                    <div key={log.id} className="bg-gray-700 p-4 rounded-md">
                                        <div className="flex justify-between items-center mb-2">
                                            <h4 className="font-semibold">{log.contactName}</h4>
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getOutcomeColor(log.outcome)}`}>{log.outcome}</span>
                                        </div>
                                        <p className="text-sm text-gray-300 whitespace-pre-wrap">{log.transcript}</p>
                                        {log.appointmentDateTime && <p className="text-sm text-indigo-300 mt-2 font-semibold">Appointment at: {new Date(log.appointmentDateTime).toLocaleString()}</p>}
                                    </div>
                                )) : <p className="text-gray-400">No calls made yet for this campaign.</p>}
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex items-center justify-center h-full bg-gray-800 rounded-lg">
                        <p className="text-gray-400">Select a campaign to view details</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CampaignManager;
