/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  Droplets, 
  Utensils, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Trash2, 
  Settings as SettingsIcon,
  X,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { format, isSameDay, subDays, addDays } from 'date-fns';
import { analyzeFoodImage } from './services/aiService';
import { FoodEntry, WaterEntry, DailyStats } from './types';

// --- Constants ---
const STORAGE_KEY = 'vitatrack_data';
const DEFAULT_CALORIE_TARGET = 2000;
const DEFAULT_WATER_TARGET = 2000; // ml

export default function App() {
  const [activeTab, setActiveTab] = useState<'today' | 'stats'>('today');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [data, setData] = useState<Record<string, DailyStats>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load data from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setData(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved data", e);
      }
    }
  }, []);

  // Save data to localStorage
  useEffect(() => {
    if (Object.keys(data).length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [data]);

  const dateKey = format(selectedDate, 'yyyy-MM-dd');
  const currentDayStats = data[dateKey] || {
    date: dateKey,
    foodEntries: [],
    waterEntries: [],
    targetCalories: DEFAULT_CALORIE_TARGET,
    targetWater: DEFAULT_WATER_TARGET
  };

  const totalCalories = currentDayStats.foodEntries.reduce((sum, entry) => sum + entry.calories, 0);
  const totalWater = currentDayStats.waterEntries.reduce((sum, entry) => sum + entry.amountMl, 0);

  const addFoodEntry = (entry: Omit<FoodEntry, 'id' | 'timestamp'>) => {
    const newEntry: FoodEntry = {
      ...entry,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now()
    };
    
    setData(prev => ({
      ...prev,
      [dateKey]: {
        ...currentDayStats,
        foodEntries: [...currentDayStats.foodEntries, newEntry]
      }
    }));
  };

  const addWater = (amount: number) => {
    const newEntry: WaterEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      amountMl: amount
    };

    setData(prev => ({
      ...prev,
      [dateKey]: {
        ...currentDayStats,
        waterEntries: [...currentDayStats.waterEntries, newEntry]
      }
    }));
  };

  const removeFoodEntry = (id: string) => {
    setData(prev => ({
      ...prev,
      [dateKey]: {
        ...currentDayStats,
        foodEntries: currentDayStats.foodEntries.filter(e => e.id !== id)
      }
    }));
  };

  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const context = canvasRef.current.getContext('2d');
    if (!context) return;

    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    context.drawImage(videoRef.current, 0, 0);
    
    const imageData = canvasRef.current.toDataURL('image/jpeg');
    stopCamera();
    
    setIsAnalyzing(true);
    const analysis = await analyzeFoodImage(imageData);
    setIsAnalyzing(false);

    if (analysis) {
      addFoodEntry({
        name: analysis.foodName,
        calories: analysis.calories,
        protein: analysis.protein,
        carbs: analysis.carbs,
        fat: analysis.fat,
        imageUrl: imageData
      });
    }
  };

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera", err);
      setShowCamera(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setShowCamera(false);
  };

  // --- UI Components ---

  const SkeuoButton = ({ children, onClick, className = "", active = false }: any) => (
    <button 
      onClick={onClick}
      className={`
        relative px-4 py-2 rounded-xl font-medium transition-all duration-200
        ${active 
          ? 'bg-zinc-300 shadow-[inset_2px_2px_5px_rgba(0,0,0,0.2),inset_-2px_-2px_5px_rgba(255,255,255,0.7)] text-zinc-800' 
          : 'bg-zinc-200 shadow-[4px_4px_8px_rgba(0,0,0,0.1),-4px_-4px_8px_rgba(255,255,255,0.8)] hover:shadow-[2px_2px_4px_rgba(0,0,0,0.1),-2px_-2px_4px_rgba(255,255,255,0.8)] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.2)] text-zinc-600'
        }
        ${className}
      `}
    >
      {children}
    </button>
  );

  const SkeuoCard = ({ children, className = "" }: any) => (
    <div className={`bg-zinc-100 rounded-3xl p-6 shadow-[8px_8px_16px_rgba(0,0,0,0.05),-8px_-8px_16px_rgba(255,255,255,0.8)] border border-white/20 ${className}`}>
      {children}
    </div>
  );

  const ProgressBar = ({ progress, color = "bg-emerald-400" }: { progress: number, color?: string }) => (
    <div className="w-full h-4 bg-zinc-200 rounded-full shadow-[inset_2px_2px_4px_rgba(0,0,0,0.1)] overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(progress * 100, 100)}%` }}
        className={`h-full ${color} shadow-[0_0_10px_rgba(0,0,0,0.1)]`}
      />
    </div>
  );

  const WeeklyStats = () => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      const key = format(d, 'yyyy-MM-dd');
      const dayData = data[key];
      return {
        name: format(d, 'EEE'),
        calories: dayData ? dayData.foodEntries.reduce((sum, e) => sum + e.calories, 0) : 0,
        water: dayData ? dayData.waterEntries.reduce((sum, e) => sum + e.amountMl, 0) : 0,
      };
    });

    return (
      <div className="space-y-8">
        <SkeuoCard>
          <h3 className="text-lg font-bold text-zinc-700 mb-4 flex items-center gap-2">
            <Utensils size={20} /> Weekly Calories
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7Days}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e2e2" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="calories" radius={[4, 4, 0, 0]}>
                  {last7Days.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.calories > DEFAULT_CALORIE_TARGET ? '#fb7185' : '#34d399'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SkeuoCard>

        <SkeuoCard>
          <h3 className="text-lg font-bold text-zinc-700 mb-4 flex items-center gap-2">
            <Droplets size={20} /> Weekly Water (ml)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7Days}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e2e2" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="water" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SkeuoCard>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-zinc-200 font-sans text-zinc-800 p-4 md:p-8">
      <div className="max-w-md mx-auto space-y-6">
        {/* Header */}
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-black tracking-tighter text-zinc-800 italic">VITATRACK</h1>
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Skeuomorphic Companion</p>
          </div>
          <SkeuoButton className="p-3">
            <SettingsIcon size={20} />
          </SkeuoButton>
        </header>

        {/* Navigation Tabs */}
        <div className="flex gap-2 p-1 bg-zinc-300/50 rounded-2xl shadow-[inset_2px_2px_5px_rgba(0,0,0,0.1)]">
          <button 
            onClick={() => setActiveTab('today')}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'today' ? 'bg-zinc-100 shadow-md text-zinc-800' : 'text-zinc-500'}`}
          >
            TODAY
          </button>
          <button 
            onClick={() => setActiveTab('stats')}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'stats' ? 'bg-zinc-100 shadow-md text-zinc-800' : 'text-zinc-500'}`}
          >
            SUMMARY
          </button>
        </div>

        {activeTab === 'today' ? (
          <div className="space-y-6">
            {/* Date Selector */}
            <div className="flex items-center justify-between px-2">
              <SkeuoButton onClick={() => setSelectedDate(subDays(selectedDate, 1))} className="p-2">
                <ChevronLeft size={20} />
              </SkeuoButton>
              <span className="font-bold text-zinc-700">
                {isSameDay(selectedDate, new Date()) ? 'Today' : format(selectedDate, 'MMM d, yyyy')}
              </span>
              <SkeuoButton onClick={() => setSelectedDate(addDays(selectedDate, 1))} className="p-2">
                <ChevronRight size={20} />
              </SkeuoButton>
            </div>

            {/* Calorie Card */}
            <SkeuoCard className="relative overflow-hidden">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-1">Calories</h2>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-zinc-800">{totalCalories}</span>
                    <span className="text-zinc-400 font-bold">/ {DEFAULT_CALORIE_TARGET}</span>
                  </div>
                </div>
                <div className="p-4 bg-emerald-100 rounded-2xl shadow-inner">
                  <Utensils className="text-emerald-600" size={24} />
                </div>
              </div>
              <ProgressBar progress={totalCalories / DEFAULT_CALORIE_TARGET} color={totalCalories > DEFAULT_CALORIE_TARGET ? "bg-rose-400" : "bg-emerald-400"} />
              
              <div className="mt-8 flex gap-4">
                <SkeuoButton 
                  onClick={startCamera}
                  className="flex-1 flex items-center justify-center gap-2 py-4 bg-zinc-800 text-white shadow-lg hover:bg-zinc-700"
                >
                  <Camera size={20} />
                  <span>AI SCAN</span>
                </SkeuoButton>
                <SkeuoButton className="p-4">
                  <Plus size={20} />
                </SkeuoButton>
              </div>
            </SkeuoCard>

            {/* Water Card */}
            <SkeuoCard>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-1">Hydration</h2>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-zinc-800">{totalWater}</span>
                    <span className="text-zinc-400 font-bold">ml / {DEFAULT_WATER_TARGET}</span>
                  </div>
                </div>
                <div className="p-4 bg-blue-100 rounded-2xl shadow-inner">
                  <Droplets className="text-blue-600" size={24} />
                </div>
              </div>
              
              <div className="flex justify-between gap-2 mt-4">
                {[250, 500, 750].map(amount => (
                  <SkeuoButton 
                    key={amount} 
                    onClick={() => addWater(amount)}
                    className="flex-1 py-3 text-xs font-bold"
                  >
                    +{amount}ml
                  </SkeuoButton>
                ))}
              </div>
            </SkeuoCard>

            {/* Recent Food Entries */}
            <div className="space-y-4">
              <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest px-2">Recent Meals</h3>
              <AnimatePresence mode="popLayout">
                {currentDayStats.foodEntries.length === 0 ? (
                  <p className="text-center py-8 text-zinc-400 font-medium italic">No meals logged yet...</p>
                ) : (
                  currentDayStats.foodEntries.slice().reverse().map((entry) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                    >
                      <SkeuoCard className="p-4 flex items-center gap-4">
                        {entry.imageUrl ? (
                          <img src={entry.imageUrl} alt={entry.name} className="w-12 h-12 rounded-xl object-cover shadow-sm" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-12 h-12 bg-zinc-200 rounded-xl flex items-center justify-center">
                            <Utensils size={20} className="text-zinc-400" />
                          </div>
                        )}
                        <div className="flex-1">
                          <h4 className="font-bold text-zinc-800">{entry.name}</h4>
                          <p className="text-xs font-bold text-zinc-500">{entry.calories} kcal</p>
                        </div>
                        <button 
                          onClick={() => removeFoodEntry(entry.id)}
                          className="p-2 text-zinc-300 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </SkeuoCard>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        ) : (
          <WeeklyStats />
        )}
      </div>

      {/* Camera Modal */}
      <AnimatePresence>
        {showCamera && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-50 flex flex-col"
          >
            <div className="relative flex-1 bg-zinc-900">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none">
                <div className="w-full h-full border-2 border-white/20 rounded-3xl" />
              </div>
              
              <button 
                onClick={stopCamera}
                className="absolute top-8 right-8 p-4 bg-white/10 backdrop-blur-md rounded-full text-white"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="h-48 bg-zinc-900 flex items-center justify-center gap-12">
              <div className="w-16 h-16 rounded-full border-2 border-white/20" />
              <button 
                onClick={handleCapture}
                className="w-20 h-20 bg-white rounded-full border-4 border-zinc-400 shadow-[0_0_20px_rgba(255,255,255,0.3)] active:scale-95 transition-transform"
              />
              <div className="w-16 h-16 rounded-full border-2 border-white/20" />
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Analyzing Overlay */}
      <AnimatePresence>
        {isAnalyzing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-zinc-900/80 backdrop-blur-md z-[60] flex items-center justify-center p-8"
          >
            <SkeuoCard className="max-w-xs w-full text-center py-12">
              <Loader2 className="animate-spin mx-auto mb-6 text-zinc-800" size={48} />
              <h3 className="text-xl font-black text-zinc-800 mb-2">AI ANALYZING...</h3>
              <p className="text-sm font-bold text-zinc-500">Estimating calories and nutrients from your photo.</p>
            </SkeuoCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
