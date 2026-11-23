import { useContext } from 'react';
import { TaskContext } from '../context/TaskContextValue';

export const useTaskContext = () => {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTaskContext must be used within TaskProvider');
  }
  return context;
};
