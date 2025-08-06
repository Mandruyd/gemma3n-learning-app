// Client-side API helper for user progress
// This replaces direct database calls with API calls

export const UserProgressAPI = {
  async getUserProgress() {
    try {
      const response = await fetch('/api/user-progress', {
        method: 'GET',
        credentials: 'include',
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          // Not authenticated - this is expected for logged out users
          return null;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching user progress:', error);
      throw error;
    }
  },

  async upsertUserProgress(data: any) {
    try {
      const response = await fetch('/api/user-progress', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          // Not authenticated - silently fail
          return null;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error updating user progress:', error);
      throw error;
    }
  },

  async incrementXP(amount: number) {
    try {
      const response = await fetch('/api/user-progress/xp', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ amount }),
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          // Not authenticated - silently fail
          return null;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error incrementing XP:', error);
      throw error;
    }
  },

  async incrementGems(amount: number) {
    try {
      const response = await fetch('/api/user-progress/gems', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ amount }),
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          // Not authenticated - silently fail
          return null;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error incrementing gems:', error);
      throw error;
    }
  },
};
