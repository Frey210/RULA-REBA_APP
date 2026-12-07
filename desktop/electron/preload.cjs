const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('ergoquipt', {
  kitNetworkStatus: () => ipcRenderer.invoke('kit:status'),
  enableKitNetwork: (payload) => ipcRenderer.invoke('kit:enable', payload),
  disableKitNetwork: () => ipcRenderer.invoke('kit:disable'),
  discoverKitDevices: (payload) => ipcRenderer.invoke('kit:discover', payload),
  discoverDevices: (hostnames) => ipcRenderer.invoke('devices:discover', hostnames),
  pairDevice: (payload) => ipcRenderer.invoke('devices:pair', payload),
  backendUrlForDevice: (payload) => ipcRenderer.invoke('network:backend-url-for-device', payload),
  networkStatus: (payload) => ipcRenderer.invoke('network:status', payload),
  scanWifi: (payload) => ipcRenderer.invoke('network:wifi-scan', payload),
  connectWifi: (payload) => ipcRenderer.invoke('network:wifi-connect', payload),
})
