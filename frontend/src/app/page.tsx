"use client";

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Cell } from 'recharts';
import { Target, Server, ChevronDown, Rocket, Crosshair, Box, MapPin, Cpu, Search, Activity, FileText, Network } from 'lucide-react';

// Dynamically import Globe to avoid SSR issues
const Globe = dynamic(() => import('react-globe.gl'), { ssr: false });

const API_BASE = 'http://127.0.0.1:5000';

export default function Home() {
  // Mission Params
  const [rocketName, setRocketName] = useState('ISRO PSLV');
  const [payloadWeight, setPayloadWeight] = useState(485);
  const [orbitType, setOrbitType] = useState('LEO - Low Earth Orbit');
  const [launchSite, setLaunchSite] = useState('Kennedy Space Center (KSC)');
  
  // NLP state
  const [missionBrief, setMissionBrief] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [showNlpPanel, setShowNlpPanel] = useState(false);
  
  // Prediction State
  const [prediction, setPrediction] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [cost, setCost] = useState<string | null>(null);
  const [fuel, setFuel] = useState<string | null>(null);
  const [successProb, setSuccessProb] = useState<string | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  
  // XAI & Globe Tabs
  const [activeBottomTab, setActiveBottomTab] = useState<'none'|'xai'|'orbit'|'fuel'|'success'>('none');
  const [shapData, setShapData] = useState<any[]>([]);

  // Constants formatted for UI
  const rocketsMap: Record<string, string> = {
    'ISRO PSLV': 'PSLV', 'Falcon 9': 'Falcon 9', 'Atlas V': 'Atlas V', 'Delta IV Heavy': 'Delta IV Heavy', 'Electron': 'Electron', 'Ariane 5': 'Ariane 5'
  };
  const orbitsMap: Record<string, string> = {
    'LEO - Low Earth Orbit': 'LEO', 'SSO - Sun-Synchronous Orbit': 'SSO', 'MEO - Medium Earth Orbit': 'MEO', 'GEO - Geostationary Orbit': 'GEO', 'DeepSpace - Interplanetary': 'DeepSpace'
  };
  const sitesMap: Record<string, string> = {
    'Kennedy Space Center (KSC)': 'Kennedy Space Center', 'Vandenberg Space Force Base': 'Vandenberg Space Force Base', 'Satish Dhawan Space Centre': 'Satish Dhawan Space Centre', 'Guiana Space Centre': 'Guiana Space Centre', 'Mahia Peninsula': 'Mahia Peninsula'
  };

  const rockets = Object.keys(rocketsMap);
  const orbits = Object.keys(orbitsMap);
  const sites = Object.keys(sitesMap);

  // Handlers
  const handleExtractNlp = async () => {
    setIsExtracting(true);
    try {
      const res = await fetch(`${API_BASE}/nlp-extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: missionBrief })
      });
      const data = await res.json();
      if (data.extracted) {
        // Reverse map the extracted values to the UI dropdown formats if possible
        const rk = Object.keys(rocketsMap).find(k => rocketsMap[k] === data.extracted.rocket_name);
        if (rk) setRocketName(rk);
        else setRocketName('Falcon 9');

        setPayloadWeight(data.extracted.payload_weight);

        const ok = Object.keys(orbitsMap).find(k => orbitsMap[k] === data.extracted.orbit_type);
        if (ok) setOrbitType(ok);

        const sk = Object.keys(sitesMap).find(k => sitesMap[k].startsWith(data.extracted.launch_site));
        if (sk) setLaunchSite(sk);
      }
    } catch (err) {
      console.error(err);
    }
    setIsExtracting(false);
  };

  const runPrediction = useCallback(async () => {
    setIsPredicting(true);
    try {
      const body = {
        rocket_name: rocketsMap[rocketName],
        payload_weight: payloadWeight,
        orbit_type: orbitsMap[orbitType],
        launch_site: sitesMap[launchSite]
      };
      
      const [predRes, shapRes] = await Promise.all([
        fetch(`${API_BASE}/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        }),
        fetch(`${API_BASE}/explain`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        })
      ]);

      const predData = await predRes.json();
      if (!predData.error) {
        setPrediction(predData.prediction);
        setConfidence(predData.confidence);
        setReason(predData.reason);
        setCost(predData.estimated_cost_millions);
        setFuel(predData.fuel_tons);
        setSuccessProb(predData.success_probability);
        setHasRun(true);
      }
      
      const shapDataRes = await shapRes.json();
      if (shapDataRes.importance) {
        setShapData(shapDataRes.importance);
      }
      
    } catch (err) {
      console.error(err);
    }
    setIsPredicting(false);
  }, [rocketName, payloadWeight, orbitType, launchSite]);

  // Initial load
  useEffect(() => {
     runPrediction();
  }, []);

  // Styling helpers
  const getPredictionStyles = (predictedMode: string) => {
    switch (predictedMode) {
      case 'Surveillance': return { textClass: 'glow-text-surveillance text-rose-500', barColor: 'bg-rose-500 shadow-[0_0_15px_#f43f5e]' };
      case 'Commercial': return { textClass: 'glow-text-commercial text-sky-400', barColor: 'bg-sky-400 shadow-[0_0_15px_#38bdf8]' };
      case 'Scientific': return { textClass: 'glow-text-scientific text-emerald-500', barColor: 'bg-emerald-500 shadow-[0_0_15px_#10b981]' };
      default: return { textClass: 'glow-text-surveillance text-rose-500', barColor: 'bg-rose-500 shadow-[0_0_15px_#f43f5e]' };
    }
  };

  const predStyles = prediction ? getPredictionStyles(prediction) : { textClass: '', barColor: 'bg-gray-700' };

  const getRingData = () => {
    let maxR = 1.2;
    const baseOrbit = orbitsMap[orbitType];
    if (baseOrbit === 'GEO') maxR = 2.5;
    if (baseOrbit === 'DeepSpace') maxR = 5.0;
    if (baseOrbit === 'MEO') maxR = 1.8;
    return [{ lat: 0, lng: 0, maxR: maxR, propagationSpeed: 1, repeatPeriod: 1000 }];
  };

  return (
    <div className="min-h-screen py-10 px-4 md:px-8 flex flex-col items-center">
      
      {/* HEADER */}
      <header className="text-center mb-12 w-full flex flex-col items-center">
        <h1 className="font-orbitron text-4xl md:text-[54px] font-bold tracking-[0.05em] text-[#00e5ff] flex items-center justify-center drop-shadow-[0_0_10px_rgba(0,229,255,0.7)]">
          <Target size={38} className="text-[#00e5ff] mr-3" strokeWidth={2.5}/>
          <span className="text-white">ORBIT</span>GUARDIAN
        </h1>
        <p className="mt-5 text-xs md:text-[13px] tracking-[0.35em] text-[#6c7b94] font-semibold uppercase">
          Neural Mission Classifier Engine V1.0
        </p>
      </header>

      {/* TWO COLUMN MAIN AREA */}
      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 relative z-10">
        
        {/* LEFT PANEL: INPUTS */}
        <section className="cyber-panel p-8 relative flex flex-col">
          <div className="flex justify-between items-center mb-8">
            <h2 className="font-orbitron text-2xl text-white flex items-center gap-3">
              <Server size={24} className="text-[#00e5ff]"/>
              Telemetry Input
            </h2>
            <div className="bg-[#1e293b]/50 border border-[#334155] text-[10px] font-space-mono px-3 py-1.5 rounded-full text-gray-400">
              Awaiting Parameters
            </div>
          </div>

          <div className="space-y-6 flex-1">
            {/* Rocket */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#6c7b94] flex items-center gap-2 mb-2.5">
                <Rocket size={14}/> Launch Vehicle
              </label>
              <div className="relative">
                <select 
                  value={rocketName} 
                  onChange={e => setRocketName(e.target.value)}
                  className="cyber-input w-full p-4 font-medium appearance-none transition-colors"
                >
                  {rockets.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <ChevronDown className="absolute right-4 top-4 text-gray-500 pointer-events-none" size={18}/>
              </div>
            </div>

            {/* Payload Weight */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#6c7b94] flex items-center gap-2 mb-2.5">
                <Box size={14}/> Payload Mass
              </label>
              <div className="flex items-stretch flex-col gap-3">
                <div className="flex items-stretch">
                   <input 
                     type="number" 
                     value={payloadWeight} 
                     onChange={e => setPayloadWeight(Number(e.target.value))}
                     className="cyber-input flex-1 rounded-r-none border-r-0 p-4 font-medium transition-colors"
                   />
                   <div className="cyber-input rounded-l-none bg-[#0e1422] border-l border-[#1e293b] px-5 flex items-center justify-center text-gray-400 font-space-mono text-sm">
                     kg
                   </div>
                </div>
                <input 
                  type="range" min="100" max="15000" step="10" 
                  value={payloadWeight} 
                  onChange={e => setPayloadWeight(Number(e.target.value))}
                  className="w-full h-1 bg-[#1e293b] rounded-lg appearance-none cursor-pointer accent-[#00e5ff]"
                />
              </div>
            </div>

            {/* Orbit */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#6c7b94] flex items-center gap-2 mb-2.5">
                <Crosshair size={14}/> Orbital Destination
              </label>
              <div className="relative">
                <select 
                  value={orbitType} 
                  onChange={e => setOrbitType(e.target.value)}
                  className="cyber-input w-full p-4 font-medium appearance-none transition-colors"
                >
                  {orbits.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
                <ChevronDown className="absolute right-4 top-4 text-gray-500 pointer-events-none" size={18}/>
              </div>
            </div>

            {/* Launch Site */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#6c7b94] flex items-center gap-2 mb-2.5">
                <MapPin size={14}/> Launch Facility
              </label>
              <div className="relative">
                <select 
                  value={launchSite} 
                  onChange={e => setLaunchSite(e.target.value)}
                  className="cyber-input w-full p-4 font-medium appearance-none transition-colors"
                >
                  {sites.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <ChevronDown className="absolute right-4 top-4 text-gray-500 pointer-events-none" size={18}/>
              </div>
            </div>
          </div>
          
          <div className="mt-8 border-t border-[#1e293b] pt-6 flex flex-col gap-4">
             <button 
                onClick={() => setShowNlpPanel(!showNlpPanel)}
                className="text-xs font-space-mono text-gray-500 hover:text-[#00e5ff] transition-colors flex items-center gap-2"
              >
                <FileText size={14}/> {showNlpPanel ? 'Hide NLP Parser' : 'Show NLP Parser'}
              </button>
              
              {showNlpPanel && (
                 <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                   <textarea 
                      value={missionBrief}
                      onChange={e => setMissionBrief(e.target.value)}
                      placeholder="e.g. 5000kg weather satellite to LEO on Falcon 9"
                      className="cyber-input w-full font-space-mono text-xs p-3 h-16 resize-none focus:border-[#00e5ff]"
                   />
                   <button 
                      onClick={handleExtractNlp} 
                      disabled={isExtracting}
                      className="mt-2 w-full border border-[#00e5ff]/30 text-[#00e5ff] hover:bg-[#00e5ff]/10 py-2 rounded text-[10px] uppercase font-bold tracking-widest transition-all"
                   >
                     {isExtracting ? 'PARSING...' : 'AUTO-EXTRACT PARAMETERS'}
                   </button>
                 </div>
              )}

            <button 
              onClick={runPrediction}
              disabled={isPredicting}
              className="font-orbitron w-full bg-gradient-to-r from-[#7c3aed] to-[#00e5ff] hover:brightness-110 text-white py-4 rounded-xl shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all tracking-[0.1em] flex items-center justify-center gap-2"
            >
              <Cpu size={20} className={isPredicting ? "animate-pulse" : ""}/> 
              {isPredicting ? 'PROCESSING CORE...' : 'RUN NEW ANALYSIS'}
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: OUTPUT */}
        <section className="cyber-panel p-8 relative flex flex-col border-l-0 lg:border-l lg:ml-0 overflow-hidden">
          
          <div className="flex justify-between items-center mb-8 border-b border-[#1e293b]/50 pb-4">
            <h2 className="font-orbitron text-2xl text-white flex items-center gap-3">
              <Activity size={24} className="text-[#00e5ff]"/>
              Analysis Output
            </h2>
            <div className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border ${hasRun ? 'border-emerald-900 text-emerald-500' : 'border-gray-700 text-gray-500'}`}>
              {hasRun ? 'Analysis Complete' : 'System Idle'}
            </div>
          </div>

          {!hasRun ? (
            <div className="flex-1 flex flex-col items-center justify-center opacity-70">
              <div className="w-24 h-24 rounded-full border border-gray-700 flex items-center justify-center mb-6 relative">
                 <div className="absolute inset-4 border border-dashed border-gray-600 rounded-full animate-spin-slow"></div>
                 <Network size={32} className="text-gray-500"/>
              </div>
              <h3 className="font-orbitron text-gray-400 text-2xl tracking-widest mb-3">Model Ready</h3>
              <p className="text-[#6c7b94] text-center text-sm max-w-[250px]">
                Awaiting telemetry data to run classification inference.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center animate-in zoom-in-95 duration-500">
              
              {/* Massive Center Text */}
              <div className="text-center w-full mb-12">
                <p className="text-[12px] font-bold uppercase tracking-[0.3em] text-[#6c7b94] mb-6">Detected Mission Profile</p>
                <h2 className={`font-orbitron text-4xl md:text-5xl font-black uppercase tracking-widest transform scale-x-110 ${predStyles.textClass}`}>
                  {prediction}
                </h2>
              </div>

              {/* Confidence Bar Container */}
              <div className="w-full bg-[#060913] rounded-xl p-5 mb-6 relative overflow-hidden">
                 {/* Cyan left border indicator */}
                 <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#00e5ff] shadow-[0_0_15px_#00e5ff]"></div>
                 
                 <div className="flex justify-between items-end mb-4 px-2">
                   <span className="font-space-mono text-[10px] text-gray-500 uppercase tracking-[0.2em]">{prediction === 'Commercial' ? 'NETWORK_CONFIDENCE_RATING' : 'AI_CONFIDENCE_SCORE'}</span>
                   <span className="font-orbitron text-3xl font-bold text-white leading-none">{confidence}</span>
                 </div>
                 <div className="w-full bg-[#1e293b] rounded-full h-1.5 overflow-hidden mx-2">
                    <div 
                      className={`h-full ${predStyles.barColor} transition-all duration-1000 ease-out`} 
                      style={{width: confidence || '0%'}}
                    ></div>
                 </div>
              </div>

              {/* Inference Logic Box */}
              {/* Only show logic box if not showing Advanced tabs, to keep layout clean, or we can just show it. Let's make it look like the picture */}
              <div className="w-full bg-[#060913] rounded-xl p-6 relative">
                 {/* Yellow left border indicator */}
                 <div className="absolute left-0 top-4 bottom-4 w-1 bg-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.7)]"></div>
                 
                 <div className="flex items-center gap-2 mb-3 pl-3">
                    <span className="text-yellow-500 font-mono font-bold text-[10px]">[*]</span>
                    <span className="font-orbitron text-[13px] font-bold text-white tracking-widest uppercase">Inference Logic</span>
                 </div>
                 <p className="font-space-mono text-xs leading-[1.8] text-gray-400 pl-3">
                   {reason}
                 </p>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* BOTTOM EXTENSIONS FOR ADVANCED FEATURES */}
      {hasRun && (
        <section className="w-full max-w-6xl mt-8">
           <div className="flex gap-6 border-b border-[#1e293b] mb-6 justify-center">
              <button 
                onClick={() => setActiveBottomTab('none')}
                className={`pb-3 font-orbitron text-xs uppercase tracking-[0.15em] transition-all ${activeBottomTab==='none' ? 'text-[#00e5ff] border-b-2 border-[#00e5ff]' : 'text-[#6c7b94] hover:text-white'}`}
              >
                Hide Details
              </button>
              <button 
                onClick={() => setActiveBottomTab('xai')}
                className={`pb-3 font-orbitron text-xs uppercase tracking-[0.15em] transition-all ${activeBottomTab==='xai' ? 'text-[#00e5ff] border-b-2 border-[#00e5ff]' : 'text-[#6c7b94] hover:text-white'}`}
              >
                SHAP Engine
              </button>
              <button 
                onClick={() => setActiveBottomTab('orbit')}
                className={`pb-3 font-orbitron text-xs uppercase tracking-[0.15em] transition-all ${activeBottomTab==='orbit' ? 'text-[#00e5ff] border-b-2 border-[#00e5ff]' : 'text-[#6c7b94] hover:text-white'}`}
              >
                3D Projection
              </button>
              <button 
                onClick={() => setActiveBottomTab('fuel')}
                className={`pb-3 font-orbitron text-xs uppercase tracking-[0.15em] transition-all ${activeBottomTab==='fuel' ? 'text-[#00e5ff] border-b-2 border-[#00e5ff]' : 'text-[#6c7b94] hover:text-white'}`}
              >
                FuelOptimus
              </button>
              <button 
                onClick={() => setActiveBottomTab('success')}
                className={`pb-3 font-orbitron text-xs uppercase tracking-[0.15em] transition-all ${activeBottomTab==='success' ? 'text-[#00e5ff] border-b-2 border-[#00e5ff]' : 'text-[#6c7b94] hover:text-white'}`}
              >
                LaunchWatch
              </button>
           </div>

           {activeBottomTab === 'xai' && (
             <div className="cyber-panel p-6 h-[300px] animate-in slide-in-from-bottom-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={shapData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" stroke="#6c7b94" fontSize={11} fontFamily="monospace" />
                    <YAxis dataKey="name" type="category" stroke="#6c7b94" width={100} fontSize={11} fontFamily="monospace" />
                    <Tooltip cursor={{fill: '#060913'}} contentStyle={{backgroundColor: '#0b0f19', borderColor: '#1e293b', fontFamily: 'monospace'}} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {shapData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.value >= 0 ? '#34d399' : '#f43f5e'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
             </div>
           )}

           {activeBottomTab === 'orbit' && (
             <div className="border border-[#1e293b] rounded-2xl overflow-hidden h-[450px] relative animate-in slide-in-from-bottom-4 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
                <div className="absolute top-6 left-6 z-10 bg-[#02040a]/90 backdrop-blur-md p-4 rounded-lg border border-[#1e293b]">
                  <p className="font-orbitron text-xs text-[#00e5ff] tracking-widest">ORBIT DETECTED: {orbitType}</p>
                </div>
                <div className="w-full h-full cursor-move bg-[#000000]">
                  {typeof window !== 'undefined' && (
                    <Globe
                      width={1200}
                      height={450}
                      globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
                      backgroundColor="#000000"
                      ringsData={getRingData()}
                      ringColor={() => '#00e5ff'}
                      ringMaxRadius="maxR"
                      ringPropagationSpeed="propagationSpeed"
                      ringRepeatPeriod="repeatPeriod"
                    />
                  )}
                </div>
             </div>
           )}

           {activeBottomTab === 'fuel' && (
             <div className="cyber-panel p-8 h-[300px] flex items-center justify-center animate-in slide-in-from-bottom-4 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
                 <div className="text-center">
                    <p className="font-space-mono text-[#6c7b94] uppercase tracking-[0.2em] text-[10px] mb-4">Required Propellant (Iterative Tsiolkovsky Equation)</p>
                    <h2 className="font-orbitron text-6xl font-black text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.6)]">{fuel}</h2>
                    <p className="text-gray-500 text-xs mt-6 font-space-mono tracking-wide">Calculated via multi-stage Tsiolkovsky physics factoring in specific impulse & structural mass.</p>
                 </div>
             </div>
           )}

           {activeBottomTab === 'success' && (
             <div className="cyber-panel p-8 h-[300px] flex flex-col items-center justify-center animate-in slide-in-from-bottom-4 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
                 <div className="text-center w-full max-w-md">
                    <p className="font-space-mono text-[#6c7b94] uppercase tracking-[0.2em] text-[10px] mb-4">Mission Success Probability</p>
                    <h2 className="font-orbitron text-[80px] leading-none font-black text-[#00e5ff] drop-shadow-[0_0_25px_rgba(0,229,255,0.7)]">{successProb}</h2>
                    <div className="w-full bg-[#1e293b] rounded-full h-1.5 mt-8 overflow-hidden relative">
                       <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#00e5ff]"></div>
                       <div className="h-full bg-[#00e5ff] shadow-[0_0_15px_#00e5ff]" style={{width: successProb || '0%'}}></div>
                    </div>
                    <p className="text-gray-500 text-xs mt-6 font-space-mono tracking-wide">Risk analysis based on historical telemetry classification data and vehicle reliability.</p>
                 </div>
             </div>
           )}
        </section>
      )}

    </div>
  );
}
