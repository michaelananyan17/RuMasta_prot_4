import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/authcontext';
import { getAssignmentsByLevel, saveUserProgress, checkLevelCompletion } from '../services/assignmentService';
import LevelCompletionPopup from './LevelCompletionPopup';
import './AssignmentInterface.css';

function AssignmentInterface({ currentLevel = 'A1-1', onLevelChange, onAssignmentComplete }) {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [originalAssignments, setOriginalAssignments] = useState([]); // Store original for retry
  const [currentAssignmentIndex, setCurrentAssignmentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showCompletionPopup, setShowCompletionPopup] = useState(false);
  const [score, setScore] = useState(0);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [completedAssignments, setCompletedAssignments] = useState(0);
  const [assignmentHistory, setAssignmentHistory] = useState([]);
  const [totalAssignmentsInLevel, setTotalAssignmentsInLevel] = useState(0);
  const [hasFailedEarly, setHasFailedEarly] = useState(false); // Track if user failed early

  const currentAssignment = assignments[currentAssignmentIndex];
  const ASSIGNMENTS_PER_LEVEL = 10;

  useEffect(() => {
    loadAssignments();
  }, [currentLevel]);

  const getRandomSubset = (array, count) => {
    if (array.length <= count) return [...array];
    
    const shuffled = [...array].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  };

  const shuffleArray = (array) => {
    return [...array].sort(() => Math.random() - 0.5);
  };

  const shuffleOptionsOnly = (assignment) => {
    if (!assignment) return null;
    
    const incorrectAnswers = Array.isArray(assignment.incorrect_answers) 
      ? assignment.incorrect_answers 
      : [];
    const correctAnswer = assignment.correct_answer || '';
    
    const options = [
      ...incorrectAnswers,
      correctAnswer
    ].filter(option => option !== null && option !== undefined);
    
    const shuffledOptions = shuffleArray(options);
    
    return {
      ...assignment,
      id: assignment.id || Date.now() + Math.random(),
      options: shuffledOptions,
      completed: false,
      completedCorrectly: false
    };
  };

  const loadAssignments = async () => {
    try {
      setLoading(true);
      const assignmentsData = await getAssignmentsByLevel(currentLevel || 'A1-1');
      
      if (!assignmentsData || assignmentsData.length === 0) {
        console.warn(`No assignments found for level ${currentLevel}`);
        setAssignments([]);
        setOriginalAssignments([]);
        setCurrentAssignmentIndex(0);
        setTotalAssignmentsInLevel(0);
        return;
      }
      
      setTotalAssignmentsInLevel(assignmentsData.length);
      
      let selectedAssignments;
      if (assignmentsData.length >= ASSIGNMENTS_PER_LEVEL) {
        selectedAssignments = getRandomSubset(assignmentsData, ASSIGNMENTS_PER_LEVEL);
      } else {
        selectedAssignments = assignmentsData;
        console.warn(`Only ${assignmentsData.length} questions available for level ${currentLevel}, need ${ASSIGNMENTS_PER_LEVEL}`);
      }
      
      // Store original questions (without shuffled options)
      setOriginalAssignments([...selectedAssignments]);
      
      // Transform with shuffled options
      const transformedAssignments = selectedAssignments.map(assignment => {
        return shuffleOptionsOnly(assignment);
      }).filter(assignment => assignment !== null);
      
      const finalAssignments = transformedAssignments; // Keep question order, just shuffle options
      
      setAssignments(finalAssignments);
      setCurrentAssignmentIndex(0);
      setShowCompletionPopup(false);
      setSelectedAnswer(null);
      setShowResult(false);
      setAttempts(0);
      setScore(0);
      setTotalMistakes(0);
      setCompletedAssignments(0);
      setAssignmentHistory([]);
      setHasFailedEarly(false);
    } catch (error) {
      console.error('Error loading assignments:', error);
      setAssignments([]);
      setOriginalAssignments([]);
      setTotalAssignmentsInLevel(0);
    } finally {
      setLoading(false);
    }
  };

  const retryLevel = () => {
    if (originalAssignments.length === 0) {
      loadAssignments();
      return;
    }
    
    // Create new assignments with same questions but shuffled options
    const retryAssignments = originalAssignments.map(assignment => {
      return shuffleOptionsOnly(assignment);
    }).filter(assignment => assignment !== null);
    
    setAssignments(retryAssignments);
    setCurrentAssignmentIndex(0);
    setShowCompletionPopup(false);
    setSelectedAnswer(null);
    setShowResult(false);
    setAttempts(0);
    setScore(0);
    setTotalMistakes(0);
    setCompletedAssignments(0);
    setAssignmentHistory([]);
    setHasFailedEarly(false);
  };

  const getNextLevel = (currentLevel) => {
    const levels = ['A1-1', 'A1-2', 'A1-3', 'A2-1', 'A2-2', 'A2-3', 'B1-1', 'B1-2', 'B1-3', 'B2-1', 'B2-2', 'B2-3', 'C1-1', 'C1-2', 'C1-3', 'C2-1', 'C2-2', 'C2-3'];
    const currentIndex = levels.indexOf(currentLevel);
    return currentIndex < levels.length - 1 ? levels[currentIndex + 1] : null;
  };

  const handleAnswerSelect = (index) => {
    if (!showResult && currentAssignment) {
      setSelectedAnswer(index);
    }
  };

  const handleSubmit = async () => {
    if (selectedAnswer === null || !currentAssignment) return;

    const selectedOption = currentAssignment.options[selectedAnswer];
    const isCorrect = selectedOption === currentAssignment.correct_answer;
    
    setShowResult(true);
    setAttempts(prevAttempts => prevAttempts + 1);
    
    if (!currentAssignment.completed) {
      const updatedAssignments = [...assignments];
      updatedAssignments[currentAssignmentIndex] = {
        ...currentAssignment,
        completed: true,
        completedCorrectly: isCorrect && attempts === 0
      };
      setAssignments(updatedAssignments);
      
      if (isCorrect && attempts === 0) {
        setScore(prevScore => prevScore + 1);
        setCompletedAssignments(prev => prev + 1);
        setAssignmentHistory(prev => [...prev, { 
          assignmentId: currentAssignment.id, 
          completed: true, 
          attempts: attempts + 1 
        }]);
      } else if (!isCorrect) {
        setTotalMistakes(prevMistakes => prevMistakes + 1);
      }
    }

    if (user && currentAssignment.id) {
      try {
        await saveUserProgress(
          user.id, 
          currentAssignment.id, 
          isCorrect, 
          attempts + 1
        );
      } catch (error) {
        console.error('Error saving progress:', error);
      }
    }
  };

  const handleContinue = async () => {
    setShowResult(false);
    setSelectedAnswer(null);
    setAttempts(0);
    
    const isLastQuestion = currentAssignmentIndex >= ASSIGNMENTS_PER_LEVEL - 1;
    
    if (!isLastQuestion) {
      setCurrentAssignmentIndex(prevIndex => prevIndex + 1);
    } else {
      // MARK: ALWAYS show popup after 10th question
      // Mark the current assignment as completed
      const updatedAssignments = [...assignments];
      if (currentAssignment) {
        updatedAssignments[currentAssignmentIndex] = {
          ...currentAssignment,
          completed: true
        };
      }
      setAssignments(updatedAssignments);
      
      // Calculate if user passed (8/10 or better = 3 or fewer mistakes)
      const passingGrade = 8;
      const passed = score >= passingGrade; // This is correct: 8+ correct means passed
      
      // Save level completion to database
      if (user) {
        try {
          await checkLevelCompletion(user.id, currentLevel, {
            completed: passed,
            score: score,
            totalQuestions: ASSIGNMENTS_PER_LEVEL,
            mistakes: totalMistakes,
            assignmentsCompleted: completedAssignments,
            passingGrade: passingGrade,
            totalAvailableInLevel: totalAssignmentsInLevel
          });
        } catch (error) {
          console.error('Error saving level completion:', error);
        }
      }
      
      // ALWAYS show completion popup after 10th question
      setShowCompletionPopup(true);
      
      // Callback if provided
      if (onAssignmentComplete) {
        onAssignmentComplete({
          level: currentLevel,
          completed: passed,
          score: score,
          totalQuestions: ASSIGNMENTS_PER_LEVEL,
          mistakes: totalMistakes,
          assignmentsCompleted: completedAssignments,
          passingGrade: passingGrade,
          totalAvailableInLevel: totalAssignmentsInLevel
        });
      }
    }
  };

  const handleNextLevel = () => {
    const nextLevel = getNextLevel(currentLevel);
    setShowCompletionPopup(false);
    
    if (nextLevel && onLevelChange) {
      onLevelChange(nextLevel);
      // Reload assignments for the new level
      setTimeout(() => {
        loadAssignments();
      }, 100);
    } else if (nextLevel) {
      window.dispatchEvent(new CustomEvent('levelChange', {
        detail: { 
          level: nextLevel,
          timestamp: Date.now()
        }
      }));
      
      window.history.pushState({}, '', `/?level=${nextLevel}`);
      loadAssignments();
    } else {
      console.log('Congratulations! You have completed all available levels.');
      alert('Congratulations! You have completed all available levels.');
      // Just close the popup and stay on current level
      setShowCompletionPopup(false);
    }
  };

  const handleRetryLevel = () => {
    setShowCompletionPopup(false);
    retryLevel(); // Use retry function instead of loadAssignments
  };

  const handleClosePopup = () => {
    setShowCompletionPopup(false);
    // User can continue viewing assignments or go back to dashboard
  };

  if (loading) {
    return (
      <div className="assignment-interface compact">
        <div className="loading">
          Loading questions for level {currentLevel}...
        </div>
      </div>
    );
  }

  if (!assignments || assignments.length === 0) {
    return (
      <div className="assignment-interface compact">
        <div className="error">
          <h3>No assignments available</h3>
          <p>No assignments found for level {currentLevel}.</p>
          <button onClick={loadAssignments} className="retry-button">
            Try Again
          </button>
          {onLevelChange && (
            <button 
              onClick={() => onLevelChange('A1-1')}
              className="home-button"
              style={{marginLeft: '10px'}}
            >
              Go to First Level
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!currentAssignment) {
    return (
      <div className="assignment-interface compact">
        <div className="error">
          <h3>Assignment Error</h3>
          <p>Unable to load current assignment.</p>
          <button onClick={loadAssignments} className="retry-button">
            Reload Assignments
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="assignment-interface compact">
      <div className="assignment-content">
        <h3 className="question">{currentAssignment.question_text}</h3>
        
        {currentAssignment.image_url && (
          <div className="question-image">
            <img src={currentAssignment.image_url} alt="Question illustration" />
          </div>
        )}
        
        <div className="options-container">
          {currentAssignment.options && currentAssignment.options.map((option, index) => (
            <div
              key={index}
              className={`option ${selectedAnswer === index ? 'selected' : ''} ${
                showResult ? (option === currentAssignment.correct_answer ? 'correct' : 'incorrect') : ''
              }`}
              onClick={() => handleAnswerSelect(index)}
            >
              <span className="option-letter">{String.fromCharCode(65 + index)}</span>
              <span className="option-text">{option}</span>
              {showResult && option === currentAssignment.correct_answer && (
                <span className="correct-indicator">✓</span>
              )}
            </div>
          ))}
        </div>
        
        {showResult && (
          <div className={`result ${currentAssignment.options[selectedAnswer] === currentAssignment.correct_answer ? 'success' : 'error'}`}>
            {currentAssignment.options[selectedAnswer] === currentAssignment.correct_answer ? (
              <div>
                <h4>✅ Correct!</h4>
                <p className="explanation">{currentAssignment.explanation}</p>
                <div className="result-stats">
                  <span>Attempts: {attempts}</span>
                  <span>Score: {score}/{ASSIGNMENTS_PER_LEVEL}</span>
                  <span>Progress: {currentAssignmentIndex + 1}/{ASSIGNMENTS_PER_LEVEL}</span>
                </div>
              </div>
            ) : (
              <div>
                <h4>❌ Incorrect</h4>
                <p>The correct answer is: <strong>{currentAssignment.correct_answer}</strong></p>
                <p className="explanation">{currentAssignment.explanation}</p>
                <div className="result-stats">
                  <span>Attempts: {attempts}</span>
                  <span>Score: {score}/{ASSIGNMENTS_PER_LEVEL}</span>
                  <span>Mistakes: {totalMistakes}</span>
                  <span>Remaining: {ASSIGNMENTS_PER_LEVEL - (currentAssignmentIndex + 1)}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      <div className="assignment-footer">
        {!showResult ? (
          <button 
            className={`submit-button ${selectedAnswer === null ? 'disabled' : ''}`}
            onClick={handleSubmit}
            disabled={selectedAnswer === null}
          >
            {selectedAnswer === null ? 'Select an Answer' : 'Check Answer'}
          </button>
        ) : (
          <button className="continue-button" onClick={handleContinue}>
            {currentAssignmentIndex < ASSIGNMENTS_PER_LEVEL - 1 ? 
              'Continue to Next Question →' : 
              'Finish Level - View Results'
            }
          </button>
        )}
      </div>
      
      {/* MARK: POPUP WILL ALWAYS SHOW AFTER 10TH QUESTION */}
      {showCompletionPopup && (
        <LevelCompletionPopup
          username={user?.user_metadata?.username || user?.email?.split('@')[0] || 'Student'}
          currentLevel={currentLevel}
          nextLevel={getNextLevel(currentLevel)}
          mistakes={totalMistakes}
          score={score}
          totalQuestions={ASSIGNMENTS_PER_LEVEL}
          onNextLevel={handleNextLevel}
          onRetry={handleRetryLevel}
          onClose={handleClosePopup}
        />
      )}
    </div>
  );
}

export default AssignmentInterface;