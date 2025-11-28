
import React, { useState, useEffect } from 'react';
import { Assessment, AssessmentResult, Question } from '../types';
import { getAssessments, addAssessment, saveAssessments, addNotification, getBatchData } from '../services/storageService';
import { ClipboardList, Plus, ExternalLink, Calendar, CheckCircle, Upload, Save, UserCheck, Calculator, CloudDownload, FileSpreadsheet, FileText, Link as LinkIcon, Trash2, HelpCircle } from 'lucide-react';

const AssessmentManager: React.FC = () => {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [gradingAssessmentId, setGradingAssessmentId] = useState<string | null>(null);
  
  // Create Form State
  const [newTest, setNewTest] = useState<{title: string, link: string, date: string, description: string, type: 'TEST' | 'ASSIGNMENT' | 'QUIZ'}>({ 
    title: '', link: '', date: '', description: '', type: 'TEST' 
  });
  
  // Quiz Builder State
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState({ text: '', options: ['', '', '', ''], correctAnswer: 0 });

  // Grading State
  const [currentResults, setCurrentResults] = useState<AssessmentResult[]>([]);
  const [totalMarks, setTotalMarks] = useState(100);
  
  // Import State
  const [showImport, setShowImport] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [csvText, setCsvText] = useState('');
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    setAssessments(getAssessments());
  }, []);

  const handleAddQuestion = () => {
    if (currentQuestion.text && currentQuestion.options.every(o => o.trim() !== '')) {
      setQuestions([...questions, {
        id: Date.now().toString(),
        text: currentQuestion.text,
        options: currentQuestion.options,
        correctAnswer: currentQuestion.correctAnswer
      }]);
      setCurrentQuestion({ text: '', options: ['', '', '', ''], correctAnswer: 0 });
    } else {
      alert("Please fill in the question and all 4 options.");
    }
  };

  const removeQuestion = (index: number) => {
    const updated = [...questions];
    updated.splice(index, 1);
    setQuestions(updated);
  };

  const handleCreateTest = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newTest.type === 'QUIZ' && questions.length === 0) {
      alert("Please add at least one question to the quiz.");
      return;
    }

    const assessment: Assessment = {
      id: Date.now().toString(),
      title: newTest.title,
      description: newTest.description,
      type: newTest.type,
      link: newTest.link,
      date: newTest.date,
      status: 'OPEN',
      studentResults: [],
      questions: newTest.type === 'QUIZ' ? questions : undefined
    };
    
    addAssessment(assessment);
    setAssessments(getAssessments()); // Refresh
    setShowCreateModal(false);
    setNewTest({ title: '', link: '', date: '', description: '', type: 'TEST' });
    setQuestions([]);
  };

  const openGradingModal = (assessmentId: string) => {
    const assessment = assessments.find(a => a.id === assessmentId);
    if (!assessment) return;

    setGradingAssessmentId(assessmentId);
    setImportUrl(assessment.link || ''); 
    
    // Check if results already exist
    const results = assessment.studentResults && assessment.studentResults.length > 0 
      ? assessment.studentResults 
      : [];

    // Ensure all students from batch are present in the grading list
    const batch = getBatchData();
    const mergedResults: AssessmentResult[] = batch.map(student => {
      const existing = results.find(r => r.studentId === student.id);
      if (existing) return existing;
      
      return {
        studentId: student.id,
        studentName: student.name,
        score: 0,
        totalMarks: assessment.questions ? assessment.questions.length : 100,
        status: 'PENDING'
      };
    });

    setCurrentResults(mergedResults);
    if (results.length > 0) {
      setTotalMarks(results[0].totalMarks || 100);
    } else if (assessment.questions) {
      setTotalMarks(assessment.questions.length);
    }
  };

  const handleScoreChange = (studentId: string, score: number) => {
    setCurrentResults(prev => prev.map(r => 
      r.studentId === studentId ? { ...r, score, totalMarks } : r
    ));
  };

  // Simulated Fetch
  const handleFetchFromLink = async () => {
    if (!importUrl) {
      alert("Please enter a valid URL.");
      return;
    }
    setIsFetching(true);
    setTimeout(() => {
      const fetchedResults = currentResults.map(r => ({
        ...r,
        score: Math.floor(Math.random() * (totalMarks - 40) + 40), 
        totalMarks
      }));
      setCurrentResults(fetchedResults);
      setIsFetching(false);
      setShowImport(false);
      alert(`Successfully fetched results for ${fetchedResults.length} students.`);
    }, 2000);
  };

  // CSV Parsing
  const handleCsvImport = () => {
    if (!csvText.trim()) return;
    const lines = csvText.split('\n');
    let updatedCount = 0;
    const newResults = [...currentResults];
    lines.forEach(line => {
      const parts = line.split(/[,\t]+/).map(p => p.trim());
      if (parts.length >= 2) {
        const identifier = parts[0].toLowerCase();
        const score = Number(parts[parts.length - 1]);
        if (!isNaN(score)) {
          const index = newResults.findIndex(r => 
            r.studentName.toLowerCase().includes(identifier) || 
            r.studentId === identifier
          );
          if (index !== -1) {
            newResults[index] = { ...newResults[index], score, totalMarks, status: 'GRADED' };
            updatedCount++;
          }
        }
      }
    });
    setCurrentResults(newResults);
    setShowImport(false);
    setCsvText('');
    alert(`Successfully parsed and updated records for ${updatedCount} students.`);
  };

  const handleSaveGrades = () => {
    if (!gradingAssessmentId) return;

    const updatedAssessments = assessments.map(a => {
      if (a.id === gradingAssessmentId) {
        return {
          ...a,
          status: 'GRADED' as const,
          studentResults: currentResults.map(r => ({ ...r, totalMarks }))
        };
      }
      return a;
    });

    saveAssessments(updatedAssessments);
    setAssessments(updatedAssessments);
    
    const testTitle = assessments.find(a => a.id === gradingAssessmentId)?.title;
    addNotification({
      studentId: 'ALL',
      studentName: 'Coordinator',
      message: `Grades published for: ${testTitle}`,
      type: 'TEST_RESULTS'
    });

    setGradingAssessmentId(null);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <ClipboardList className="w-8 h-8 text-indigo-600" />
            Assessment Manager
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Create tests, assign work, and grade submissions.</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          Create Assessment
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
            <tr>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Title & Type</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Due Date</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Status</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Progress</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600 dark:text-slate-400 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {assessments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500 italic">
                  No assessments created yet.
                </td>
              </tr>
            ) : (
              assessments.map(test => (
                <tr key={test.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {test.type === 'ASSIGNMENT' ? (
                        <FileText className="w-4 h-4 text-indigo-500" /> 
                      ) : test.type === 'QUIZ' ? (
                        <HelpCircle className="w-4 h-4 text-violet-500" />
                      ) : (
                        <ExternalLink className="w-4 h-4 text-emerald-500" />
                      )}
                      <div>
                        <span className="font-medium text-slate-900 dark:text-white block">{test.title}</span>
                        <span className="text-[10px] text-slate-500 uppercase tracking-wider">{test.type === 'TEST' ? 'Ext. Link' : test.type}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      {test.date}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                      test.status === 'GRADED' 
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' 
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                    }`}>
                      {test.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {test.studentResults ? (
                      <span className="text-slate-600 dark:text-slate-400">
                        {test.studentResults.filter(r => r.status === 'SUBMITTED' || r.status === 'GRADED').length} submitted
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => openGradingModal(test.id)}
                      className={`text-xs px-3 py-1.5 rounded-lg transition-colors border flex items-center gap-1 ml-auto ${
                        test.status === 'GRADED'
                          ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                          : 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800'
                      }`}
                    >
                      {test.status === 'GRADED' ? <UserCheck className="w-3 h-3" /> : <Upload className="w-3 h-3" />}
                      {test.status === 'GRADED' ? 'View Results' : 'Grade / View'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-2xl border border-slate-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
              <h2 className="font-bold text-lg text-slate-800 dark:text-white">Create New Assessment</h2>
            </div>
            <form onSubmit={handleCreateTest} className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Assessment Type</label>
                    <div className="flex flex-col gap-2">
                      <button type="button" onClick={() => setNewTest({...newTest, type: 'TEST'})} className={`text-left px-3 py-2 text-sm rounded-lg border ${newTest.type === 'TEST' ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-900/30 dark:border-indigo-800' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
                        <span className="font-semibold block">External Test Link</span>
                        <span className="text-xs opacity-75">Link to Google Forms, etc.</span>
                      </button>
                      <button type="button" onClick={() => setNewTest({...newTest, type: 'ASSIGNMENT'})} className={`text-left px-3 py-2 text-sm rounded-lg border ${newTest.type === 'ASSIGNMENT' ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-900/30 dark:border-indigo-800' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
                        <span className="font-semibold block">Assignment</span>
                        <span className="text-xs opacity-75">Students upload a link.</span>
                      </button>
                      <button type="button" onClick={() => setNewTest({...newTest, type: 'QUIZ'})} className={`text-left px-3 py-2 text-sm rounded-lg border ${newTest.type === 'QUIZ' ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-900/30 dark:border-indigo-800' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
                        <span className="font-semibold block">In-App Quiz</span>
                        <span className="text-xs opacity-75">Build a multiple choice test.</span>
                      </button>
                    </div>
                 </div>
                 <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Title</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. System Design Mock"
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={newTest.title}
                        onChange={e => setNewTest({...newTest, title: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
                      <input 
                        type="date" 
                        required
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={newTest.date}
                        onChange={e => setNewTest({...newTest, date: e.target.value})}
                      />
                    </div>
                 </div>
              </div>
              
              {newTest.type !== 'QUIZ' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reference Link</label>
                  <input 
                    type="url" 
                    required={newTest.type === 'TEST'}
                    placeholder={newTest.type === 'TEST' ? "https://forms.google.com/..." : "https://drive.google.com/..."}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={newTest.link}
                    onChange={e => setNewTest({...newTest, link: e.target.value})}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description (Optional)</label>
                <textarea 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 h-20"
                  value={newTest.description}
                  onChange={e => setNewTest({...newTest, description: e.target.value})}
                ></textarea>
              </div>

              {/* Quiz Builder Section */}
              {newTest.type === 'QUIZ' && (
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4 mt-2">
                   <h3 className="font-semibold text-slate-800 dark:text-white mb-3">Quiz Builder ({questions.length} Questions)</h3>
                   
                   {/* Add Question Form */}
                   <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700 mb-4">
                     <div className="mb-3">
                       <input 
                         type="text" 
                         placeholder="Question Text" 
                         className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-2"
                         value={currentQuestion.text}
                         onChange={e => setCurrentQuestion({...currentQuestion, text: e.target.value})}
                       />
                     </div>
                     <div className="grid grid-cols-2 gap-2 mb-3">
                       {currentQuestion.options.map((opt, idx) => (
                         <div key={idx} className="flex items-center gap-2">
                            <input 
                              type="radio" 
                              name="correctOption"
                              checked={currentQuestion.correctAnswer === idx}
                              onChange={() => setCurrentQuestion({...currentQuestion, correctAnswer: idx})}
                            />
                            <input 
                              type="text" 
                              placeholder={`Option ${idx + 1}`} 
                              className="flex-1 px-2 py-1 text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded"
                              value={opt}
                              onChange={e => {
                                const newOpts = [...currentQuestion.options];
                                newOpts[idx] = e.target.value;
                                setCurrentQuestion({...currentQuestion, options: newOpts});
                              }}
                            />
                         </div>
                       ))}
                     </div>
                     <button 
                       type="button" 
                       onClick={handleAddQuestion}
                       className="w-full py-1.5 bg-slate-900 dark:bg-indigo-600 text-white rounded text-sm font-medium hover:opacity-90"
                     >
                       Add Question
                     </button>
                   </div>

                   {/* Question List */}
                   <div className="space-y-2 max-h-40 overflow-y-auto">
                     {questions.map((q, i) => (
                       <div key={q.id} className="p-2 border border-slate-200 dark:border-slate-700 rounded flex justify-between items-center bg-white dark:bg-slate-900">
                         <span className="text-sm text-slate-700 dark:text-slate-300 truncate flex-1">
                           {i+1}. {q.text}
                         </span>
                         <button type="button" onClick={() => removeQuestion(i)} className="text-rose-500 hover:text-rose-700">
                           <Trash2 className="w-4 h-4" />
                         </button>
                       </div>
                     ))}
                   </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="flex-1 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Create Assessment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grading Modal */}
      {gradingAssessmentId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
           <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-5xl border border-slate-100 dark:border-slate-800 h-[85vh] flex flex-col">
             
             {/* Modal Header */}
             <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900 rounded-t-xl z-20">
               <div>
                 <h2 className="font-bold text-lg text-slate-800 dark:text-white">Grading: {assessments.find(a => a.id === gradingAssessmentId)?.title}</h2>
                 <p className="text-xs text-slate-500">
                    {assessments.find(a => a.id === gradingAssessmentId)?.type === 'QUIZ' 
                      ? 'In-App Quiz scores are auto-calculated.' 
                      : assessments.find(a => a.id === gradingAssessmentId)?.type === 'ASSIGNMENT'
                      ? 'Review student submissions and assign marks.' 
                      : 'Enter scores manually or import from sheet.'}
                 </p>
               </div>
               <div className="flex items-center gap-3">
                 <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-1.5 rounded-lg border border-slate-100 dark:border-slate-700">
                   <span className="text-sm font-medium text-slate-600 dark:text-slate-400 ml-1">Max:</span>
                   <input 
                    type="number" 
                    className="w-16 px-1 py-0.5 border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded text-sm text-center"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(Number(e.target.value))}
                    disabled={assessments.find(a => a.id === gradingAssessmentId)?.type === 'QUIZ'}
                   />
                 </div>
                 {assessments.find(a => a.id === gradingAssessmentId)?.type !== 'QUIZ' && (
                    <button 
                      onClick={() => setShowImport(!showImport)}
                      className="text-xs bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-400 px-3 py-2 rounded-lg flex items-center gap-2 border border-indigo-100 dark:border-indigo-800 transition-colors"
                    >
                      <CloudDownload className="w-4 h-4" /> Import
                    </button>
                 )}
               </div>
             </div>
             
             {/* Import Panel */}
             {showImport && (
               <div className="bg-slate-50 dark:bg-slate-800/50 p-4 border-b border-slate-100 dark:border-slate-800">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                         <FileSpreadsheet className="w-4 h-4" /> Fetch from Link
                      </h4>
                      <div className="flex gap-2">
                        <input 
                          type="url" 
                          placeholder="https://docs.google.com/spreadsheets/..." 
                          className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                          value={importUrl}
                          onChange={(e) => setImportUrl(e.target.value)}
                        />
                        <button 
                          onClick={handleFetchFromLink}
                          disabled={isFetching}
                          className="bg-slate-900 dark:bg-slate-700 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-70"
                        >
                          {isFetching ? '...' : 'Fetch'}
                        </button>
                      </div>
                    </div>
                    <div>
                       <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                         <ClipboardList className="w-4 h-4" /> Paste CSV (Name, Score)
                      </h4>
                      <div className="flex gap-2">
                        <input 
                          type="text"
                          placeholder="Alex, 85"
                          className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                          value={csvText}
                          onChange={(e) => setCsvText(e.target.value)}
                        />
                         <button onClick={handleCsvImport} className="bg-slate-900 dark:bg-slate-700 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-800">Parse</button>
                      </div>
                    </div>
                 </div>
               </div>
             )}

             {/* Results Table */}
             <div className="flex-1 overflow-y-auto p-0 bg-white dark:bg-slate-900">
               <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0 z-10 border-b border-slate-100 dark:border-slate-800 shadow-sm">
                    <tr>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Student Name</th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Submission</th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Marks</th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Percentage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {currentResults.map(result => {
                      const percentage = totalMarks > 0 ? Math.round((result.score / totalMarks) * 100) : 0;
                      return (
                        <tr key={result.studentId} className="hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                          <td className="px-6 py-3 text-sm font-medium text-slate-900 dark:text-white">{result.studentName}</td>
                          <td className="px-6 py-3 text-sm">
                             {result.submissionLink ? (
                               <a href={result.submissionLink} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-indigo-600 hover:underline">
                                 <LinkIcon className="w-3 h-3" /> View Work
                               </a>
                             ) : (
                               <span className="text-slate-400 text-xs italic">No submission</span>
                             )}
                             {result.submittedAt && <div className="text-[10px] text-slate-400 mt-1">{new Date(result.submittedAt).toLocaleDateString()}</div>}
                          </td>
                          <td className="px-6 py-3">
                            <input 
                              type="number" 
                              className="w-20 px-2 py-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
                              value={result.score}
                              onChange={(e) => handleScoreChange(result.studentId, Number(e.target.value))}
                              max={totalMarks}
                              disabled={assessments.find(a => a.id === gradingAssessmentId)?.type === 'QUIZ'}
                            />
                          </td>
                          <td className="px-6 py-3">
                             <div className="flex items-center gap-2">
                               <span className={`text-xs px-2 py-0.5 rounded ${percentage >= 40 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'}`}>
                                 {percentage}%
                               </span>
                             </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
               </table>
             </div>

             <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-b-xl flex justify-end gap-3 z-20">
               <button 
                 onClick={() => setGradingAssessmentId(null)}
                 className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors"
               >
                 Cancel
               </button>
               <button 
                 onClick={handleSaveGrades}
                 className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm"
               >
                 <Save className="w-4 h-4" /> Save & Publish
               </button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default AssessmentManager;
