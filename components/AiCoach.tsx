import React from 'react';
import { AiAdviceResponse } from '../types';
import { Lightbulb, CheckCircle2, MessageSquare } from 'lucide-react';

interface Props {
  advice: AiAdviceResponse | null;
  onClose: () => void;
}

const AiCoach: React.FC<Props> = ({ advice, onClose }) => {
  if (!advice) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <span className="text-2xl">🤖</span> AI Career Coach
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          {/* Analysis */}
          <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
            <h3 className="text-indigo-900 font-semibold mb-2 flex items-center gap-2">
              <Lightbulb className="w-5 h-5" />
              Profile Analysis
            </h3>
            <p className="text-indigo-800 text-sm leading-relaxed">
              {advice.analysis}
            </p>
          </div>

          {/* Recommended Skills */}
          <div>
            <h3 className="text-slate-800 font-semibold mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Recommended Skills to Acquire
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {advice.recommendedSkills.map((skill, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-center font-medium text-slate-700 shadow-sm">
                  {skill}
                </div>
              ))}
            </div>
          </div>

          {/* Mock Interview */}
          <div>
             <h3 className="text-slate-800 font-semibold mb-3 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-violet-500" />
              Mock Interview Questions
            </h3>
            <div className="space-y-2">
               {advice.mockInterviewQuestions.map((q, idx) => (
                 <div key={idx} className="p-3 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 shadow-sm flex gap-3">
                   <span className="font-bold text-slate-300">0{idx + 1}</span>
                   {q}
                 </div>
               ))}
            </div>
          </div>
        </div>
        
        <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
          <button 
            onClick={onClose}
            className="w-full bg-slate-900 text-white py-2.5 rounded-lg font-medium hover:bg-slate-800 transition-colors"
          >
            Close & Return to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default AiCoach;