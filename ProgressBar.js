import React from 'react';
import './ProgressBar.css';

function ProgressBar({ currentPosition }) {
  // RIGID: 18 CEFR levels exactly
  const CEFR_LEVELS = ['A1.1', 'A1.2', 'A1.3', 'A2.1', 'A2.2', 'A2.3', 
                      'B1.1', 'B1.2', 'B1.3', 'B2.1', 'B2.2', 'B2.3',
                      'C1.1', 'C1.2', 'C1.3', 'C2.1', 'C2.2', 'C2.3'];

  // RIGID: Ensure currentPosition is between 0-17
  const safePosition = Math.max(0, Math.min(currentPosition, 17));
  
  // RIGID: Calculate fill percentage (position 0 = 1/18th filled, position 17 = fully filled)
  const fillPercentage = ((safePosition + 1) / CEFR_LEVELS.length) * 100;

  return (
    <div className="progress-indicator">
      <div className="progress-track">
        {CEFR_LEVELS.map((level, index) => (
          <div 
            key={level}
            className={`progress-point ${index <= safePosition ? 'active' : ''}`}
            title={`Level ${index + 1}: ${level}`}
          >
            <div className="point-circle"></div>
            <div className="point-label">{level}</div>
          </div>
        ))}
        <div 
          className="progress-fill-bar"
          style={{ width: `${fillPercentage}%` }}
        ></div>
      </div>
    </div>
  );
}

export default ProgressBar;