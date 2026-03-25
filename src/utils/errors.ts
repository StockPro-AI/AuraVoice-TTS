export type ErrorCode = 
  | 'VALIDATION_ERROR' 
  | 'API_ERROR' 
  | 'TTS_GENERATION_ERROR' 
  | 'OPTIMIZATION_ERROR'
  | 'INTERNAL_ERROR' 
  | 'NETWORK_ERROR';

export interface AppError {
  code: ErrorCode;
  message: string;
  action?: string;
}

export const parseError = async (response: Response): Promise<AppError> => {
  try {
    const data = await response.json();
    if (data.error && typeof data.error === 'object' && 'code' in data.error) {
      return data.error as AppError;
    }
    return {
      code: 'API_ERROR',
      message: data.error?.message || data.error || 'Ein unbekannter Fehler ist aufgetreten.',
      action: 'Bitte versuchen Sie es später erneut oder überprüfen Sie Ihre Eingaben.'
    };
  } catch {
    return {
      code: 'NETWORK_ERROR',
      message: 'Verbindung zum Server fehlgeschlagen.',
      action: 'Bitte überprüfen Sie Ihre Internetverbindung oder stellen Sie sicher, dass der Server läuft.'
    };
  }
};
