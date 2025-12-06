import { supabase } from '../config/supabase';

// Get assignments for a specific level
export async function getAssignmentsByLevel(levelId) {
  try {
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('level_id', levelId)
      .order('difficulty_score', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return [];
  }
}

// Get a specific assignment by ID
export async function getAssignmentById(assignmentId) {
  try {
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('id', assignmentId)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching assignment:', error);
    return null;
  }
}

// Save user progress
export async function saveUserProgress(userId, assignmentId, completedCorrectly, attempts) {
  try {
    const { data, error } = await supabase
      .from('user_progress')
      .upsert({
        user_id: userId,
        assignment_id: assignmentId,
        completed: true,
        completed_correctly: completedCorrectly,
        attempts_count: attempts,
        completed_at: new Date().toISOString()
      })
      .select();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error saving progress:', error);
    return null;
  }
}

// Get user progress for a level
export async function getUserProgress(userId, levelId) {
  try {
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id')
      .eq('level_id', levelId);

    if (!assignments || assignments.length === 0) return [];

    const assignmentIds = assignments.map(a => a.id);
    const { data: progress, error } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .in('assignment_id', assignmentIds);

    if (error) throw error;
    return progress || [];
  } catch (error) {
    console.error('Error fetching user progress:', error);
    return [];
  }
}

// Check if user completed a level
export async function checkLevelCompletion(userId, levelId) {
  try {
    // Get all assignments for this level
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id')
      .eq('level_id', levelId);

    if (!assignments || assignments.length === 0) return false;

    // Get user progress for these assignments
    const assignmentIds = assignments.map(a => a.id);
    const { data: progress } = await supabase
      .from('user_progress')
      .select('assignment_id, completed_correctly')
      .eq('user_id', userId)
      .in('assignment_id', assignmentIds)
      .eq('completed_correctly', true);

    // Check if all assignments completed correctly
    return progress && progress.length >= assignments.length;
  } catch (error) {
    console.error('Error checking level completion:', error);
    return false;
  }
}

// Get user statistics
export async function getUserStatistics(userId) {
  try {
    // Get total completed assignments
    const { data: progress, error } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId);

    if (error) throw error;

    const totalCompleted = progress?.length || 0;
    const correctAnswers = progress?.filter(p => p.completed_correctly).length || 0;
    const successRate = totalCompleted > 0 ? Math.round((correctAnswers / totalCompleted) * 100) : 0;

    return {
      totalCompleted,
      correctAnswers,
      successRate,
      progress: progress || []
    };
  } catch (error) {
    console.error('Error fetching user statistics:', error);
    return { totalCompleted: 0, correctAnswers: 0, successRate: 0, progress: [] };
  }
}

// Get assignments with user progress
export async function getAssignmentsWithProgress(userId, levelId) {
  try {
    const assignments = await getAssignmentsByLevel(levelId);
    const progress = await getUserProgress(userId, levelId);

    // Merge assignments with progress data
    const assignmentsWithProgress = assignments.map(assignment => {
      const userProgress = progress.find(p => p.assignment_id === assignment.id);
      return {
        ...assignment,
        completed: userProgress?.completed || false,
        completed_correctly: userProgress?.completed_correctly || false,
        attempts: userProgress?.attempts_count || 0
      };
    });

    return assignmentsWithProgress;
  } catch (error) {
    console.error('Error getting assignments with progress:', error);
    return [];
  }
}