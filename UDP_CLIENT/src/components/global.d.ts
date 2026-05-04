export {};

declare global {
  interface Window {
    electronAPI: {
      onConnectionStatus: (callback: (data: { isconnected: boolean } | boolean) => void) => void;
      removeConnectionStatusListener: () => void;
      startPtt: () => void;
      sendPttData: (data: ArrayBuffer) => void;
      stopPtt: () => void;
      getRecordings: (dateString: string) => Promise<any[]>;
      getAudioFile: (filename: string) => Promise<ArrayBuffer>;
    };
  }
}