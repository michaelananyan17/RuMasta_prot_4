// src/services/levelService.js
import { supabase } from '../config/supabase';

// Get all levels
export async function getAllLevels() {
  try {
    // Since we don't have a levels table yet, we'll hardcode for now
    const levels = [
      { id: 'A1-1', name: 'Beginner A1-1', description: 'Basic nouns and gender', unlocked: true },
      { id: 'A1-2', name: 'Beginner A1-2', description: 'Simple verbs', unlocked: false },
      { id: 'A1-3', name: 'Beginner A1-3', description: 'Basic sentences', unlocked: false },
      { id: 'A2-1', name: 'Elementary A2-1', description: 'Past tense', unlocked: false },
      { id: 'A2-2', name: 'Elementary A2-2', description: 'Future tense', unlocked: false },
      { id: 'A2-3', name: 'Elementary A2-3', description: 'Complex sentences', unlocked: false },
      { id: 'B1-1', name: 'Intermediate B1-1', description: 'Advanced verb forms', unlocked: false },
      { id: 'B1-2', name: 'Intermediate B1-2', description: 'Conditional mood', unlocked: false },
      { id: 'B1-3', name: 'Intermediate B1-3', description: 'Reported speech', unlocked: false },
      { id: 'B2-1', name: 'Upper Intermediate B2-1', description: 'Advanced syntax', unlocked: false },
      { id: 'B2-2', name: 'Upper Intermediate B2-2', description: 'Idiomatic expressions', unlocked: false },
      { id: 'B2-3', name: 'Upper Intermediate B2-3', description: 'Formal language', unlocked: false },
      { id: 'C1-1', name: 'Advanced C1-1', description: 'Academic Russian', unlocked: false },
      { id: 'C1-2', name: 'Advanced C1-2', description: 'Professional vocabulary', unlocked: false },
      { id: 'C1-3', name: 'Advanced C1-3', description: 'Literary analysis', unlocked: false },
      { id: 'C2-1', name: 'Proficiency C2-1', description: 'Near-native fluency', unlocked: false },
      { id: 'C2-2', name: 'Proficiency C2-2', description: 'Specialized terminology', unlocked: false },
      { id: 'C2-3', name: 'Proficiency C2-3', description: 'Mastery level', unlocked: false }
    ];
    return levels;
  } catch (error) {
    console.error('Error fetching levels:', error);
    return [];
  }
}

// Update user's current level
export async function updateUserLevel(userId, newLevel) {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({ current_level: newLevel })
      .eq('id', userId)
      .select();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating user level:', error);
    return null;
  }
}

// Check if user can progress to next level
export async function canProgressToNextLevel(userId, currentLevel) {
  try {
    // For now, simple progression - complete 3 assignments correctly
    const { data: progress } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('completed_correctly', true);

    return progress && progress.length >= 3; // Progress after 3 correct answers
  } catch (error) {
    console.error('Error checking progression:', error);
    return false;
  }
}