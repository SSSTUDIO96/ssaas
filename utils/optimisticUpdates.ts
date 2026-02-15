/**
 * Optimistic Updates Utility
 * 
 * Provides optimistic UI updates that immediately reflect changes
 * before API confirmation, with automatic rollback on error.
 */

import { useState, useCallback } from 'react';

export interface OptimisticUpdate<T> {
  id: string;
  data: T;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
}

/**
 * Hook for managing optimistic updates
 */
export function useOptimisticUpdates<T extends { id?: string | number }>(
  initialData: T[],
  onUpdate?: (data: T[]) => void
) {
  const [data, setData] = useState<T[]>(initialData);
  const [pendingUpdates, setPendingUpdates] = useState<Map<string, OptimisticUpdate<T>>>(new Map());

  /**
   * Add item optimistically
   */
  const addOptimistic = useCallback(
    async (
      item: T,
      apiFn: () => Promise<T>
    ): Promise<T> => {
      const tempId = `temp_${Date.now()}`;
      const optimisticItem = { ...item, id: item.id || tempId };

      // Add to UI immediately
      setData(prev => [...prev, optimisticItem]);
      
      // Track pending update
      setPendingUpdates(prev => new Map(prev).set(tempId, {
        id: tempId,
        data: optimisticItem,
        timestamp: Date.now(),
        status: 'pending',
      }));

      try {
        // Call API
        const result = await apiFn();
        
        // Replace temp item with real item
        setData(prev => prev.map(i => 
          (i.id === tempId || i.id === item.id) ? result : i
        ));
        
        // Mark as confirmed
        setPendingUpdates(prev => {
          const next = new Map(prev);
          next.delete(tempId);
          return next;
        });

        onUpdate?.(data);
        return result;
      } catch (error) {
        // Rollback on error
        setData(prev => prev.filter(i => i.id !== tempId && i.id !== item.id));
        
        // Mark as failed
        setPendingUpdates(prev => {
          const next = new Map(prev);
          const update = next.get(tempId);
          if (update) {
            next.set(tempId, { ...update, status: 'failed' });
          }
          return next;
        });

        throw error;
      }
    },
    [data, onUpdate]
  );

  /**
   * Update item optimistically
   */
  const updateOptimistic = useCallback(
    async (
      id: string | number,
      updates: Partial<T>,
      apiFn: () => Promise<T>
    ): Promise<T> => {
      // Store original for rollback
      const original = data.find(item => item.id === id);
      if (!original) {
        throw new Error(`Item with id ${id} not found`);
      }

      // Update UI immediately
      setData(prev => prev.map(item =>
        item.id === id ? { ...item, ...updates } : item
      ));

      // Track pending update
      const updateId = `update_${id}_${Date.now()}`;
      setPendingUpdates(prev => new Map(prev).set(updateId, {
        id: updateId,
        data: original,
        timestamp: Date.now(),
        status: 'pending',
      }));

      try {
        // Call API
        const result = await apiFn();
        
        // Update with real data
        setData(prev => prev.map(item =>
          item.id === id ? result : item
        ));
        
        // Mark as confirmed
        setPendingUpdates(prev => {
          const next = new Map(prev);
          next.delete(updateId);
          return next;
        });

        onUpdate?.(data);
        return result;
      } catch (error) {
        // Rollback on error
        setData(prev => prev.map(item =>
          item.id === id ? original : item
        ));
        
        // Mark as failed
        setPendingUpdates(prev => {
          const next = new Map(prev);
          const update = next.get(updateId);
          if (update) {
            next.set(updateId, { ...update, status: 'failed' });
          }
          return next;
        });

        throw error;
      }
    },
    [data, onUpdate]
  );

  /**
   * Delete item optimistically
   */
  const deleteOptimistic = useCallback(
    async (
      id: string | number,
      apiFn: () => Promise<void>
    ): Promise<void> => {
      // Store original for rollback
      const original = data.find(item => item.id === id);
      if (!original) {
        throw new Error(`Item with id ${id} not found`);
      }

      // Remove from UI immediately
      setData(prev => prev.filter(item => item.id !== id));

      // Track pending update
      const deleteId = `delete_${id}_${Date.now()}`;
      setPendingUpdates(prev => new Map(prev).set(deleteId, {
        id: deleteId,
        data: original,
        timestamp: Date.now(),
        status: 'pending',
      }));

      try {
        // Call API
        await apiFn();
        
        // Mark as confirmed
        setPendingUpdates(prev => {
          const next = new Map(prev);
          next.delete(deleteId);
          return next;
        });

        onUpdate?.(data);
      } catch (error) {
        // Rollback on error
        setData(prev => [...prev, original]);
        
        // Mark as failed
        setPendingUpdates(prev => {
          const next = new Map(prev);
          const update = next.get(deleteId);
          if (update) {
            next.set(deleteId, { ...update, status: 'failed' });
          }
          return next;
        });

        throw error;
      }
    },
    [data, onUpdate]
  );

  /**
   * Check if item has pending updates
   */
  const isPending = useCallback(
    (id: string | number): boolean => {
      for (const update of pendingUpdates.values()) {
        if (update.data.id === id && update.status === 'pending') {
          return true;
        }
      }
      return false;
    },
    [pendingUpdates]
  );

  /**
   * Get pending updates count
   */
  const getPendingCount = useCallback(
    (): number => {
      return Array.from(pendingUpdates.values()).filter(
        u => u.status === 'pending'
      ).length;
    },
    [pendingUpdates]
  );

  return {
    data,
    setData,
    addOptimistic,
    updateOptimistic,
    deleteOptimistic,
    isPending,
    getPendingCount,
    hasPendingUpdates: getPendingCount() > 0,
  };
}

/**
 * Simple optimistic update wrapper
 */
export async function withOptimisticUpdate<T>(
  optimisticFn: () => void,
  apiFn: () => Promise<T>,
  rollbackFn: () => void
): Promise<T> {
  // Apply optimistic update
  optimisticFn();

  try {
    // Call API
    const result = await apiFn();
    return result;
  } catch (error) {
    // Rollback on error
    rollbackFn();
    throw error;
  }
}

export default useOptimisticUpdates;
