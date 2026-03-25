export interface SavedAudio {
  id: string;
  text: string;
  audioUrl: string;
  date: number;
  preset: string;
  voiceName: string;
  isSSML: boolean;
  status: string;
}

export const getSavedAudios = async (): Promise<SavedAudio[]> => {
  try {
    const res = await fetch('/api/history');
    if (!res.ok) throw new Error('Failed to fetch history');
    return await res.json();
  } catch (error) {
    console.error('Error fetching history:', error);
    return [];
  }
};

export const deleteAudio = async (id: string): Promise<boolean> => {
  try {
    const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete history');
    return true;
  } catch (error) {
    console.error('Error deleting history:', error);
    return false;
  }
};
