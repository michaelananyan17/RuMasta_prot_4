// src/utils/testSupabase.js
import { supabase } from '../config/supabase';

export async function testSupabaseConnection() {
  try {
    // Test by fetching assignments
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .limit(1);

    if (error) {
      console.error('Supabase connection error:', error);
      return false;
    }

    console.log('Supabase connected successfully!', data);
    return true;
  } catch (error) {
    console.error('Supabase test failed:', error);
    return false;
  }
}