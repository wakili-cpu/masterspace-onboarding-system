import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { CheckCircle, Clock, Circle, FileText, HelpCircle, ArrowLeft, Award, Calendar, AlertTriangle, Filter, Search } from 'lucide-react';
import toast from 'react-hot-toast';

function TaskList() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [filteredAssignments, setFilteredAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const navigate = useNavigate();

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    filterTasks();
  }, [assignments, searchTerm, statusFilter, typeFilter]);

  const fetchTasks = async () => {
    try {
      const response = await axios.get('/api/tasks');
      setAssignments(response.data);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const filterTasks = () => {
    let filtered = [...assignments];
    
    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(a => 
        a.task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.task.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Status filter
    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(a => a.status === statusFilter);
    }
    
    // Type filter
    if (typeFilter !== 'ALL') {
      filtered = filtered.filter(a => a.task.type === typeFilter);
    }
    
    setFilteredAssignments(filtered);
  };

  const updateStatus = async (assignmentId, status) => {
    try {
      await axios.patch(`/api/tasks/${assignmentId}/status`, { status });
      fetchTasks();
      toast.success('Status updated');
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Failed to update status');
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'COMPLETED': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'IN_PROGRESS': return <Clock className="w-5 h-5 text-yellow-500" />;
      default: return <Circle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getTaskIcon = (type) => {
    switch(type) {
      case 'QUIZ': return <HelpCircle className="w-5 h-5 text-purple-500" />;
      case 'SUBMISSION': return <FileText className="w-5 h-5 text-blue-500" />;
      default: return <CheckCircle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isOverdue = (dueDate, status) => {
    if (!dueDate) return false;
    if (status === 'COMPLETED') return false;
    return new Date(dueDate) < new Date();
  };

  const formatDueDate = (dueDate) => {
    if (!dueDate) return null;
    const date = new Date(dueDate);
    const today = new Date();
    const diffDays = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} days`;
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    return `Due in ${diffDays} days`;
  };

  const totalTasks = assignments.length;
  const completedTasks = assignments.filter(a => a.status === 'COMPLETED').length;
  const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => navigate(user?.role === 'MANAGER' ? '/manager' : '/employee')}
            className="flex items-center text-gray-600 hover:text-gray-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Dashboard
          </button>
          <div className="text-sm text-gray-500">
            {completedTasks} of {totalTasks} tasks completed
          </div>
        </div>
        
        {/* Progress Card */}
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl shadow-lg p-6 mb-8 text-white">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-2xl font-bold">Your Onboarding Tasks</h1>
              <p className="text-orange-100 mt-1">Track and complete your onboarding journey</p>
            </div>
            <Award className="w-12 h-12 text-orange-200" />
          </div>
          
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-2">
              <span>Overall Progress</span>
              <span className="font-semibold">{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-orange-400 rounded-full h-3">
              <div 
                className="bg-white h-3 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex justify-between mt-2 text-sm">
              <span>{completedTasks} completed</span>
              <span>{totalTasks - completedTasks} remaining</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              />
            </div>
            
            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              >
                <option value="ALL">All Status</option>
                <option value="NOT_STARTED">Not Started</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
            
            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="SIMPLE">Simple Tasks</option>
              <option value="QUIZ">Quizzes</option>
              <option value="SUBMISSION">Submissions</option>
            </select>
          </div>
        </div>

        {/* Tasks List */}
        <div className="space-y-4">
          {filteredAssignments.length === 0 ? (
            <div className="bg-white rounded-2xl shadow p-12 text-center">
              <CheckCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No tasks found</p>
              <p className="text-gray-400 text-sm">Try changing your filters or check back later</p>
            </div>
          ) : (
            filteredAssignments.map((assignment) => {
              const overdue = isOverdue(assignment.dueDate, assignment.status);
              const dueDateText = formatDueDate(assignment.dueDate);
              const typeIcon = getTaskIcon(assignment.task.type);
              
              return (
                <div key={assignment.id} className={`bg-white rounded-2xl shadow hover:shadow-lg transition-all duration-200 p-6 ${overdue ? 'border-l-4 border-l-red-500' : ''}`}>
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      <div className="mt-1">
                        {getStatusIcon(assignment.status)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center flex-wrap gap-2 mb-2">
                          {typeIcon}
                          <h3 className="font-semibold text-lg text-gray-800">
                            {assignment.task.title}
                          </h3>
                          <span className={`text-xs px-2 py-1 rounded-full ${getStatusBadge(assignment.status)}`}>
                            {assignment.status.replace('_', ' ')}
                          </span>
                          {overdue && (
                            <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-800 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              Overdue
                            </span>
                          )}
                        </div>
                        <p className="text-gray-600 text-sm mb-3">{assignment.task.description}</p>
                        
                        {dueDateText && (
                          <div className="flex items-center gap-2 mb-3 text-sm">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span className={overdue ? 'text-red-600 font-medium' : 'text-gray-500'}>
                              {dueDateText}
                            </span>
                          </div>
                        )}
                        
                        {/* Score Display */}
                        {assignment.submissions.length > 0 && assignment.submissions[0].score !== null && (
                          <div className="mb-3">
                            <span className={`text-sm font-semibold px-3 py-1 rounded-full ${
                              assignment.submissions[0].score >= 80 ? 'bg-green-100 text-green-800' :
                              assignment.submissions[0].score >= 60 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              Score: {Math.round(assignment.submissions[0].score)}%
                            </span>
                            {assignment.submissions[0].feedback && (
                              <p className="text-sm text-gray-500 mt-2">
                                📝 Feedback: {assignment.submissions[0].feedback}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col space-y-2 mt-4 md:mt-0 md:ml-4">
                      {assignment.task.assessments && assignment.status !== 'COMPLETED' && (
                        <button
                          onClick={() => navigate(`/assessment/${assignment.id}`)}
                          className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 text-sm font-medium transition shadow-sm"
                        >
                          {assignment.task.assessments.type === 'QUIZ' ? '📝 Take Quiz' : '📤 Submit Work'}
                        </button>
                      )}
                      <select
                        value={assignment.status}
                        onChange={(e) => updateStatus(assignment.id, e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-white cursor-pointer"
                      >
                        <option value="NOT_STARTED">📋 Not Started</option>
                        <option value="IN_PROGRESS">🔄 In Progress</option>
                        <option value="COMPLETED">✅ Completed</option>
                      </select>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        
        {/* Completion Message */}
        {progress === 100 && (
          <div className="mt-8 p-6 bg-green-50 border border-green-200 rounded-2xl text-center animate-fadeIn">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-green-700">Congratulations! 🎉</h3>
            <p className="text-green-600 mt-2">You've completed all onboarding tasks!</p>
            <p className="text-green-500 text-sm mt-1">Your manager will review your progress</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default TaskList;