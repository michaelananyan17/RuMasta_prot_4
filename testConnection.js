// src/utils/testConnection.js
import { supabase } from '../config/supabase';

export async function testSupabaseConnection() {
  console.log('🧪 Testing Supabase connection...');
  
  try {
    // Test 1: Basic connection
    console.log('1. Testing basic Supabase connection...');
    const { data, error } = await supabase.from('assignments').select('*').limit(1);
    
    if (error) {
      console.error('❌ Supabase error:', error);
      return { success: false, error: error.message };
    }
    
    console.log('✅ Supabase connected successfully! Data:', data);
    
    // Test 2: Auth connection
    console.log('2. Testing auth connection...');
    const { data: authData, error: authError } = await supabase.auth.getSession();
    
    if (authError) {
      console.error('❌ Auth error:', authError);
      return { success: false, error: authError.message };
    }
    
    console.log('✅ Auth connection successful! Session:', authData);
    return { success: true, data };
    
  } catch (error) {
    console.error('❌ Connection failed:', error);
    return { success: false, error: error.message };
  }
}