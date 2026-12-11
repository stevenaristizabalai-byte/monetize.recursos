import 'server-only';
import { isSupabase } from '../env';
import { localRepo } from './local';
import { supabaseRepo } from './supabase';
import type { ResourceRepo } from './types';

export const repo: ResourceRepo = isSupabase ? supabaseRepo : localRepo;
export * from './types';
