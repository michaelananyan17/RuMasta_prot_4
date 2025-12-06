import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/authcontext';
import { getAllLevels, updateUserLevel, canProgressToNextLevel } from '../services/levelService';
import './LevelSelection.css';

function LevelSelection({ onLevelSelect, currentLevel, onBackToDashboard }) {
  const { user } = useAuth();
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLevels();
  }, []);

  const loadLevels = async () => {
    try {
      const levelsData = await getAllLevels();
      // Check which levels should be unlocked
      const levelsWithStatus = await Promise.all(
        levelsData.map(async (level) => ({
          ...level,
          unlocked: level.unlocked || await canProgressToNextLevel(user.id, level.id)
        }))
      );
      setLevels(levelsWithStatus);
    } catch (error) {
      console.error('Error loading levels:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLevelSelect = async (level) => {
    if (!level.unlocked) return;
    
    if (user) {
      await updateUserLevel(user.id, level.id);
    }
    onLevelSelect(level.id);
  };

  const getCurrentLevelName = () => {
    const current = levels.find(level => level.id === currentLevel);
    return current ? current.name : 'Not set';
  };

  const getNextLevel = () => {
    const currentIndex = levels.findIndex(level => level.id === currentLevel);
    if (currentIndex < levels.length - 1) {
      return levels[currentIndex + 1];
    }
    return null;
  };

  if (loading) {
    return <div className="loading">Loading levels...</div>;
  }

  const nextLevel = getNextLevel();

  return (
    <div className="level-selection">
      {/* Back to Dashboard link */}
      <a href="#" className="dashboard-back" onClick={(e) => {
        e.preventDefault();
        onBackToDashboard && onBackToDashboard();
      }}>
        Back to Dashboard
      </a>

      <h1>Select Your Level</h1>
      
      <div className="levels-container">
        {levels.map((level) => (
          <div
            key={level.id}
            className={`level-card ${level.unlocked ? 'unlocked' : 'locked'} ${
              currentLevel === level.id ? 'active' : ''
            }`}
            onClick={() => handleLevelSelect(level)}
          >
            <div className="level-icon">
              {level.unlocked ? '🎯' : '🔒'}
            </div>
            <div className="level-content">
              <h3>
                {level.name}
                {currentLevel === level.id && <span className="current-badge">Current</span>}
              </h3>
              <p className="level-description">{level.description}</p>
            </div>
            {!level.unlocked && (
              <div className="locked-overlay">
                Complete previous level to unlock
              </div>
            )}
          </div>
        ))}
      </div>

      {/* App info section */}
      <div className="app-info">
        <h2>RuMasta App - Learn Russian Grammar Step by Step</h2>
        
        <div className="current-level-info">
          <p><strong>Current Level:</strong> {getCurrentLevelName()}</p>
        </div>

        <div className="level-actions">
          <button className="action-btn btn-view">
            View Level-selection
          </button>
          <button 
            className="action-btn btn-next"
            onClick={() => nextLevel && handleLevelSelect(nextLevel)}
            disabled={!nextLevel || !nextLevel.unlocked}
          >
            Next Level: {nextLevel ? nextLevel.name.split(' ').pop() : 'None'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LevelSelection;