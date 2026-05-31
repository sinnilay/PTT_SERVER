export {};

declare global {
  interface Window {
    electronAPI: {
      onConnectionStatus: (callback: (data: { isconnected: boolean } | boolean) => void) => void;
      removeConnectionStatusListener: () => void;
      startPtt: (targetUser: string) => void;
      sendPttData: (data: ArrayBuffer) => void;
      //latitude,longitude
      sendGpsData: (data: {latitude:string,longitude:string}) => void;
      stopPtt: () => void;
      getRecordings: (dateString: string) => Promise<any[]>;
      getAudioFile: (filename: string) => Promise<ArrayBuffer>;
      onIncomingAudio: (callback: (data: Uint8Array) => void) => void;
      onIncomingAudioEnd: (callback: () => void) => void;
      onActiveUsers: (callback: (users: string[]) => void) => void;
    };
  }
}